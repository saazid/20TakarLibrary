const crypto = require("crypto");
const {
  ENV_PREFIX,
  getCloudinaryConfig,
  sha256Hex,
  hashPassword,
  verifyPasswordHash,
  signBuyerSession,
  verifyBuyerSession,
  buildBuyerCookieHeader,
  cldReadRawJson,
  cldWriteRawJson,
  cldDeleteRaw,
  getClientIp,
  checkRateLimit,
  parseJsonBody
} = require("./_cld");

const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function publicBuyer(b) {
  return {
    id: b.id,
    name: b.name,
    email: b.email,
    phone: b.phone || "",
    createdAt: b.createdAt || ""
  };
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.setHeader("Pragma", "no-cache");

  const cld = getCloudinaryConfig();
  if (!cld) {
    return res.status(503).json({ ok: false, error: "Storage is not configured on the server." });
  }

  try {
    if (req.method === "GET") {
      const session = verifyBuyerSession(req, cld);
      if (!session) {
        return res.status(200).json({ ok: true, authenticated: false, buyer: null });
      }
      return res.status(200).json({
        ok: true,
        authenticated: true,
        buyer: {
          id: session.buyerId,
          name: session.name,
          email: session.email,
          phone: session.phone || ""
        }
      });
    }

    if (req.method !== "POST") {
      res.setHeader("Allow", "GET, POST");
      return res.status(405).json({ ok: false, error: "Method Not Allowed" });
    }

    const body = parseJsonBody(req);
    if (!body) {
      return res.status(400).json({ ok: false, error: "Invalid JSON payload" });
    }

    const action = String(body.action || "").trim().toLowerCase();

    if (action === "logout") {
      res.setHeader("Set-Cookie", buildBuyerCookieHeader(req, "", 0));
      return res.status(200).json({ ok: true, authenticated: false });
    }

    const ip = getClientIp(req);

    if (action === "register") {
      const rl = await checkRateLimit(cld, `reg:${ip}`, 10, 10 * 60 * 1000);
      if (!rl.allowed) {
        return res.status(429).json({ ok: false, error: "অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।" });
      }

      const name = String(body.name || "").trim().slice(0, 80);
      const email = String(body.email || "").trim().toLowerCase().slice(0, 120);
      const phone = String(body.phone || "").trim().slice(0, 20);
      const password = String(body.password || "");

      if (!name || name.length < 2) {
        return res.status(400).json({ ok: false, error: "অনুগ্রহ করে আপনার সঠিক নাম লিখুন।" });
      }
      if (!EMAIL_RX.test(email)) {
        return res.status(400).json({ ok: false, error: "অনুগ্রহ করে সঠিক ইমেইল / Gmail ঠিকানা দিন।" });
      }
      if (phone && !/^[+\d][\d\s-]{6,18}$/.test(phone)) {
        return res.status(400).json({ ok: false, error: "অনুগ্রহ করে সঠিক ফোন নম্বর দিন।" });
      }
      if (password.length < 6) {
        return res.status(400).json({ ok: false, error: "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।" });
      }

      const emailHash = sha256Hex(email).slice(0, 32);
      const publicId = `${ENV_PREFIX}/buyers/${emailHash}.json`;
      const existing = await cldReadRawJson(cld, publicId);
      if (existing) {
        return res.status(409).json({ ok: false, error: "এই ইমেইল দিয়ে আগেই অ্যাকাউন্ট তৈরি করা হয়েছে। লগইন করুন।" });
      }

      const buyer = {
        id: crypto.randomUUID(),
        name,
        email,
        phone,
        passwordHash: hashPassword(password),
        createdAt: new Date().toISOString()
      };
      await cldWriteRawJson(cld, publicId, `${ENV_PREFIX}/buyers`, buyer);

      const sessionToken = signBuyerSession(buyer, cld);
      res.setHeader("Set-Cookie", buildBuyerCookieHeader(req, sessionToken, 7 * 24 * 3600));
      return res.status(201).json({ ok: true, authenticated: true, buyer: publicBuyer(buyer) });
    }

    if (action === "login") {
      const email = String(body.email || "").trim().toLowerCase().slice(0, 120);
      const password = String(body.password || "");

      const rl = await checkRateLimit(cld, `login:${ip}:${email}`, 10, 10 * 60 * 1000);
      if (!rl.allowed) {
        return res.status(429).json({ ok: false, error: "অনেকবার ভুল চেষ্টা হয়েছে। ১০ মিনিট পর আবার চেষ্টা করুন।" });
      }

      if (!EMAIL_RX.test(email) || !password) {
        return res.status(400).json({ ok: false, error: "ইমেইল এবং পাসওয়ার্ড দিন।" });
      }

      const emailHash = sha256Hex(email).slice(0, 32);
      const publicId = `${ENV_PREFIX}/buyers/${emailHash}.json`;
      const buyer = await cldReadRawJson(cld, publicId);
      if (!buyer || !verifyPasswordHash(password, buyer.passwordHash)) {
        return res.status(401).json({ ok: false, error: "ইমেইল বা পাসওয়ার্ড সঠিক নয়।" });
      }

      const sessionToken = signBuyerSession(buyer, cld);
      res.setHeader("Set-Cookie", buildBuyerCookieHeader(req, sessionToken, 7 * 24 * 3600));
      return res.status(200).json({ ok: true, authenticated: true, buyer: publicBuyer(buyer) });
    }

    // Allows a logged-in buyer to delete only their own account (used for test cleanup)
    if (action === "delete_self") {
      const session = verifyBuyerSession(req, cld);
      if (!session) {
        return res.status(401).json({ ok: false, error: "Unauthorized" });
      }
      const emailHash = sha256Hex(session.email).slice(0, 32);
      const publicId = `${ENV_PREFIX}/buyers/${emailHash}.json`;
      await cldDeleteRaw(cld, publicId).catch(() => {});
      res.setHeader("Set-Cookie", buildBuyerCookieHeader(req, "", 0));
      return res.status(200).json({ ok: true, deleted: true });
    }

    return res.status(400).json({ ok: false, error: "Invalid action" });
  } catch (err) {
    return res.status(500).json({ ok: false, error: "সার্ভারে সমস্যা হয়েছে। আবার চেষ্টা করুন।" });
  }
};
