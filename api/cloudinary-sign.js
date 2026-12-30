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

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.setHeader("Pragma", "no-cache");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "Method Not Allowed" });
  }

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

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ ok: false, error: "Invalid JSON payload" });
    }
  }
  body = body || {};

  const timestamp = Math.floor(Date.now() / 1000);
  const rawBookId = String(body.bookId || "").trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
  const kind = String(body.kind || "cover").trim().toLowerCase();
  const targetFolder = kind === "preview" ? `${UPLOAD_FOLDER}/previews` : UPLOAD_FOLDER;

  const signParams = {
    folder: targetFolder,
    timestamp
  };
  const tags = [];
  if (kind === "preview") tags.push("preview");
  if (rawBookId) {
    tags.push(rawBookId);
    signParams.context = `book_id=${rawBookId}`;
  }
  if (tags.length) {
    signParams.tags = tags.join(",");
  }

  const signature = sha1Sign(signParams, apiSecret);

  return res.status(200).json({
    ok: true,
    cloudName,
    apiKey,
    folder: targetFolder,
    timestamp,
    signature,
    tags: signParams.tags || "",
    context: signParams.context || ""
  });
};
