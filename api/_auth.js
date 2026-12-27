const crypto = require("crypto");

const HASH_KEY = "20tl:admin_password_hash";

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

function verifyScryptHash(password, stored) {
  const parts = String(stored || "").split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, hexHash] = parts;
  const derived = crypto.scryptSync(String(password), salt, 64);
  const expected = Buffer.from(hexHash, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function getTokenSecret() {
  const explicit = (process.env.ADMIN_SESSION_SECRET || "").trim();
  if (explicit) return explicit;
  const em = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const pw = (process.env.ADMIN_PASSWORD || "").trim();
  return crypto.createHash("sha256").update(`${em}::${pw}::20tl`).digest("hex");
}

function signToken(email) {
  const exp = Date.now() + 3600 * 1000;
  const nonce = crypto.randomBytes(16).toString("hex");
  const payload = Buffer.from(JSON.stringify({ email, exp, nonce })).toString("base64url");
  const sig = crypto.createHmac("sha256", getTokenSecret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function verifyToken(token) {
  const parts = String(token || "").split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac("sha256", getTokenSecret()).update(payload).digest("base64url");
  if (!safeEqual(sig, expectedSig)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data || !data.exp || Date.now() > data.exp) return null;
    return data;
  } catch {
    return null;
  }
}

function getKvConfig() {
  const url = (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "").trim().replace(/\/+$/, "");
  const token = (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "").trim();
  return url && token ? { url, token } : null;
}

async function getStoredPasswordHash() {
  const kv = getKvConfig();
  if (!kv) return null;
  const res = await fetch(`${kv.url}/get/${encodeURIComponent(HASH_KEY)}`, {
    headers: { Authorization: `Bearer ${kv.token}` }
  });
  if (!res.ok) return null;
  const data = await res.json().catch(() => null);
  return data && typeof data.result === "string" ? data.result : null;
}

async function saveStoredPasswordHash(hash) {
  const kv = getKvConfig();
  if (!kv) return false;
  const res = await fetch(`${kv.url}/set/${encodeURIComponent(HASH_KEY)}/${encodeURIComponent(hash)}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${kv.token}` }
  });
  return res.ok;
}

async function verifyActivePassword(candidatePassword) {
  const storedHash = await getStoredPasswordHash();
  if (storedHash) {
    return verifyScryptHash(candidatePassword, storedHash);
  }
  const expectedPassword = (process.env.ADMIN_PASSWORD || "").trim();
  return Boolean(expectedPassword) && safeEqual(candidatePassword, expectedPassword);
}

module.exports = {
  safeEqual,
  hashPassword,
  verifyScryptHash,
  signToken,
  verifyToken,
  getKvConfig,
  getStoredPasswordHash,
  saveStoredPasswordHash,
  verifyActivePassword
};
