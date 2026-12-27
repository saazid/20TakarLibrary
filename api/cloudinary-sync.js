module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "public, max-age=30, s-maxage=60, stale-while-revalidate=120");

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const cloudName = (process.env.CLOUDINARY_CLOUD_NAME || "").trim();
  const apiKey = (process.env.CLOUDINARY_API_KEY || "").trim();
  const apiSecret = (process.env.CLOUDINARY_API_SECRET || "").trim();

  if (!cloudName || !apiKey || !apiSecret) {
    const missing = [
      !cloudName ? "CLOUDINARY_CLOUD_NAME" : null,
      !apiKey ? "CLOUDINARY_API_KEY" : null,
      !apiSecret ? "CLOUDINARY_API_SECRET" : null
    ].filter(Boolean);
    return res.status(500).json({
      ok: false,
      error: `Missing Vercel Environment Variable(s): ${missing.join(", ")}`
    });
  }

  const auth = Buffer.from(`${apiKey}:${apiSecret}`).toString("base64");

  async function fetchResources(prefix) {
    const qs = new URLSearchParams({
      type: "upload",
      max_results: "500",
      context: "true",
      tags: "true"
    });
    if (prefix) qs.set("prefix", prefix);
    const url = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/resources/image?${qs.toString()}`;
    const r = await fetch(url, { headers: { Authorization: `Basic ${auth}` } });
    if (!r.ok) {
      const errText = await r.text().catch(() => "");
      throw new Error(`Cloudinary API ${r.status}: ${errText}`);
    }
    return r.json();
  }

  try {
    let data = await fetchResources("20takar-library/");
    let resources = Array.isArray(data.resources) ? data.resources : [];
    if (resources.length === 0) {
      data = await fetchResources("");
      resources = Array.isArray(data.resources) ? data.resources : [];
    }

    const byBookId = {};
    const byTitle = {};
    const items = resources.map(r => {
      const pid = String(r.public_id || "");
      const tags = Array.isArray(r.tags) ? r.tags : [];
      const ctxCustom = (r.context && r.context.custom) || {};
      const bookId = ctxCustom.book_id || tags.find(t => /^(drv-|pop-|[0-9a-f-]{8,})/.test(t)) || "";
      if (bookId && r.secure_url) {
        byBookId[bookId] = r.secure_url;
      }
      // Also match if public_id ends with /<bookId>
      const tail = pid.split("/").pop() || "";
      if (/^(drv-|pop-)\d+$/.test(tail) && r.secure_url) {
        byBookId[tail] = r.secure_url;
      }
      const disp = String(r.display_name || "").trim();
      if (disp && r.secure_url) {
        byTitle[disp] = r.secure_url;
      }
      return {
        public_id: pid,
        display_name: disp || tail,
        asset_folder: r.asset_folder || "",
        tags,
        context: ctxCustom,
        secure_url: r.secure_url,
        created_at: r.created_at
      };
    });

    return res.status(200).json({
      ok: true,
      cloudName,
      count: items.length,
      byBookId,
      byTitle,
      items
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err.message || "Failed to sync Cloudinary resources"
    });
  }
};
