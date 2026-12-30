const crypto = require("crypto");
const { verifyToken, getKvConfig } = require("./_auth");

const IS_PREVIEW = process.env.VERCEL_ENV === "preview";
const ORDERS_KV_KEY = IS_PREVIEW ? "20tl:orders_list_preview" : "20tl:orders_list";
const CLOUDINARY_RAW_PUBLIC_ID = IS_PREVIEW
  ? "20takar-library/orders_db_preview.json"
  : "20takar-library/orders_db.json";

function getCloudinaryConfig() {
  const cloudName = (process.env.CLOUDINARY_CLOUD_NAME || "").trim();
  const apiKey = (process.env.CLOUDINARY_API_KEY || "").trim();
  const apiSecret = (process.env.CLOUDINARY_API_SECRET || "").trim();
  return cloudName && apiKey && apiSecret ? { cloudName, apiKey, apiSecret } : null;
}

function sha1Sign(params, apiSecret) {
  const toSign = Object.keys(params)
    .sort()
    .map(k => `${k}=${params[k]}`)
    .join("&") + apiSecret;
  return crypto.createHash("sha1").update(toSign).digest("hex");
}

function normalizeStatus(st) {
  const s = String(st || "pending").trim().toLowerCase();
  if (s === "done" || s === "delivered") return "delivered";
  if (s === "verified" || s === "confirmed") return "confirmed";
  if (s === "cancelled" || s === "canceled") return "cancelled";
  return "pending";
}

function normalizeOrder(raw) {
  const o = raw || {};
  const id = String(o.id || crypto.randomUUID()).trim();
  const bookId = String(o.bookId || o.book_id || "").trim();
  const bookTitle = String(o.bookTitle || o.book_title || "").trim();
  const customerName = String(o.customerName || o.name || "").trim();
  const email = String(o.email || o.gmail || "").trim().toLowerCase();
  const phone = String(o.phone || "").trim();
  const trxId = String(o.trxId || o.trx_id || "").trim();
  const paymentMethod = String(o.payment_method || o.paymentMethod || "bkash").trim().toLowerCase() === "nagad" ? "nagad" : "bkash";
  const rawAmt = o.amount !== undefined && o.amount !== null && o.amount !== "" ? o.amount : o.price;
  const parsedAmt = Number(rawAmt);
  const amount = rawAmt !== undefined && rawAmt !== null && rawAmt !== "" && Number.isFinite(parsedAmt) && parsedAmt >= 0
    ? Math.round(parsedAmt * 100) / 100
    : 20;
  const userId = o.user_id || o.userId || null;
  const rawType = String(o.userType || o.order_type || (userId ? "registered" : "guest")).toLowerCase();
  const userType = rawType === "registered" || Boolean(userId) ? "registered" : "guest";
  const status = normalizeStatus(o.status);
  const createdAt = o.createdAt || o.created_at || new Date().toISOString();

  return {
    id,
    bookId,
    book_id: bookId,
    bookTitle,
    customerName,
    name: customerName,
    email,
    gmail: email,
    phone,
    trxId,
    trx_id: trxId,
    payment_method: paymentMethod,
    amount,
    price: amount,
    userType,
    order_type: userType,
    user_id: userId,
    status,
    createdAt,
    created_at: createdAt
  };
}

// === KV / Upstash Redis Backend ===
async function kvReadOrders(kv) {
  const res = await fetch(`${kv.url}/get/${encodeURIComponent(ORDERS_KV_KEY)}`, {
    headers: { Authorization: `Bearer ${kv.token}` }
  });
  if (!res.ok) return [];
  const data = await res.json().catch(() => null);
  if (!data || typeof data.result !== "string") return [];
  try {
    const parsed = JSON.parse(data.result);
    return Array.isArray(parsed) ? parsed.map(normalizeOrder) : [];
  } catch {
    return [];
  }
}

async function kvWriteOrders(kv, orders) {
  const res = await fetch(`${kv.url}/set/${encodeURIComponent(ORDERS_KV_KEY)}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${kv.token}`,
      "Content-Type": "text/plain"
    },
    body: JSON.stringify(orders)
  });
  return res.ok;
}

// === Cloudinary Private Raw JSON Backend (fallback when KV is not configured) ===
async function cloudinaryReadOrders(cld) {
  const ts = Math.floor(Date.now() / 1000);
  const params = {
    public_id: CLOUDINARY_RAW_PUBLIC_ID,
    timestamp: ts,
    type: "private"
  };
  const sig = sha1Sign(params, cld.apiSecret);
  const qs = new URLSearchParams({
    api_key: cld.apiKey,
    public_id: CLOUDINARY_RAW_PUBLIC_ID,
    timestamp: String(ts),
    type: "private",
    signature: sig
  });
  const url = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cld.cloudName)}/raw/download?${qs.toString()}`;
  const res = await fetch(url);
  if (res.status === 404) return [];
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    if (/not found/i.test(txt)) return [];
    throw new Error(`Cloudinary read failed (${res.status})`);
  }
  const text = await res.text();
  try {
    const parsed = JSON.parse(text);
    return Array.isArray(parsed) ? parsed.map(normalizeOrder) : [];
  } catch {
    return [];
  }
}

async function cloudinaryWriteOrders(cld, orders) {
  const ts = Math.floor(Date.now() / 1000);
  const signParams = {
    invalidate: "true",
    overwrite: "true",
    public_id: CLOUDINARY_RAW_PUBLIC_ID,
    timestamp: ts,
    type: "private"
  };
  const sig = sha1Sign(signParams, cld.apiSecret);
  const fd = new FormData();
  const blob = new Blob([JSON.stringify(orders)], { type: "application/json" });
  fd.append("file", blob, "orders_db.json");
  fd.append("api_key", cld.apiKey);
  fd.append("timestamp", String(ts));
  fd.append("public_id", CLOUDINARY_RAW_PUBLIC_ID);
  fd.append("type", "private");
  fd.append("overwrite", "true");
  fd.append("invalidate", "true");
  fd.append("signature", sig);

  const url = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cld.cloudName)}/raw/upload`;
  const res = await fetch(url, { method: "POST", body: fd });
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(`Cloudinary write failed (${res.status}): ${txt.slice(0, 200)}`);
  }
  return true;
}

function getActiveBackend() {
  const kv = getKvConfig();
  if (kv) return { type: "kv", cfg: kv };
  const cld = getCloudinaryConfig();
  if (cld) return { type: "cloudinary", cfg: cld };
  return null;
}

async function readAllOrders(backend) {
  if (backend.type === "kv") return kvReadOrders(backend.cfg);
  return cloudinaryReadOrders(backend.cfg);
}

async function writeAllOrders(backend, orders) {
  if (backend.type === "kv") return kvWriteOrders(backend.cfg, orders);
  return cloudinaryWriteOrders(backend.cfg, orders);
}

function parseBody(req) {
  if (!req.body) return {};
  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body);
    } catch {
      return null;
    }
  }
  return req.body;
}

function getBearerToken(req) {
  const h = String((req.headers && req.headers.authorization) || "");
  return h.startsWith("Bearer ") ? h.slice(7).trim() : "";
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.setHeader("Pragma", "no-cache");

  const backend = getActiveBackend();
  if (!backend) {
    return res.status(503).json({
      ok: false,
      persistent: false,
      error: "No persistent order storage configured (set KV_REST_API_URL/KV_REST_API_TOKEN or CLOUDINARY_* env vars)."
    });
  }

  try {
    // GET: Admin gets all orders; Guest gets exact gmail+trxId match; Reader gets exact email orders
    if (req.method === "GET") {
      const orders = await readAllOrders(backend);
      const token = getBearerToken(req);
      const isAdmin = Boolean(token && verifyToken(token));

      if (isAdmin) {
        return res.status(200).json({ ok: true, persistent: true, backend: backend.type, orders });
      }

      const gmail = String((req.query && (req.query.gmail || req.query.email)) || "").trim().toLowerCase();
      const trxId = String((req.query && (req.query.trxId || req.query.trx_id)) || "").trim().toLowerCase();

      if (gmail && trxId) {
        const matched = orders.filter(o =>
          (o.email || "").toLowerCase() === gmail &&
          (o.trxId || "").toLowerCase() === trxId
        );
        return res.status(200).json({ ok: true, persistent: true, backend: backend.type, orders: matched });
      }

      if (gmail && req.query && req.query.scope === "user") {
        const matched = orders.filter(o => (o.email || "").toLowerCase() === gmail);
        return res.status(200).json({ ok: true, persistent: true, backend: backend.type, orders: matched });
      }

      return res.status(401).json({ ok: false, error: "Unauthorized" });
    }

    // POST: Create new order (both registered users and guests)
    if (req.method === "POST") {
      const body = parseBody(req);
      if (!body) return res.status(400).json({ ok: false, error: "Invalid JSON payload" });

      const rawMethod = String(body.payment_method || body.paymentMethod || "").trim().toLowerCase();
      if (rawMethod !== "bkash" && rawMethod !== "nagad") {
        return res.status(400).json({ ok: false, error: "অনুগ্রহ করে পেমেন্ট মাধ্যম (bKash বা Nagad) নির্বাচন করুন।" });
      }

      const order = normalizeOrder({ ...body, payment_method: rawMethod, status: "pending" });
      if (!order.customerName || order.customerName.length < 2) {
        return res.status(400).json({ ok: false, error: "অনুগ্রহ করে আপনার সঠিক নাম লিখুন।" });
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(order.email)) {
        return res.status(400).json({ ok: false, error: "অনুগ্রহ করে সঠিক ইমেইল (Gmail) ঠিকানা লিখুন।" });
      }
      if (!order.trxId || order.trxId.length < 4) {
        return res.status(400).json({ ok: false, error: "অনুগ্রহ করে সঠিক ট্রানজ্যাকশন আইডি (TrxID) লিখুন।" });
      }

      const orders = await readAllOrders(backend);
      const deduped = orders.filter(o => o.id !== order.id);
      const next = [order, ...deduped];
      await writeAllOrders(backend, next);

      return res.status(201).json({ ok: true, persistent: true, backend: backend.type, order });
    }

    // PATCH: Admin updates order status (single or batch)
    if (req.method === "PATCH") {
      if (!verifyToken(getBearerToken(req))) {
        return res.status(401).json({ ok: false, error: "Unauthorized" });
      }
      const body = parseBody(req);
      if (!body) return res.status(400).json({ ok: false, error: "Invalid JSON payload" });

      const updates = body.updates && typeof body.updates === "object"
        ? body.updates
        : (body.id && body.status ? { [body.id]: body.status } : {});

      const orders = await readAllOrders(backend);
      const next = orders.map(o =>
        updates[o.id] !== undefined ? { ...o, status: normalizeStatus(updates[o.id]) } : o
      );
      await writeAllOrders(backend, next);

      return res.status(200).json({ ok: true, persistent: true, backend: backend.type, orders: next });
    }

    // DELETE: Admin deletes order(s)
    if (req.method === "DELETE") {
      if (!verifyToken(getBearerToken(req))) {
        return res.status(401).json({ ok: false, error: "Unauthorized" });
      }
      const body = parseBody(req) || {};
      const ids = Array.isArray(body.ids)
        ? body.ids
        : (body.id ? [body.id] : (req.query && req.query.id ? [req.query.id] : []));
      const delSet = new Set(ids.map(String));

      const orders = await readAllOrders(backend);
      const next = orders.filter(o => !delSet.has(o.id));
      await writeAllOrders(backend, next);

      return res.status(200).json({ ok: true, persistent: true, backend: backend.type, orders: next });
    }

    res.setHeader("Allow", "GET, POST, PATCH, DELETE");
    return res.status(405).json({ ok: false, error: "Method Not Allowed" });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      persistent: true,
      backend: backend.type,
      error: err.message || "Order storage error"
    });
  }
};
