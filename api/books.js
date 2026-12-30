const crypto = require("crypto");
const { verifyToken, getKvConfig } = require("./_auth");

const ALLOWED_SECTIONS = new Set([
  "science",
  "technology",
  "geo-environment",
  "research",
  "career"
]);

const IS_PREVIEW = process.env.VERCEL_ENV === "preview";
const BOOKS_KV_KEY = IS_PREVIEW ? "20tl:books_db_preview" : "20tl:books_db";
const CLOUDINARY_RAW_PUBLIC_ID = IS_PREVIEW
  ? "20takar-library/books_db_preview.json"
  : "20takar-library/books_db.json";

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

function getBearerToken(req) {
  const authHeader = String((req.headers && req.headers.authorization) || "");
  return authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
}

function parseBody(req) {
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

function sanitizeUrl(val, allowDataImage) {
  const s = String(val || "").trim();
  if (!s) return "";
  if (/^https?:\/\//i.test(s)) return s;
  if (allowDataImage && /^data:image\/(svg\+xml|png|jpe?g|webp|gif);/i.test(s)) return s;
  return "";
}

function sanitizePrice(val) {
  if (val === undefined || val === null || val === "") return 20;
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100) / 100;
}

function validateAndNormalizeBook(raw, existing) {
  const b = raw && typeof raw === "object" ? raw : {};
  const id = String((existing && existing.id) || b.id || crypto.randomUUID()).trim().slice(0, 80);
  const section = String(b.section !== undefined ? b.section : (existing ? existing.section : "")).trim();
  const name = String(b.name !== undefined ? b.name : (existing ? existing.name : "")).trim().slice(0, 150);
  const author = String(b.author !== undefined ? b.author : (existing ? existing.author : "")).trim().slice(0, 100);
  const rawPrice = b.price !== undefined ? b.price : (existing && existing.price !== undefined ? existing.price : 20);
  const price = sanitizePrice(rawPrice);
  const cover = b.cover !== undefined
    ? sanitizeUrl(b.cover, true)
    : (existing ? sanitizeUrl(existing.cover, true) : "");
  const previewUrl = b.previewUrl !== undefined
    ? sanitizeUrl(b.previewUrl, false)
    : (existing ? sanitizeUrl(existing.previewUrl, false) : "");
  let previewType = "";
  if (previewUrl) {
    const rawType = String(b.previewType !== undefined ? b.previewType : (existing ? existing.previewType : "")).trim().toLowerCase();
    if (rawType === "pdf" || rawType === "image") {
      previewType = rawType;
    } else {
      previewType = (/\.pdf(\?|#|$)/i.test(previewUrl) || /\/raw\/upload\//i.test(previewUrl)) ? "pdf" : "image";
    }
  }
  const pdfLink = b.pdf_link !== undefined
    ? sanitizeUrl(b.pdf_link, false)
    : (existing ? sanitizeUrl(existing.pdf_link, false) : "");
  const featured = b.featured !== undefined ? Boolean(b.featured) : (existing ? Boolean(existing.featured) : false);
  const canSell = b.can_sell !== undefined ? Boolean(b.can_sell) : (existing ? Boolean(existing.can_sell) : true);
  const createdAt = (existing && existing.created_at) || b.created_at || new Date().toISOString();
  const updatedAt = new Date().toISOString();

  if (!ALLOWED_SECTIONS.has(section)) {
    return { error: "অনুগ্রহ করে একটি বৈধ ক্যাটাগরি নির্বাচন করুন (বিজ্ঞান, প্রযুক্তি, ভূ-পরিবেশ, গবেষণা, ক্যারিয়ার)।" };
  }
  if (!name || name.length < 1) {
    return { error: "অনুগ্রহ করে বইয়ের নাম লিখুন।" };
  }
  if (!author || author.length < 1) {
    return { error: "অনুগ্রহ করে লেখকের নাম লিখুন।" };
  }
  if (price === null) {
    return { error: "অনুগ্রহ করে বইয়ের বৈধ মূল্য (০ বা তার বেশি সংখ্যা) লিখুন।" };
  }
  if (b.previewUrl && !previewUrl) {
    return { error: "প্রিভিউ লিংকটি অবশ্যই http:// বা https:// দিয়ে শুরু হতে হবে।" };
  }
  if (b.pdf_link && !pdfLink) {
    return { error: "PDF লিংকটি অবশ্যই http:// বা https:// দিয়ে শুরু হতে হবে।" };
  }

  return {
    book: {
      id,
      section,
      name,
      author,
      price,
      cover,
      previewUrl,
      previewType,
      pdf_link: pdfLink,
      can_sell: canSell,
      featured,
      created_at: createdAt,
      updated_at: updatedAt
    }
  };
}

function normalizeDb(raw) {
  if (Array.isArray(raw)) {
    return { books: raw, highlightOrder: [] };
  }
  const d = raw && typeof raw === "object" ? raw : {};
  return {
    books: Array.isArray(d.books) ? d.books : [],
    highlightOrder: Array.isArray(d.highlightOrder) ? d.highlightOrder.map(String) : []
  };
}

function getBackend() {
  const kv = getKvConfig();
  if (kv) return { type: "kv", cfg: kv };
  const cld = getCloudinaryConfig();
  if (cld) return { type: "cloudinary", cfg: cld };
  return null;
}

async function kvRead(kv) {
  const res = await fetch(`${kv.url}/get/${encodeURIComponent(BOOKS_KV_KEY)}`, {
    headers: { Authorization: `Bearer ${kv.token}` }
  });
  if (res.status === 404) return { books: [], highlightOrder: [] };
  if (!res.ok) throw new Error(`KV read failed (${res.status})`);
  const data = await res.json().catch(() => null);
  if (!data || data.result === null || data.result === undefined) {
    return { books: [], highlightOrder: [] };
  }
  if (typeof data.result !== "string") {
    throw new Error("KV returned unexpected payload");
  }
  return normalizeDb(JSON.parse(data.result));
}

async function kvWrite(kv, dbObj) {
  const res = await fetch(`${kv.url}/set/${encodeURIComponent(BOOKS_KV_KEY)}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${kv.token}`,
      "Content-Type": "text/plain"
    },
    body: JSON.stringify(dbObj)
  });
  if (!res.ok) throw new Error(`KV write failed (${res.status})`);
  return true;
}

async function cldRead(cld) {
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
  if (res.status === 404) return { books: [], highlightOrder: [] };
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    if (/not found|resource not found/i.test(txt)) return { books: [], highlightOrder: [] };
    throw new Error(`Storage read failed (${res.status})`);
  }
  const text = await res.text();
  return normalizeDb(JSON.parse(text));
}

async function cldWrite(cld, dbObj) {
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
  const blob = new Blob([JSON.stringify(dbObj)], { type: "application/json" });
  const fileName = IS_PREVIEW ? "books_db_preview.json" : "books_db.json";
  fd.append("file", blob, fileName);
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
    throw new Error(`Storage write failed (${res.status})`);
  }
  return true;
}

async function readDb(backend) {
  return backend.type === "kv" ? kvRead(backend.cfg) : cldRead(backend.cfg);
}

async function writeDb(backend, dbObj) {
  return backend.type === "kv" ? kvWrite(backend.cfg, dbObj) : cldWrite(backend.cfg, dbObj);
}

function publicBook(b) {
  const p = sanitizePrice(b.price);
  return {
    id: b.id,
    section: b.section,
    name: b.name,
    author: b.author || "",
    price: p !== null ? p : 20,
    cover: b.cover || "",
    previewUrl: b.previewUrl || "",
    previewType: b.previewType || "",
    can_sell: Boolean(b.can_sell !== false),
    featured: Boolean(b.featured),
    created_at: b.created_at || "",
    updated_at: b.updated_at || ""
  };
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");

  const backend = getBackend();
  if (!backend) {
    return res.status(503).json({
      ok: false,
      persistent: false,
      error: "No persistent book storage configured."
    });
  }

  try {
    if (req.method === "GET") {
      const db = await readDb(backend);
      const isAdmin = Boolean(verifyToken(getBearerToken(req)));
      const booksOut = isAdmin ? db.books : db.books.map(publicBook);
      return res.status(200).json({
        ok: true,
        persistent: true,
        scope: IS_PREVIEW ? "preview" : "production",
        books: booksOut,
        highlightOrder: db.highlightOrder
      });
    }

    // All write methods require authenticated Admin Bearer token
    if (!verifyToken(getBearerToken(req))) {
      return res.status(401).json({ ok: false, error: "Unauthorized" });
    }

    const body = parseBody(req);
    if (!body) {
      return res.status(400).json({ ok: false, error: "Invalid JSON payload" });
    }

    // Always read current DB first; if read fails, error is thrown and DB is NEVER overwritten
    const db = await readDb(backend);

    if (req.method === "POST") {
      // Batch atomic sync from Admin "সেভ করুন" button
      if (body.action === "sync") {
        let nextBooks = db.books.slice();
        const delSet = new Set(Array.isArray(body.deletes) ? body.deletes.map(String) : []);
        if (delSet.size) {
          nextBooks = nextBooks.filter(b => !delSet.has(String(b.id)));
        }

        const adds = Array.isArray(body.adds) ? body.adds : [];
        for (let i = adds.length - 1; i >= 0; i--) {
          const check = validateAndNormalizeBook(adds[i], null);
          if (check.error) {
            return res.status(400).json({ ok: false, error: check.error });
          }
          nextBooks = nextBooks.filter(b => String(b.id) !== String(check.book.id));
          nextBooks.unshift(check.book);
        }

        const edits = body.edits && typeof body.edits === "object" ? body.edits : {};
        for (const [id, patch] of Object.entries(edits)) {
          if (delSet.has(String(id))) continue;
          const idx = nextBooks.findIndex(b => String(b.id) === String(id));
          if (idx === -1) continue;
          const check = validateAndNormalizeBook(patch, nextBooks[idx]);
          if (check.error) {
            return res.status(400).json({ ok: false, error: check.error });
          }
          nextBooks[idx] = check.book;
        }

        const validIds = new Set(nextBooks.filter(b => b.featured).map(b => String(b.id)));
        let nextOrder = Array.isArray(body.highlightOrder)
          ? body.highlightOrder.map(String).filter(id => validIds.has(id))
          : (db.highlightOrder || []).map(String).filter(id => validIds.has(id));
        // Deduplicate while preserving order
        nextOrder = Array.from(new Set(nextOrder));

        const nextDb = { books: nextBooks, highlightOrder: nextOrder };
        await writeDb(backend, nextDb);
        return res.status(200).json({
          ok: true,
          persistent: true,
          scope: IS_PREVIEW ? "preview" : "production",
          books: nextBooks,
          highlightOrder: nextOrder
        });
      }

      // Single book create
      const check = validateAndNormalizeBook(body, null);
      if (check.error) {
        return res.status(400).json({ ok: false, error: check.error });
      }
      const nextBooks = [check.book, ...db.books.filter(b => String(b.id) !== String(check.book.id))];
      const nextOrder = check.book.featured
        ? Array.from(new Set([...db.highlightOrder, check.book.id]))
        : db.highlightOrder.filter(id => id !== check.book.id);
      await writeDb(backend, { books: nextBooks, highlightOrder: nextOrder });
      return res.status(201).json({
        ok: true,
        persistent: true,
        book: check.book,
        books: nextBooks,
        highlightOrder: nextOrder
      });
    }

    if (req.method === "PATCH") {
      const id = String(body.id || "").trim();
      if (!id) {
        if (Array.isArray(body.highlightOrder)) {
          const validIds = new Set(db.books.filter(b => b.featured).map(b => String(b.id)));
          const nextOrder = Array.from(new Set(body.highlightOrder.map(String).filter(x => validIds.has(x))));
          await writeDb(backend, { books: db.books, highlightOrder: nextOrder });
          return res.status(200).json({ ok: true, persistent: true, books: db.books, highlightOrder: nextOrder });
        }
        return res.status(400).json({ ok: false, error: "Book id is required" });
      }

      const idx = db.books.findIndex(b => String(b.id) === id);
      if (idx === -1) {
        return res.status(404).json({ ok: false, error: "বইটি পাওয়া যায়নি।" });
      }
      const check = validateAndNormalizeBook(body, db.books[idx]);
      if (check.error) {
        return res.status(400).json({ ok: false, error: check.error });
      }
      const nextBooks = db.books.slice();
      nextBooks[idx] = check.book;
      let nextOrder = db.highlightOrder.filter(x => x !== id);
      if (check.book.featured) {
        const prevIdx = db.highlightOrder.indexOf(id);
        if (prevIdx !== -1) nextOrder.splice(prevIdx, 0, id);
        else nextOrder.push(id);
      }
      await writeDb(backend, { books: nextBooks, highlightOrder: nextOrder });
      return res.status(200).json({
        ok: true,
        persistent: true,
        book: check.book,
        books: nextBooks,
        highlightOrder: nextOrder
      });
    }

    if (req.method === "DELETE") {
      const ids = Array.isArray(body.ids)
        ? body.ids.map(String)
        : (body.id ? [String(body.id)] : (req.query && req.query.id ? [String(req.query.id)] : []));
      if (!ids.length) {
        return res.status(400).json({ ok: false, error: "Book id(s) required" });
      }
      const delSet = new Set(ids);
      const nextBooks = db.books.filter(b => !delSet.has(String(b.id)));
      const nextOrder = db.highlightOrder.filter(x => !delSet.has(String(x)));
      await writeDb(backend, { books: nextBooks, highlightOrder: nextOrder });
      return res.status(200).json({
        ok: true,
        persistent: true,
        books: nextBooks,
        highlightOrder: nextOrder
      });
    }

    res.setHeader("Allow", "GET, POST, PATCH, DELETE");
    return res.status(405).json({ ok: false, error: "Method Not Allowed" });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: "সার্ভারে বইয়ের তথ্য সংরক্ষণ বা লোড করতে সমস্যা হয়েছে।"
    });
  }
};
