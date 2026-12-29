module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.setHeader("Pragma", "no-cache");

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const cloudName = (process.env.CLOUDINARY_CLOUD_NAME || "").trim();
  const apiKey = (process.env.CLOUDINARY_API_KEY || "").trim();
  const apiSecret = (process.env.CLOUDINARY_API_SECRET || "").trim();

  if (!cloudName || !apiKey || !apiSecret) {
    return res.status(500).json({ ok: false, error: "Cloudinary credentials are not configured." });
  }

  const auth = Buffer.from(`${apiKey}:${apiSecret}`).toString("base64");

  async function fetchByAssetFolder(folder) {
    const qs = new URLSearchParams({
      asset_folder: folder,
      max_results: "500",
      context: "true",
      tags: "true"
    });
    const url = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/resources/by_asset_folder?${qs.toString()}`;
    const r = await fetch(url, { headers: { Authorization: `Basic ${auth}` }, cache: "no-store" });
    if (!r.ok) return [];
    const data = await r.json().catch(() => ({}));
    return Array.isArray(data.resources) ? data.resources : [];
  }

  async function fetchByPrefix(prefix) {
    const qs = new URLSearchParams({
      type: "upload",
      prefix,
      max_results: "500",
      context: "true",
      tags: "true"
    });
    const url = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/resources/image?${qs.toString()}`;
    const r = await fetch(url, { headers: { Authorization: `Basic ${auth}` }, cache: "no-store" });
    if (!r.ok) return [];
    const data = await r.json().catch(() => ({}));
    return Array.isArray(data.resources) ? data.resources : [];
  }

  try {
    // Dynamic folders: query by_asset_folder("20takar-library") AND prefix("20takar-library/")
    const [folderRes, prefixRes] = await Promise.all([
      fetchByAssetFolder("20takar-library"),
      fetchByPrefix("20takar-library/")
    ]);

    const seen = new Set();
    const resources = [];
    for (const r of [...folderRes, ...prefixRes]) {
      const pid = String(r.public_id || "");
      const af = String(r.asset_folder || "");
      const isAllowed = af === "20takar-library" || pid.startsWith("20takar-library/");
      if (!isAllowed || seen.has(pid)) continue;
      if (r.resource_type && r.resource_type !== "image") continue;
      seen.add(pid);
      resources.push(r);
    }

    const byBookId = {};
    const byTitle = {};
    const items = resources.map(r => {
      const pid = String(r.public_id || "");
      const tags = Array.isArray(r.tags) ? r.tags : [];
      const ctxCustom = (r.context && r.context.custom) || {};
      const bookId = ctxCustom.book_id || tags.find(t => /^(drv-|pop-|bk-|[0-9a-f-]{8,})/.test(t)) || "";
      if (bookId && r.secure_url) byBookId[bookId] = r.secure_url;
      const tail = pid.split("/").pop() || "";
      if (/^(drv-|pop-|bk-)\d+$/.test(tail) && r.secure_url) byBookId[tail] = r.secure_url;
      const disp = String(r.display_name || "").trim();
      if (disp && r.secure_url) byTitle[disp] = r.secure_url;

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
