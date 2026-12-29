const { verifyToken } = require("./_auth");
const { ENV_PREFIX, getCloudinaryConfig, cldReadAllRawByPrefix } = require("./_cld");

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.setHeader("Pragma", "no-cache");

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ ok: false, error: "Method Not Allowed" });
  }

  const authHeader = String((req.headers && req.headers.authorization) || "");
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!verifyToken(token)) {
    return res.status(401).json({ ok: false, error: "Unauthorized" });
  }

  const cld = getCloudinaryConfig();
  if (!cld) {
    return res.status(503).json({ ok: false, error: "Storage is not configured." });
  }

  try {
    const rawBuyers = await cldReadAllRawByPrefix(cld, `${ENV_PREFIX}/buyers/`);
    const buyers = rawBuyers
      .map(b => ({
        id: b.id,
        name: b.name || "",
        email: b.email || "",
        phone: b.phone || "",
        createdAt: b.createdAt || ""
      }))
      .sort((a, b) => Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0));

    return res.status(200).json({ ok: true, buyers });
  } catch {
    return res.status(500).json({ ok: false, error: "পাঠক তালিকা লোড করা যায়নি।" });
  }
};
