const crypto = require("crypto");

const IS_PREVIEW = process.env.VERCEL_ENV === "preview";
const ENV_PREFIX = IS_PREVIEW ? "20takar-library/preview" : "20takar-library/prod";
const BUYER_COOKIE_NAME = "20tl_buyer_session";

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

function sha256Hex(val) {
  return crypto.createHash("sha256").update(String(val || "")).digest("hex");
}

function safeEqual(a, b) {
  const ha = crypto.createHash("sha256").update(String(a || "")).digest();
  const hb = crypto.createHash("sha256").update(String(b || "")).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(String(password), salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

function verifyPasswordHash(password, stored) {
  const parts = String(stored || "").split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, hexHash] = parts;
  const derived = crypto.scryptSync(String(password), salt, 64);
  const expected = Buffer.from(hexHash, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function getBuyerSessionSecret(cld) {
  const explicit = (process.env.BUYER_SESSION_SECRET || process.env.ADMIN_SESSION_SECRET || "").trim();
  if (explicit) return explicit;
  const seed = cld ? `${cld.cloudName}::${cld.apiSecret}` : "fallback-local";
  return crypto.createHash("sha256").update(`buyer::${seed}::20tl`).digest("hex");
}

function parseCookies(req) {
  const raw = String((req && req.headers && req.headers.cookie) || "");
  const out = {};
  raw.split(";").forEach(part => {
    const idx = part.indexOf("=");
    if (idx === -1) return;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) {
      try {
        out[k] = decodeURIComponent(v);
      } catch {
        out[k] = v;
      }
    }
  });
  return out;
}

function signBuyerSession(buyer, cld) {
  const exp = Date.now() + 7 * 24 * 3600 * 1000; // 7 days
  const payload = Buffer.from(JSON.stringify({
    buyerId: buyer.id,
    email: buyer.email,
    name: buyer.name,
    phone: buyer.phone || "",
    env: IS_PREVIEW ? "preview" : "production",
    exp
  })).toString("base64url");
  const sig = crypto.createHmac("sha256", getBuyerSessionSecret(cld)).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function verifyBuyerSession(req, cld) {
  const cookies = parseCookies(req);
  const token = cookies[BUYER_COOKIE_NAME];
  if (!token) return null;
  const parts = String(token).split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto.createHmac("sha256", getBuyerSessionSecret(cld)).update(payload).digest("base64url");
  if (!safeEqual(sig, expected)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    const curEnv = IS_PREVIEW ? "preview" : "production";
    if (!data || !data.buyerId || !data.exp || Date.now() > data.exp || data.env !== curEnv) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

function buildBuyerCookieHeader(req, value, maxAgeSec) {
  const isHttps = Boolean(process.env.VERCEL) || String((req && req.headers && req.headers["x-forwarded-proto"]) || "").includes("https");
  const parts = [
    `${BUYER_COOKIE_NAME}=${encodeURIComponent(value || "")}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAgeSec}`
  ];
  if (isHttps) parts.push("Secure");
  return parts.join("; ");
}

async function cldReadRawJson(cld, publicId) {
  const ts = Math.floor(Date.now() / 1000);
  const sig = sha1Sign({ public_id: publicId, timestamp: ts, type: "private" }, cld.apiSecret);
  const qs = new URLSearchParams({
    api_key: cld.apiKey,
    public_id: publicId,
    timestamp: String(ts),
    type: "private",
    signature: sig
  });
  const url = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cld.cloudName)}/raw/download?${qs.toString()}`;
  const res = await fetch(url, { cache: "no-store" });
  if (res.status === 404) return null;
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    if (/not found|resource not found/i.test(txt)) return null;
    throw new Error(`Cloudinary raw read failed (${res.status})`);
  }
  const text = await res.text();
  return JSON.parse(text);
}

async function cldWriteRawJson(cld, publicId, assetFolder, obj) {
  const ts = Math.floor(Date.now() / 1000);
  const signParams = {
    asset_folder: assetFolder,
    invalidate: "true",
    overwrite: "true",
    public_id: publicId,
    timestamp: ts,
    type: "private"
  };
  const sig = sha1Sign(signParams, cld.apiSecret);
  const fd = new FormData();
  const fileName = publicId.split("/").pop() || "data.json";
  const blob = new Blob([JSON.stringify(obj)], { type: "application/json" });
  fd.append("file", blob, fileName);
  fd.append("api_key", cld.apiKey);
  fd.append("timestamp", String(ts));
  fd.append("public_id", publicId);
  fd.append("asset_folder", assetFolder);
  fd.append("type", "private");
  fd.append("overwrite", "true");
  fd.append("invalidate", "true");
  fd.append("signature", sig);

  const url = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cld.cloudName)}/raw/upload`;
  const res = await fetch(url, { method: "POST", body: fd });
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(`Cloudinary raw write failed (${res.status}): ${txt.slice(0, 180)}`);
  }
  return true;
}

async function cldDeleteRaw(cld, publicId) {
  const ts = Math.floor(Date.now() / 1000);
  const signParams = {
    invalidate: "true",
    public_id: publicId,
    timestamp: ts,
    type: "private"
  };
  const sig = sha1Sign(signParams, cld.apiSecret);
  const fd = new FormData();
  fd.append("public_id", publicId);
  fd.append("api_key", cld.apiKey);
  fd.append("timestamp", String(ts));
  fd.append("type", "private");
  fd.append("invalidate", "true");
  fd.append("signature", sig);

  const url = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cld.cloudName)}/raw/destroy`;
  const res = await fetch(url, { method: "POST", body: fd });
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(`Cloudinary raw destroy failed (${res.status}): ${txt.slice(0, 160)}`);
  }
  return true;
}

async function cldListRawIds(cld, prefix) {
  const auth = Buffer.from(`${cld.apiKey}:${cld.apiSecret}`).toString("base64");
  const ids = [];
  let nextCursor = "";
  do {
    const qs = new URLSearchParams({
      type: "private",
      prefix,
      max_results: "500"
    });
    if (nextCursor) qs.set("next_cursor", nextCursor);
    const url = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cld.cloudName)}/resources/raw?${qs.toString()}`;
    const res = await fetch(url, { headers: { Authorization: `Basic ${auth}` }, cache: "no-store" });
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      throw new Error(`Cloudinary raw list failed (${res.status}): ${txt.slice(0, 160)}`);
    }
    const data = await res.json();
    const resources = Array.isArray(data.resources) ? data.resources : [];
    for (const r of resources) {
      if (r.public_id && String(r.public_id).startsWith(prefix)) {
        ids.push(String(r.public_id));
      }
    }
    nextCursor = data.next_cursor || "";
  } while (nextCursor);
  return ids;
}

async function cldReadAllRawByPrefix(cld, prefix) {
  const ids = await cldListRawIds(cld, prefix);
  const items = [];
  const batchSize = 10;
  for (let i = 0; i < ids.length; i += batchSize) {
    const chunk = ids.slice(i, i + batchSize);
    const results = await Promise.all(
      chunk.map(id => cldReadRawJson(cld, id).catch(() => null))
    );
    for (const item of results) {
      if (item && typeof item === "object") items.push(item);
    }
  }
  return items;
}

function getClientIp(req) {
  const xff = String((req && req.headers && req.headers["x-forwarded-for"]) || "");
  return (xff.split(",")[0] || (req && req.socket && req.socket.remoteAddress) || "unknown").trim();
}

async function checkRateLimit(cld, scopeKey, maxAttempts, windowMs) {
  const pid = `${ENV_PREFIX}/ratelimits/${sha256Hex(scopeKey).slice(0, 28)}.json`;
  const folder = `${ENV_PREFIX}/ratelimits`;
  const now = Date.now();
  let rec = null;
  try {
    rec = await cldReadRawJson(cld, pid);
  } catch {
    return { allowed: true };
  }
  if (!rec || !rec.resetAt || now > Number(rec.resetAt)) {
    await cldWriteRawJson(cld, pid, folder, { count: 1, resetAt: now + windowMs }).catch(() => {});
    return { allowed: true };
  }
  if (Number(rec.count) >= maxAttempts) {
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((Number(rec.resetAt) - now) / 1000)) };
  }
  await cldWriteRawJson(cld, pid, folder, { count: Number(rec.count) + 1, resetAt: Number(rec.resetAt) }).catch(() => {});
  return { allowed: true };
}

function parseJsonBody(req) {
  if (!req.body) return {};
  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body);
    } catch {
      return null;
    }
  }
  return typeof req.body === "object" ? req.body : null;
}

module.exports = {
  IS_PREVIEW,
  ENV_PREFIX,
  BUYER_COOKIE_NAME,
  getCloudinaryConfig,
  sha1Sign,
  sha256Hex,
  safeEqual,
  hashPassword,
  verifyPasswordHash,
  signBuyerSession,
  verifyBuyerSession,
  buildBuyerCookieHeader,
  cldReadRawJson,
  cldWriteRawJson,
  cldDeleteRaw,
  cldListRawIds,
  cldReadAllRawByPrefix,
  getClientIp,
  checkRateLimit,
  parseJsonBody
};
