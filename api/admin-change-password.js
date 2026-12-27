const {
  verifyToken,
  getKvConfig,
  verifyActivePassword,
  hashPassword,
  saveStoredPasswordHash
} = require("./_auth");

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.setHeader("Pragma", "no-cache");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const authHeader = String(req.headers.authorization || "");
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  const session = verifyToken(token);
  if (!session) {
    return res.status(401).json({ error: "সেশন অবৈধ বা মেয়াদ শেষ হয়েছে। অনুগ্রহ করে পুনরায় লগইন করুন।" });
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: "Invalid JSON payload" });
    }
  }

  const currentPassword = String((body && body.currentPassword) || "");
  const newPassword = String((body && body.newPassword) || "");
  const confirmPassword = String((body && body.confirmPassword) || "");

  if (!currentPassword || !newPassword || !confirmPassword) {
    return res.status(400).json({ error: "সবগুলো পাসওয়ার্ড ঘর পূরণ করুন।" });
  }
  if (newPassword.length < 8) {
    return res.status(400).json({ error: "নতুন পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।" });
  }
  if (newPassword !== confirmPassword) {
    return res.status(400).json({ error: "নতুন পাসওয়ার্ড এবং নিশ্চিতকরণ পাসওয়ার্ড মেলেনি।" });
  }

  const currentOk = await verifyActivePassword(currentPassword);
  if (!currentOk) {
    return res.status(401).json({ error: "বর্তমান পাসওয়ার্ড সঠিক নয়।" });
  }

  if (!getKvConfig()) {
    return res.status(503).json({
      error: "স্থায়ীভাবে পাসওয়ার্ড হ্যাশ সংরক্ষণের জন্য Vercel KV বা Upstash Redis (KV_REST_API_URL ও KV_REST_API_TOKEN) যুক্ত করা প্রয়োজন।"
    });
  }

  const saltedHash = hashPassword(newPassword);
  const saved = await saveStoredPasswordHash(saltedHash);
  if (!saved) {
    return res.status(500).json({ error: "নতুন পাসওয়ার্ড সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।" });
  }

  return res.status(200).json({
    updated: true,
    message: "✅ পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে! নিরাপত্তার জন্য অনুগ্রহ করে নতুন পাসওয়ার্ড দিয়ে পুনরায় লগইন করুন।"
  });
};
