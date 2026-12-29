const crypto = require("crypto");
const { verifyToken, getKvConfig } = require("./_auth");

const IS_PREVIEW = process.env.VERCEL_ENV === "preview";
const OVERRIDES_KEY = IS_PREVIEW ? "20tl:book_overrides_preview" : "20tl:book_overrides";
const CLOUDINARY_RAW_PUBLIC_ID = IS_PREVIEW
  ? "20takar-library/book_overrides_preview.json"
  : "20takar-library/book_overrides.json";

function getCloudinaryConfig() {
  const cloudName = (process.env.CLOUDINARY_CLOUD_NAME || "").trim();
  const apiKey = (process.env.CLOUDINARY_API_KEY || "").trim();
  const apiSecret = (process.env.CLOUDINARY_API_SECRET || "").trim();
  return cloudName && apiKey && apiSecret ? { cloudName, apiKey, apiSecret } : null;
}

function sha1Sign(params, apiSecret) {
  const sorted = Object.keys(params)
    .filter(k => params[k] !== undefined && params[k] !== null && params[k] !== "")
    .sort()
    .map(k => `${k}=${params[k]}`)
    .join("&");
  return crypto.createHash("sha1").update(sorted + apiSecret).digest("hex");
}

function normalizeOverrides(data) {
  const d = data && typeof data === "object" ? data : {};
  return {
    covers: d.covers && typeof d.covers === "object" ? d.covers : {},
    featured: d.featured && typeof d.featured === "object" ? d.featured : {},
    highlightOrder: Array.isArray(d.highlightOrder) ? d.highlightOrder.map(String) : []
  };
}

async function kvGet(kv) {
  const res = await fetch(`${kv.url}/get/${encodeURIComponent(OVERRIDES_KEY)}`, {
    headers: { Authorization: `Bearer ${kv.token}` }
  });
  if (!res.ok) return normalizeOverrides({});
  const data = await res.json().catch(() => null);
  if (!data || typeof data.result !== "string") return normalizeOverrides({});
  try {
    return normalizeOverrides(JSON.parse(data.result));
  } catch {
    return normalizeOverrides({});
  }
}

async function kvSet(kv, obj) {
  const res = await fetch(`${kv.url}/set/${encodeURIComponent(OVERRIDES_KEY)}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${kv.token}`,
      "Content-Type": "text/plain"
    },
    body: JSON.stringify(obj)
  });
  return res.ok;
}

async function cloudinaryGet(cld) {
  const ts = Math.floor(Date.now() / 1000);
  const sig = sha1Sign({ public_id: CLOUDINARY_RAW_PUBLIC_ID, timestamp: ts, type: "private" }, cld.apiSecret);
  const qs = new URLSearchParams({
    api_key: cld.apiKey,
    public_id: CLOUDINARY_RAW_PUBLIC_ID,
    timestamp: String(ts),
    type: "private",
    signature: sig
  });
  const url = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cld.cloudName)}/raw/download?${qs.toString()}`;
  const res = await fetch(url);
  if (res.status === 404) return normalizeOverrides({});
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    if (/not found/i.test(txt)) return normalizeOverrides({});
    throw new Error(`Cloudinary read failed (${res.status})`);
  }
  try {
    return normalizeOverrides(JSON.parse(await res.text()));
  } catch {
    return normalizeOverrides({});
  }
}

async function cloudinarySet(cld, obj) {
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
  const blob = new Blob([JSON.stringify(obj)], { type: "application/json" });
  fd.append("file", blob, "book_overrides.json");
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
    throw new Error(`Cloudinary write failed (${res.status}): ${txt.slice(0, 160)}`);
  }
  return true;
}

function getBackend() {
  const kv = getKvConfig();
  if (kv) return { type: "kv", cfg: kv };
  const cld = getCloudinaryConfig();
  if (cld) return { type: "cloudinary", cfg: cld };
  return null;
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
  const backend = getBackend();

  if (req.method === "GET") {
    if (!backend) {
      return res.status(200).json({ persistent: false, covers: {}, featured: {}, highlightOrder: [] });
    }
    try {
      const data = backend.type === "kv" ? await kvGet(backend.cfg) : await cloudinaryGet(backend.cfg);
      return res.status(200).json({
        persistent: true,
        backend: backend.type,
        covers: data.covers,
        featured: data.featured,
        highlightOrder: data.highlightOrder
      });
    } catch (err) {
      return res.status(500).json({ persistent: false, error: err.message, covers: {}, featured: {}, highlightOrder: [] });
    }
  }

  if (req.method === "POST") {
    const authHeader = String(req.headers.authorization || "");
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    if (!verifyToken(token)) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    if (!backend) {
      return res.status(200).json({ persistent: false, saved: false });
    }

    let body = req.body;
    if (typeof body === "string") {
      try { body = JSON.parse(body); } catch { return res.status(400).json({ error: "Invalid JSON" }); }
    }
    body = body || {};

    try {
      const current = backend.type === "kv" ? await kvGet(backend.cfg) : await cloudinaryGet(backend.cfg);
      const next = {
        covers: { ...(current.covers || {}), ...(body.covers || {}) },
        featured: { ...(current.featured || {}), ...(body.featured || {}) },
        highlightOrder: Array.isArray(body.highlightOrder)
          ? body.highlightOrder.map(String)
          : (current.highlightOrder || [])
      };
      const ok = backend.type === "kv" ? await kvSet(backend.cfg, next) : await cloudinarySet(backend.cfg, next);
      return res.status(ok ? 200 : 500).json({ persistent: true, backend: backend.type, saved: ok, ...next });
    } catch (err) {
      return res.status(500).json({ persistent: false, saved: false, error: err.message });
    }
  }

  res.setHeader("Allow", "GET, POST");
  return res.status(405).json({ error: "Method Not Allowed" });
};
