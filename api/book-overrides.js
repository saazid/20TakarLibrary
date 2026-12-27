const { verifyToken, getKvConfig } = require("./_auth");

const OVERRIDES_KEY = "20tl:book_overrides";

async function kvGet(kv) {
  const res = await fetch(`${kv.url}/get/${encodeURIComponent(OVERRIDES_KEY)}`, {
    headers: { Authorization: `Bearer ${kv.token}` }
  });
  if (!res.ok) return {};
  const data = await res.json().catch(() => null);
  if (!data || typeof data.result !== "string") return {};
  try {
    return JSON.parse(data.result) || {};
  } catch {
    return {};
  }
}

async function kvSet(kv, obj) {
  const res = await fetch(`${kv.url}/set/${encodeURIComponent(OVERRIDES_KEY)}/${encodeURIComponent(JSON.stringify(obj))}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${kv.token}` }
  });
  return res.ok;
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");

  const kv = getKvConfig();

  if (req.method === "GET") {
    if (!kv) return res.status(200).json({ persistent: false, covers: {}, featured: {} });
    const data = await kvGet(kv);
    return res.status(200).json({
      persistent: true,
      covers: data.covers || {},
      featured: data.featured || {}
    });
  }

  if (req.method === "POST") {
    const authHeader = String(req.headers.authorization || "");
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    if (!verifyToken(token)) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    if (!kv) {
      return res.status(200).json({ persistent: false, saved: false });
    }

    let body = req.body;
    if (typeof body === "string") {
      try { body = JSON.parse(body); } catch { return res.status(400).json({ error: "Invalid JSON" }); }
    }

    const current = await kvGet(kv);
    const nextCovers = { ...(current.covers || {}), ...((body && body.covers) || {}) };
    const nextFeatured = { ...(current.featured || {}), ...((body && body.featured) || {}) };

    const ok = await kvSet(kv, { covers: nextCovers, featured: nextFeatured });
    return res.status(ok ? 200 : 500).json({ persistent: true, saved: ok });
  }

  res.setHeader("Allow", "GET, POST");
  return res.status(405).json({ error: "Method Not Allowed" });
};
