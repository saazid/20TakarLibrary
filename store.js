(function (global) {
  const SECTIONS = {
    islamic: {
      name: "ইসলামিক লাইব্রেরি",
      icon: "🕌",
      page: "islamic-library.html",
      desc: "কুরআন, হাদিস, সীরাত ও ইসলামিক জীবনদর্শনের নির্বাচিত বই।"
    },
    bangla: {
      name: "বাংলা সাহিত্য",
      icon: "📚",
      page: "bangla-sahitya.html",
      desc: "কালজয়ী উপন্যাস, ছোটগল্প ও আধুনিক বাংলা সাহিত্যের সম্ভার।"
    },
    thriller: {
      name: "থ্রিলার ও রহস্য",
      icon: "🕵️",
      page: "thriller-mystery.html",
      desc: "রুদ্ধশ্বাস গোয়েন্দা কাহিনী, রহস্য ও রোমাঞ্চকর অনুবাদ।"
    },
    kids: {
      name: "শিশু-কিশোর ও কমিকস",
      icon: "🎨",
      page: "kids-comics.html",
      desc: "সোনামণিদের জন্য মজার গল্প, ছড়া, কমিকস ও শিক্ষামূলক বই।"
    },
    history_travel: {
      name: "ইতিহাস ও ভ্রমণ",
      icon: "🧭",
      page: "history-travel.html",
      desc: "বাংলার ও বিশ্বের ইতিহাস, ঐতিহ্য এবং রোমাঞ্চকর ভ্রমণকাহিনী।"
    },
    self_dev: {
      name: "আত্মউন্নয়নমূলক বই",
      icon: "🚀",
      page: "self-development.html",
      desc: "অনুপ্রেরণা, মানসিক দক্ষতা, ক্যারিয়ার ও আত্মউন্নয়নমূলক বই।"
    }
  };

  function makeCoverSvg(title, author, bg1, bg2) {
    const t = String(title || "").slice(0, 28);
    const a = String(author || "২০ টাকার লাইব্রেরি").slice(0, 26);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="480" viewBox="0 0 360 480">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${bg1}"/>
          <stop offset="100%" stop-color="${bg2}"/>
        </linearGradient>
      </defs>
      <rect width="360" height="480" fill="url(#g)" rx="12"/>
      <rect x="18" y="18" width="324" height="444" fill="none" stroke="#ffd21e" stroke-opacity="0.6" stroke-width="2" rx="8"/>
      <rect x="0" y="0" width="16" height="480" fill="#000" fill-opacity="0.22"/>
      <text x="185" y="95" text-anchor="middle" fill="#ffd21e" font-family="sans-serif" font-size="16" font-weight="700">২০ টাকার লাইব্রেরি</text>
      <foreignObject x="36" y="135" width="290" height="190">
        <div xmlns="http://www.w3.org/1999/xhtml" style="color:#ffffff;font-family:'Hind Siliguri',sans-serif;font-size:28px;font-weight:700;text-align:center;line-height:1.35;display:flex;align-items:center;justify-content:center;height:100%;">
          ${t.replace(/&/g, "&amp;").replace(/</g, "&lt;")}
        </div>
      </foreignObject>
      <line x1="110" y1="355" x2="250" y2="355" stroke="#ffd21e" stroke-width="2" stroke-opacity="0.7"/>
      <text x="185" y="395" text-anchor="middle" fill="#ffffff" fill-opacity="0.92" font-family="sans-serif" font-size="17">${a.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</text>
    </svg>`;
    return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
  }

  const SEED_BOOKS = [
    {
      id: "seed-1",
      section: "islamic",
      name: "আর রাহীকুল মাখতূম",
      author: "আল্লামা সফিউর রহমান মুবারকপুরী",
      cover: makeCoverSvg("আর রাহীকুল মাখতূম", "সফিউর রহমান মুবারকপুরী", "#1b5e20", "#0d3311"),
      pdf_link: "",
      can_sell: true,
      featured: true
    },
    {
      id: "seed-2",
      section: "islamic",
      name: "বেলা ফুরাবার আগে",
      author: "আরিফ আজাদ",
      cover: makeCoverSvg("বেলা ফুরাবার আগে", "আরিফ আজাদ", "#2e7d32", "#17421a"),
      pdf_link: "",
      can_sell: true,
      featured: false
    },
    {
      id: "seed-3",
      section: "bangla",
      name: "হিমু সমগ্র (নির্বাচিত)",
      author: "হুমায়ূন আহমেদ",
      cover: makeCoverSvg("হিমু সমগ্র (নির্বাচিত)", "হুমায়ূন আহমেদ", "#5b1fb5", "#17175c"),
      pdf_link: "",
      can_sell: true,
      featured: true
    },
    {
      id: "seed-4",
      section: "bangla",
      name: "পথের পাঁচালী",
      author: "বিভূতিভূষণ বন্দ্যোপাধ্যায়",
      cover: makeCoverSvg("পথের পাঁচালী", "বিভূতিভূষণ বন্দ্যোপাধ্যায়", "#6a1b9a", "#311b92"),
      pdf_link: "",
      can_sell: true,
      featured: false
    },
    {
      id: "seed-5",
      section: "thriller",
      name: "ফেলুদা সমগ্র: সোনার কেল্লা",
      author: "সত্যজিৎ রায়",
      cover: makeCoverSvg("সোনার কেল্লা", "সত্যজিৎ রায়", "#880e4f", "#311b92"),
      pdf_link: "",
      can_sell: true,
      featured: true
    },
    {
      id: "seed-6",
      section: "thriller",
      name: "শার্লক হোমস রহস্য সমগ্র",
      author: "স্যার আর্থার কোনান ডয়েল",
      cover: makeCoverSvg("শার্লক হোমস রহস্য", "আর্থার কোনান ডয়েল", "#263238", "#102027"),
      pdf_link: "",
      can_sell: true,
      featured: false
    },
    {
      id: "seed-7",
      section: "kids",
      name: "টুনটুনির বই",
      author: "উপেন্দ্রকিশোর রায়চৌধুরী",
      cover: makeCoverSvg("টুনটুনির বই", "উপেন্দ্রকিশোর রায়চৌধুরী", "#e65100", "#bf360c"),
      pdf_link: "",
      can_sell: true,
      featured: true
    },
    {
      id: "seed-8",
      section: "kids",
      name: "নন্টে ফন্টে কমিকস কালেকশন",
      author: "নারায়ণ দেবনাথ",
      cover: makeCoverSvg("নন্টে ফন্টে কমিকস", "নারায়ণ দেবনাথ", "#0277bd", "#01579b"),
      pdf_link: "",
      can_sell: true,
      featured: false
    },
    {
      id: "seed-9",
      section: "self_dev",
      name: "দ্য পাওয়ার অব পজিটিভ থিংকিং",
      author: "নরম্যান ভিনসেন্ট পিল",
      cover: makeCoverSvg("পজিটিভ থিংকিং", "নরম্যান ভিনসেন্ট পিল", "#4a148c", "#17175c"),
      pdf_link: "",
      can_sell: true,
      featured: true
    },
    {
      id: "seed-10",
      section: "history_travel",
      name: "বাংলার ইতিহাস ও ঐতিহ্য",
      author: "সংকলিত",
      cover: makeCoverSvg("বাংলার ইতিহাস ও ঐতিহ্য", "সংকলিত", "#37474f", "#1c313a"),
      pdf_link: "",
      can_sell: true,
      featured: false
    }
  ];

  const cfg = global.CONFIG || { url: "", anonKey: "" };
  const db = cfg.url && global.supabase ? global.supabase.createClient(cfg.url, cfg.anonKey) : null;

  function load(k) {
    try {
      return JSON.parse(localStorage.getItem(k) || "[]");
    } catch {
      return [];
    }
  }

  function save(k, v) {
    localStorage.setItem(k, JSON.stringify(v));
  }

  function loadObj(k) {
    try {
      return JSON.parse(localStorage.getItem(k) || "{}");
    } catch {
      return {};
    }
  }

  function ensureRecovered() {
    if (!localStorage.getItem("books_recovery_v1")) {
      localStorage.removeItem("books_deleted_ids");
      localStorage.removeItem("books_featured_overrides");
      localStorage.setItem("books_recovery_v1", "1");
    }
  }

  let remoteOverridesCache = null;

  async function fetchRemoteOverrides() {
    if (remoteOverridesCache) return remoteOverridesCache;
    const mergedCovers = {};
    const mergedTitles = {};
    const mergedFeatured = {};
    let mergedHighlightOrder = [];
    try {
      const [ovRes, cldRes] = await Promise.all([
        fetch("/api/book-overrides").catch(() => null),
        fetch("/api/cloudinary-sync").catch(() => null)
      ]);
      if (cldRes && cldRes.ok) {
        const cldData = await cldRes.json().catch(() => null);
        if (cldData && cldData.ok) {
          if (cldData.byBookId) Object.assign(mergedCovers, cldData.byBookId);
          if (cldData.byTitle) Object.assign(mergedTitles, cldData.byTitle);
        }
      }
      if (ovRes && ovRes.ok) {
        const ovData = await ovRes.json().catch(() => null);
        if (ovData && ovData.persistent) {
          Object.assign(mergedCovers, ovData.covers || {});
          Object.assign(mergedFeatured, ovData.featured || {});
          if (Array.isArray(ovData.highlightOrder)) {
            mergedHighlightOrder = ovData.highlightOrder.map(String);
          }
        }
      }
      if (Object.keys(mergedCovers).length || Object.keys(mergedTitles).length || Object.keys(mergedFeatured).length || mergedHighlightOrder.length) {
        remoteOverridesCache = {
          covers: mergedCovers,
          titles: mergedTitles,
          featured: mergedFeatured,
          highlightOrder: mergedHighlightOrder
        };
        return remoteOverridesCache;
      }
    } catch {}
    return null;
  }

  function getActiveHighlightOrder() {
    if (remoteOverridesCache && Array.isArray(remoteOverridesCache.highlightOrder) && remoteOverridesCache.highlightOrder.length) {
      return remoteOverridesCache.highlightOrder;
    }
    const local = load("books_highlight_order");
    return Array.isArray(local) ? local.map(String) : [];
  }

  function sortBooksByOrder(list, explicitOrder) {
    const order = Array.isArray(explicitOrder) ? explicitOrder.map(String) : getActiveHighlightOrder();
    if (!order.length) return list.slice();
    const pos = new Map();
    order.forEach((id, idx) => pos.set(String(id), idx));
    return list.slice().sort((a, b) => {
      const ia = pos.has(String(a.id)) ? pos.get(String(a.id)) : Number.MAX_SAFE_INTEGER;
      const ib = pos.has(String(b.id)) ? pos.get(String(b.id)) : Number.MAX_SAFE_INTEGER;
      return ia - ib;
    });
  }

  function getMergedLocalBooks() {
    ensureRecovered();
    const base = Array.isArray(global.DRIVE_BOOKS) ? global.DRIVE_BOOKS : SEED_BOOKS;
    const added = load("books_custom_adds");
    const deleted = new Set(load("books_deleted_ids"));
    const overrides = {
      ...loadObj("books_cover_overrides"),
      ...((remoteOverridesCache && remoteOverridesCache.covers) || {})
    };
    const titleOverrides = (remoteOverridesCache && remoteOverridesCache.titles) || {};
    const featOverrides = {
      ...loadObj("books_featured_overrides"),
      ...((remoteOverridesCache && remoteOverridesCache.featured) || {})
    };

    return [...added, ...base]
      .filter(b => !deleted.has(b.id))
      .map(b => ({
        ...b,
        cover: overrides[b.id] || titleOverrides[(b.name || "").trim()] || b.cover,
        featured: featOverrides[b.id] !== undefined ? Boolean(featOverrides[b.id]) : Boolean(b.featured)
      }));
  }

  function check(r) {
    if (r && r.error) throw r.error;
    return r ? r.data : null;
  }

  function normalizeOrderLocal(raw) {
    const o = raw || {};
    const id = String(o.id || (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()))).trim();
    const bookId = String(o.bookId || o.book_id || "").trim();
    const bookTitle = String(o.bookTitle || o.book_title || "").trim();
    const customerName = String(o.customerName || o.name || "").trim();
    const email = String(o.email || o.gmail || "").trim().toLowerCase();
    const phone = String(o.phone || "").trim();
    const trxId = String(o.trxId || o.trx_id || "").trim();
    const paymentMethod = String(o.payment_method || o.paymentMethod || "bkash").trim().toLowerCase() === "nagad" ? "nagad" : "bkash";
    const amount = Number(o.amount || o.price || 20) || 20;
    const userId = o.user_id || o.userId || null;
    const rawType = String(o.userType || o.order_type || (userId ? "registered" : "guest")).toLowerCase();
    const userType = rawType === "registered" || Boolean(userId) ? "registered" : "guest";
    const st = String(o.status || "pending").trim().toLowerCase();
    const status = (st === "done" || st === "delivered") ? "delivered" : (st === "verified" || st === "confirmed") ? "confirmed" : (st === "cancelled" || st === "canceled") ? "cancelled" : "pending";
    const createdAt = o.createdAt || o.created_at || new Date().toISOString();

    return {
      id,
      bookId,
      book_id: bookId,
      bookTitle,
      customerName,
      name: customerName,
      email,
      gmail: email,
      phone,
      trxId,
      trx_id: trxId,
      payment_method: paymentMethod,
      amount,
      price: amount,
      userType,
      order_type: userType,
      user_id: userId,
      status,
      createdAt,
      created_at: createdAt
    };
  }

  function mergeOrdersById(remoteOrders, localOrders) {
    const map = new Map();
    (remoteOrders || []).forEach(r => {
      const n = normalizeOrderLocal(r);
      map.set(n.id, n);
    });
    (localOrders || []).forEach(r => {
      const n = normalizeOrderLocal(r);
      if (!map.has(n.id)) map.set(n.id, n);
    });
    return Array.from(map.values()).sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0));
  }

  const store = {
    isRemote: Boolean(db),
    async books() {
      if (db) {
        return check(await db.from("books").select("*").order("created_at", { ascending: false })) || [];
      }
      await fetchRemoteOverrides();
      return getMergedLocalBooks();
    },
    getHighlightOrder() {
      return getActiveHighlightOrder();
    },
    saveHighlightOrder(ids) {
      const clean = Array.isArray(ids) ? ids.map(String) : [];
      save("books_highlight_order", clean);
      if (remoteOverridesCache) {
        remoteOverridesCache.highlightOrder = clean;
      }
      return clean;
    },
    sortHighlighted(list, explicitOrder) {
      return sortBooksByOrder(list, explicitOrder);
    },
    async syncOverridesToServer(token, covers, featured, highlightOrder) {
      if (!token) return false;
      try {
        const payload = { covers: covers || {}, featured: featured || {} };
        if (Array.isArray(highlightOrder)) {
          payload.highlightOrder = highlightOrder.map(String);
        }
        const res = await fetch("/api/book-overrides", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + token
          },
          body: JSON.stringify(payload)
        });
        if (res.ok) {
          const data = await res.json();
          remoteOverridesCache = null;
          return Boolean(data && data.saved);
        }
      } catch {}
      return false;
    },
    async addBook(book, blob, coverUrl) {
      if (db && blob) {
        const path = book.id + ".jpg";
        check(await db.storage.from("covers").upload(path, blob, { contentType: "image/jpeg" }));
        book.cover = db.storage.from("covers").getPublicUrl(path).data.publicUrl;
        check(await db.from("books").insert(book));
        return book;
      }
      if (db) {
        book.cover = coverUrl;
        check(await db.from("books").insert(book));
        return book;
      }
      const newBook = { ...book, cover: coverUrl };
      save("books_custom_adds", [newBook, ...load("books_custom_adds")]);
      return newBook;
    },
    async updateBookCover(id, blob, coverUrl) {
      if (db && blob) {
        const path = id + ".jpg";
        check(await db.storage.from("covers").upload(path, blob, { contentType: "image/jpeg", upsert: true }));
        const publicUrl = db.storage.from("covers").getPublicUrl(path).data.publicUrl;
        check(await db.from("books").update({ cover: publicUrl }).eq("id", id));
        return publicUrl;
      }
      if (db) {
        check(await db.from("books").update({ cover: coverUrl }).eq("id", id));
        return coverUrl;
      }
      const overrides = loadObj("books_cover_overrides");
      overrides[id] = coverUrl;
      save("books_cover_overrides", overrides);
      return coverUrl;
    },
    async toggleFeatured(id, featured) {
      if (db) {
        check(await db.from("books").update({ featured }).eq("id", id));
        return;
      }
      const featOverrides = loadObj("books_featured_overrides");
      featOverrides[id] = Boolean(featured);
      save("books_featured_overrides", featOverrides);
      save("books_custom_adds", load("books_custom_adds").map(b => (b.id === id ? { ...b, featured: Boolean(featured) } : b)));
    },
    async delBook(id) {
      if (db) {
        check(await db.from("books").delete().eq("id", id));
        await db.storage.from("covers").remove([id + ".jpg"]);
        return;
      }
      save("books_custom_adds", load("books_custom_adds").filter(b => b.id !== id));
      const deleted = load("books_deleted_ids");
      if (!deleted.includes(id)) save("books_deleted_ids", [...deleted, id]);
    },
    async reqs(adminToken, userEmail) {
      if (db) {
        return check(await db.from("requests").select("*").order("created_at", { ascending: false })) || [];
      }
      const localOrders = load("reqs").map(normalizeOrderLocal);
      try {
        let res = null;
        if (adminToken) {
          res = await fetch("/api/orders", {
            headers: { Authorization: "Bearer " + adminToken }
          });
        } else if (userEmail) {
          const qs = new URLSearchParams({ scope: "user", email: userEmail.trim().toLowerCase() });
          res = await fetch("/api/orders?" + qs.toString());
        }
        if (res && res.ok) {
          const data = await res.json().catch(() => null);
          if (data && data.ok && Array.isArray(data.orders)) {
            if (adminToken) {
              // Server is authoritative for admin view, but keep any unsynced local-only orders
              const merged = mergeOrdersById(data.orders, localOrders);
              return merged;
            }
            return mergeOrdersById(data.orders, localOrders);
          }
        }
      } catch {}
      return localOrders;
    },
    async addReq(r) {
      const order = normalizeOrderLocal(r);
      if (db) {
        check(await db.from("requests").insert({ id: order.id, name: order.customerName, gmail: order.email, book_id: order.bookId }));
        return order;
      }
      // Save locally first so same-browser refresh never loses it
      const existing = load("reqs").filter(x => x.id !== order.id);
      save("reqs", [order, ...existing]);

      // Sync to shared server storage (/api/orders) so /admin on ANY device sees it immediately
      try {
        const res = await fetch("/api/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(order)
        });
        if (res.ok) {
          const data = await res.json().catch(() => null);
          if (data && data.order) return normalizeOrderLocal(data.order);
        }
      } catch {}
      return order;
    },
    async updateReqStatus(id, status, adminToken) {
      if (db) {
        check(await db.from("requests").update({ status }).eq("id", id));
        return;
      }
      save("reqs", load("reqs").map(r => (r.id === id ? { ...r, status } : r)));
      if (adminToken) {
        try {
          await fetch("/api/orders", {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              Authorization: "Bearer " + adminToken
            },
            body: JSON.stringify({ id, status })
          });
        } catch {}
      }
    },
    async batchUpdateReqStatuses(updates, adminToken) {
      const keys = Object.keys(updates || {});
      if (!keys.length) return;
      save("reqs", load("reqs").map(r => (updates[r.id] !== undefined ? { ...r, status: updates[r.id] } : r)));
      if (adminToken) {
        try {
          await fetch("/api/orders", {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              Authorization: "Bearer " + adminToken
            },
            body: JSON.stringify({ updates })
          });
        } catch {}
      }
    },
    async delReq(id, adminToken) {
      if (db) {
        check(await db.from("requests").delete().eq("id", id));
        return;
      }
      save("reqs", load("reqs").filter(r => r.id !== id));
      if (adminToken) {
        try {
          await fetch("/api/orders", {
            method: "DELETE",
            headers: {
              "Content-Type": "application/json",
              Authorization: "Bearer " + adminToken
            },
            body: JSON.stringify({ id })
          });
        } catch {}
      }
    },
    async batchDelReqs(ids, adminToken) {
      if (!ids || !ids.length) return;
      const delSet = new Set(ids);
      save("reqs", load("reqs").filter(r => !delSet.has(r.id)));
      if (adminToken) {
        try {
          await fetch("/api/orders", {
            method: "DELETE",
            headers: {
              "Content-Type": "application/json",
              Authorization: "Bearer " + adminToken
            },
            body: JSON.stringify({ ids })
          });
        } catch {}
      }
    },
    async doneReq(id, adminToken) {
      return this.updateReqStatus(id, "delivered", adminToken);
    },
    async findOrder(gmail, trxId) {
      const g = String(gmail || "").trim().toLowerCase();
      const t = String(trxId || "").trim().toLowerCase();
      if (!g || !t) return [];
      const localList = load("reqs").map(normalizeOrderLocal);
      let remoteList = [];
      try {
        const qs = new URLSearchParams({ gmail: g, trxId: t });
        const res = await fetch("/api/orders?" + qs.toString());
        if (res.ok) {
          const data = await res.json().catch(() => null);
          if (data && data.ok && Array.isArray(data.orders)) {
            remoteList = data.orders;
          }
        }
      } catch {}
      const merged = mergeOrdersById(remoteList, localList);
      return merged.filter(r =>
        (r.email || r.gmail || "").trim().toLowerCase() === g &&
        (r.trxId || r.trx_id || "").trim().toLowerCase() === t
      );
    },
    getUsers() {
      return load("library_users");
    },
    delUser(id) {
      save("library_users", load("library_users").filter(u => u.id !== id));
      const cur = this.getCurrentUser();
      if (cur && cur.id === id) {
        localStorage.removeItem("library_current_user");
      }
    },
    isRegisteredOrder(order, usersList) {
      if (!order) return false;
      const t = String(order.userType || order.order_type || "").toLowerCase();
      if (t === "registered" || order.user_id) return true;
      const users = usersList || load("library_users");
      const g = (order.email || order.gmail || "").trim().toLowerCase();
      return Boolean(g && users.some(u => (u.email || "").trim().toLowerCase() === g));
    },
    getUserOrders(user, ordersList) {
      if (!user) return [];
      const orders = ordersList || load("reqs");
      const email = (user.email || "").trim().toLowerCase();
      return orders.filter(o =>
        (o.user_id && o.user_id === user.id) ||
        ((o.email || o.gmail || "").trim().toLowerCase() === email)
      );
    },
    registerUser(u) {
      const name = String(u.name || "").trim();
      const email = String(u.email || "").trim().toLowerCase();
      const phone = String(u.phone || "").trim();
      const password = String(u.password || "");
      if (!name || name.length < 2) throw new Error("অনুগ্রহ করে সঠিক নাম লিখুন।");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("সঠিক ইমেইল / Gmail ঠিকানা দিন।");
      if (!/^[+\d][\d\s-]{6,18}$/.test(phone)) throw new Error("সঠিক ফোন নম্বর দিন।");
      if (password.length < 4) throw new Error("পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে।");

      const users = load("library_users");
      if (users.some(x => (x.email || "").toLowerCase() === email)) {
        throw new Error("এই ইমেইল দিয়ে আগেই অ্যাকাউন্ট তৈরি করা হয়েছে।");
      }
      const user = { id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()), name, email, phone, password, created_at: new Date().toISOString() };
      save("library_users", [user, ...users]);
      localStorage.setItem("library_current_user", JSON.stringify(user));
      return user;
    },
    loginUser(email, password) {
      const users = load("library_users");
      const user = users.find(x => x.email.toLowerCase() === email.toLowerCase() && x.password === password);
      if (!user) throw new Error("ইমেইল বা পাসওয়ার্ড সঠিক নয়।");
      localStorage.setItem("library_current_user", JSON.stringify(user));
      return user;
    },
    getCurrentUser() {
      try {
        return JSON.parse(localStorage.getItem("library_current_user") || "null");
      } catch {
        return null;
      }
    },
    logoutUser() {
      localStorage.removeItem("library_current_user");
    }
  };

  function shrinkImage(file) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const objUrl = URL.createObjectURL(file);
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const scale = Math.min(1, 500 / img.width);
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        const url = canvas.toDataURL("image/jpeg", 0.82);
        canvas.toBlob(blob => {
          URL.revokeObjectURL(objUrl);
          resolve({ blob, url });
        }, "image/jpeg", 0.82);
      };
      img.onerror = err => {
        URL.revokeObjectURL(objUrl);
        reject(err);
      };
      img.src = objUrl;
    });
  }

  function esc(s) {
    return String(s || "").replace(/[&<>"'`\/]/g, c => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
      "`": "&#96;",
      "/": "&#47;"
    }[c]));
  }

  global.LibraryApp = {
    SECTIONS,
    store,
    shrinkImage,
    esc,
    makeCoverSvg
  };
})(window);
