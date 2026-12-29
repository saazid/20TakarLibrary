const crypto = require("crypto");
const { verifyToken } = require("./_auth");

const UPLOAD_FOLDER = "20takar-library";

function sha1Sign(params, apiSecret) {
  const sorted = Object.keys(params)
    .filter(k => params[k] !== undefined && params[k] !== null && params[k] !== "")
    .sort()
    .map(k => `${k}=${params[k]}`)
    .join("&");
  return crypto.createHash("sha1").update(sorted + apiSecret).digest("hex");
}

function parseBody(req) {
  if (!req.body) return {};
  if (typeof req.body === "string") {
    try { return JSON.parse(req.body); } catch { return null; }
  }
  return typeof req.body === "object" ? req.body : null;
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.setHeader("Pragma", "no-cache");

  const authHeader = String((req.headers && req.headers.authorization) || "");
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!verifyToken(token)) {
    return res.status(401).json({ ok: false, error: "Unauthorized" });
  }

  const cloudName = (process.env.CLOUDINARY_CLOUD_NAME || "").trim();
  const apiKey = (process.env.CLOUDINARY_API_KEY || "").trim();
  const apiSecret = (process.env.CLOUDINARY_API_SECRET || "").trim();
  if (!cloudName || !apiKey || !apiSecret) {
    return res.status(500).json({ ok: false, error: "Cloudinary credentials are not configured on the server." });
  }

  // POST: Issue signed upload parameters locked to Dynamic Folder asset_folder = "20takar-library"
  if (req.method === "POST") {
    const body = parseBody(req);
    if (!body) return res.status(400).json({ ok: false, error: "Invalid JSON payload" });

    const timestamp = Math.floor(Date.now() / 1000);
    const rawBookId = String(body.bookId || "").trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);

    // Dynamic Folders mode: asset_folder places the image in "20takar-library"
    const signParams = {
      asset_folder: UPLOAD_FOLDER,
      timestamp
    };
    if (rawBookId) {
      signParams.tags = rawBookId;
      signParams.context = `book_id=${rawBookId}`;
    }

    const signature = sha1Sign(signParams, apiSecret);

    return res.status(200).json({
      ok: true,
      cloudName,
      apiKey,
      asset_folder: UPLOAD_FOLDER,
      folder: UPLOAD_FOLDER,
      timestamp,
      signature,
      tags: signParams.tags || "",
      context: signParams.context || ""
    });
  }

  // DELETE: Admin-only safe delete strictly scoped to images inside "20takar-library"
  if (req.method === "DELETE") {
    const body = parseBody(req);
    const publicId = String((body && body.public_id) || (req.query && req.query.public_id) || "").trim();
    if (!publicId) {
      return res.status(400).json({ ok: false, error: "public_id is required" });
    }

    const basicAuth = Buffer.from(`${apiKey}:${apiSecret}`).toString("base64");
    const infoUrl = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/resources/image/upload/${encodeURIComponent(publicId)}`;
    const infoRes = await fetch(infoUrl, { headers: { Authorization: `Basic ${basicAuth}` }, cache: "no-store" });
    if (infoRes.status === 404) {
      return res.status(200).json({ ok: true, deleted: false, message: "Asset already missing" });
    }
    if (!infoRes.ok) {
      return res.status(502).json({ ok: false, error: "Could not verify asset folder before delete" });
    }
    const info = await infoRes.json();
    const inAllowedFolder = info.asset_folder === UPLOAD_FOLDER || String(info.public_id || "").startsWith(`${UPLOAD_FOLDER}/`);
    if (!inAllowedFolder) {
      return res.status(403).json({ ok: false, error: "Forbidden: asset is outside 20takar-library" });
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const sig = sha1Sign({ invalidate: "true", public_id: publicId, timestamp }, apiSecret);
    const fd = new FormData();
    fd.append("public_id", publicId);
    fd.append("api_key", apiKey);
    fd.append("timestamp", String(timestamp));
    fd.append("invalidate", "true");
    fd.append("signature", sig);

    const delUrl = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/destroy`;
    const delRes = await fetch(delUrl, { method: "POST", body: fd });
    const delData = await delRes.json().catch(() => ({}));
    return res.status(delRes.ok ? 200 : 502).json({ ok: delRes.ok, result: delData.result || "" });
  }

  res.setHeader("Allow", "POST, DELETE");
  return res.status(405).json({ ok: false, error: "Method Not Allowed" });
};
