const crypto = require("crypto");
const { verifyToken } = require("./_auth");
const {
  IS_PREVIEW,
  ENV_PREFIX,
  getCloudinaryConfig,
  verifyBuyerSession,
  cldReadRawJson,
  cldWriteRawJson,
  cldDeleteRaw,
  cldReadAllRawByPrefix,
  getClientIp,
  checkRateLimit,
  parseJsonBody
} = require("./_cld");

const STATUS_LABELS = {
  received: "গ্রহণ করা হয়েছে",
  verifying: "পেমেন্ট যাচাই চলছে",
  confirmed: "পেমেন্ট নিশ্চিত",
  delivered: "ইমেইলে পাঠানো হয়েছে",
  cancelled: "বাতিল"
};

function normalizeStatus(st) {
  const s = String(st || "received").trim().toLowerCase();
  if (s === "verifying") return "verifying";
  if (s === "confirmed" || s === "verified") return "confirmed";
  if (s === "delivered" || s === "done") return "delivered";
  if (s === "cancelled" || s === "canceled") return "cancelled";
  return "received";
}

function sanitizeOrderId(raw) {
  return String(raw || "").trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
}

function normalizeOrder(raw) {
  const o = raw || {};
  const id = sanitizeOrderId(o.id) || crypto.randomUUID();
  const status = normalizeStatus(o.status);
  const createdAt = o.createdAt || o.created_at || new Date().toISOString();
  const updatedAt = o.updatedAt || o.updated_at || createdAt;
  const buyerId = o.buyerId || o.user_id || null;
  const buyerName = String(o.buyerName || o.customerName || o.name || "").trim();
  const buyerEmail = String(o.buyerEmail || o.email || o.gmail || "").trim().toLowerCase();
  const buyerPhone = String(o.buyerPhone || o.phone || "").trim();
  const bookId = String(o.bookId || o.book_id || "").trim();
  const bookTitle = String(o.bookTitle || o.book_title || "").trim();
  const paymentMethod = String(o.paymentMethod || o.payment_method || "bkash").trim().toLowerCase() === "nagad" ? "nagad" : "bkash";
  const trxId = String(o.trxId || o.trx_id || "").trim();
  const amount = Number(o.amount || o.price || 20) || 20;
  const cancelReason = String(o.cancelReason || "").trim().slice(0, 200);
  const statusHistory = Array.isArray(o.statusHistory) && o.statusHistory.length
    ? o.statusHistory
    : [{ status, label: STATUS_LABELS[status], reason: cancelReason, changedAt: createdAt }];

  return {
    id,
    buyerId,
    user_id: buyerId,
    buyerName,
    customerName: buyerName,
    buyerEmail,
    email: buyerEmail,
    buyerPhone,
    phone: buyerPhone,
    bookId,
    book_id: bookId,
    bookTitle,
    paymentMethod,
    payment_method: paymentMethod,
    trxId,
    trx_id: trxId,
    amount,
    status,
    statusLabel: STATUS_LABELS[status],
    cancelReason,
    statusHistory,
    isLegacy: Boolean(o.isLegacy),
    createdAt,
    created_at: createdAt,
    updatedAt
  };
}

function getBearerToken(req) {
  const authHeader = String((req.headers && req.headers.authorization) || "");
  return authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");

  const cld = getCloudinaryConfig();
  if (!cld) {
    return res.status(503).json({ ok: false, error: "Order storage is not configured." });
  }

  const ordersPrefix = `${ENV_PREFIX}/orders/`;
  const ordersFolder = `${ENV_PREFIX}/orders`;

  try {
    // GET: Admin gets all orders (including unlinked legacy order on production);
    //      Buyer gets ONLY their own orders (enforced by server session).
    if (req.method === "GET") {
      const isAdmin = Boolean(verifyToken(getBearerToken(req)));
      const buyerSession = !isAdmin ? verifyBuyerSession(req, cld) : null;

      if (!isAdmin && !buyerSession) {
        return res.status(401).json({ ok: false, error: "অর্ডার দেখতে অনুগ্রহ করে লগইন করুন।" });
      }

      const rawOrders = await cldReadAllRawByPrefix(cld, ordersPrefix);
      let orders = rawOrders.map(normalizeOrder);

      // Keep existing legacy order in production visible to Admin only (never exposed to buyers)
      if (isAdmin && !IS_PREVIEW) {
        const legacyList = await cldReadRawJson(cld, "20takar-library/orders_db.json").catch(() => null);
        if (Array.isArray(legacyList)) {
          const seenIds = new Set(orders.map(o => o.id));
          for (const leg of legacyList) {
            const norm = normalizeOrder({ ...leg, buyerId: null, isLegacy: true });
            if (!seenIds.has(norm.id)) {
              orders.push(norm);
            }
          }
        }
      }

      if (!isAdmin && buyerSession) {
        orders = orders.filter(o => o.buyerId && String(o.buyerId) === String(buyerSession.buyerId));
      }

      orders.sort((a, b) => Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0));

      return res.status(200).json({
        ok: true,
        scope: IS_PREVIEW ? "preview" : "production",
        orders
      });
    }

    // POST: Must be logged in as a buyer
    if (req.method === "POST") {
      const buyerSession = verifyBuyerSession(req, cld);
      if (!buyerSession) {
        return res.status(401).json({ ok: false, error: "অর্ডার করার আগে অনুগ্রহ করে লগইন করুন।" });
      }

      const ip = getClientIp(req);
      const rl = await checkRateLimit(cld, `order:${buyerSession.buyerId}:${ip}`, 6, 10 * 60 * 1000);
      if (!rl.allowed) {
        return res.status(429).json({ ok: false, error: "অনেকগুলো অর্ডার একসাথে করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।" });
      }

      const body = parseJsonBody(req);
      if (!body) {
        return res.status(400).json({ ok: false, error: "Invalid JSON payload" });
      }

      const bookId = String(body.bookId || body.book_id || "").trim();
      const bookTitle = String(body.bookTitle || "").trim().slice(0, 160);
      const rawMethod = String(body.payment_method || body.paymentMethod || "").trim().toLowerCase();
      const trxId = String(body.trxId || body.trx_id || "").trim().slice(0, 60);
      const buyerName = String(body.buyerName || body.customerName || buyerSession.name || "").trim().slice(0, 80);
      const buyerEmail = String(buyerSession.email || "").trim().toLowerCase();
      const buyerPhone = String(body.phone || body.buyerPhone || buyerSession.phone || "").trim().slice(0, 20);

      if (!bookId || !bookTitle) {
        return res.status(400).json({ ok: false, error: "বইয়ের তথ্য সঠিক নয়।" });
      }
      if (rawMethod !== "bkash" && rawMethod !== "nagad") {
        return res.status(400).json({ ok: false, error: "অনুগ্রহ করে পেমেন্ট মাধ্যম (bKash বা Nagad) নির্বাচন করুন।" });
      }
      if (!trxId || trxId.length < 4) {
        return res.status(400).json({ ok: false, error: "অনুগ্রহ করে সঠিক ট্রানজ্যাকশন আইডি (TrxID) লিখুন।" });
      }

      const nowIso = new Date().toISOString();
      const orderId = sanitizeOrderId(body.id) || crypto.randomUUID();
      const order = normalizeOrder({
        id: orderId,
        buyerId: buyerSession.buyerId,
        buyerName: buyerName || buyerSession.name,
        buyerEmail,
        buyerPhone,
        bookId,
        bookTitle,
        paymentMethod: rawMethod,
        trxId,
        amount: 20,
        status: "received",
        cancelReason: "",
        statusHistory: [
          { status: "received", label: STATUS_LABELS.received, reason: "", changedAt: nowIso }
        ],
        createdAt: nowIso,
        updatedAt: nowIso
      });

      // Each order is stored as its own file — concurrent orders never overwrite each other
      await cldWriteRawJson(cld, `${ordersPrefix}${order.id}.json`, ordersFolder, order);

      return res.status(201).json({ ok: true, order });
    }

    // PATCH: Admin manually updates order status (+ optional cancel reason)
    if (req.method === "PATCH") {
      if (!verifyToken(getBearerToken(req))) {
        return res.status(401).json({ ok: false, error: "Unauthorized" });
      }

      const body = parseJsonBody(req);
      if (!body) {
        return res.status(400).json({ ok: false, error: "Invalid JSON payload" });
      }

      const id = sanitizeOrderId(body.id);
      if (!id) {
        return res.status(400).json({ ok: false, error: "Order id is required" });
      }

      const nextStatus = normalizeStatus(body.status);
      const cancelReason = nextStatus === "cancelled"
        ? String(body.cancelReason || body.reason || "").trim().slice(0, 200)
        : "";

      const publicId = `${ordersPrefix}${id}.json`;
      const existing = await cldReadRawJson(cld, publicId);
      if (!existing) {
        return res.status(404).json({ ok: false, error: "অর্ডারটি পাওয়া যায়নি (পুরোনো অর্ডার এখানে সম্পাদনাযোগ্য নয়)।" });
      }

      const norm = normalizeOrder(existing);
      const nowIso = new Date().toISOString();
      const history = Array.isArray(norm.statusHistory) ? norm.statusHistory.slice() : [];
      history.push({
        status: nextStatus,
        label: STATUS_LABELS[nextStatus],
        reason: cancelReason,
        changedAt: nowIso
      });

      const updated = normalizeOrder({
        ...norm,
        status: nextStatus,
        cancelReason,
        statusHistory: history,
        updatedAt: nowIso
      });

      await cldWriteRawJson(cld, publicId, ordersFolder, updated);
      return res.status(200).json({ ok: true, order: updated });
    }

    // DELETE: Admin deletes an order file
    if (req.method === "DELETE") {
      if (!verifyToken(getBearerToken(req))) {
        return res.status(401).json({ ok: false, error: "Unauthorized" });
      }

      const body = parseJsonBody(req) || {};
      const ids = Array.isArray(body.ids)
        ? body.ids.map(sanitizeOrderId).filter(Boolean)
        : (body.id ? [sanitizeOrderId(body.id)] : (req.query && req.query.id ? [sanitizeOrderId(req.query.id)] : []));

      if (!ids.length) {
        return res.status(400).json({ ok: false, error: "Order id required" });
      }

      await Promise.all(
        ids.map(id => cldDeleteRaw(cld, `${ordersPrefix}${id}.json`).catch(() => false))
      );

      return res.status(200).json({ ok: true, deletedIds: ids });
    }

    res.setHeader("Allow", "GET, POST, PATCH, DELETE");
    return res.status(405).json({ ok: false, error: "Method Not Allowed" });
  } catch (err) {
    return res.status(500).json({ ok: false, error: "অর্ডার প্রক্রিয়া করা যায়নি। আবার চেষ্টা করুন।" });
  }
};
