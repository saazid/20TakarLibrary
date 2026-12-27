const crypto = require("crypto");

function safeEqual(a, b) {
  const ha = crypto.createHash("sha256").update(String(a || "")).digest();
  const hb = crypto.createHash("sha256").update(String(b || "")).digest();
  return crypto.timingSafeEqual(ha, hb);
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.setHeader("Pragma", "no-cache");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const expectedEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const expectedPassword = (process.env.ADMIN_PASSWORD || "").trim();

  if (!expectedEmail || !expectedPassword) {
    const missing = [
      !expectedEmail ? "ADMIN_EMAIL" : null,
      !expectedPassword ? "ADMIN_PASSWORD" : null
    ].filter(Boolean);
    return res.status(500).json({
      authenticated: false,
      error: `Server admin credentials are not configured. Missing Vercel Environment Variable(s): ${missing.join(", ")}. Please add them in Vercel Project Settings -> Environment Variables and redeploy.`
    });
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: "Invalid JSON payload" });
    }
  }

  const email = String((body && body.email) || "").trim().toLowerCase();
  const password = String((body && body.password) || "");

  if (!email || !password) {
    return res.status(400).json({ error: "ইমেইল এবং পাসওয়ার্ড প্রয়োজন।" });
  }

  const emailOk = safeEqual(email, expectedEmail);
  const passOk = safeEqual(password, expectedPassword);

  if (!emailOk || !passOk) {
    return res.status(401).json({ authenticated: false, error: "ইমেইল বা পাসওয়ার্ড সঠিক নয়।" });
  }

  const token = crypto.randomBytes(32).toString("hex");
  return res.status(200).json({
    authenticated: true,
    token,
    expiresIn: 3600
  });
};
