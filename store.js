(function (global) {
  const SECTIONS = {
    science: {
      name: "বিজ্ঞান",
      slug: "science",
      icon: "🔬",
      page: "science.html",
      desc: "পদার্থ, রসায়ন, জীববিজ্ঞান ও মৌলিক বিজ্ঞান বিষয়ক আমার নির্বাচিত বই।"
    },
    technology: {
      name: "প্রযুক্তি",
      slug: "technology",
      icon: "💻",
      page: "technology.html",
      desc: "প্রোগ্রামিং, কৃত্রিম বুদ্ধিমত্তা, আধুনিক প্রযুক্তি ও ডিজিটাল দক্ষতা বিষয়ক বই।"
    },
    "geo-environment": {
      name: "ভূ-পরিবেশ",
      slug: "geo-environment",
      icon: "🌍",
      page: "geo-environment.html",
      desc: "ভূগোল, জলবায়ু পরিবর্তন, প্রকৃতি ও পরিবেশ সংরক্ষণ বিষয়ক বই।"
    },
    research: {
      name: "গবেষণা",
      slug: "research",
      icon: "📑",
      page: "research.html",
      desc: "গবেষণা পদ্ধতি, বিশ্লেষণ, একাডেমিক লেখালেখি ও তথ্যভিত্তিক প্রকাশনা।"
    },
    career: {
      name: "ক্যারিয়ার",
      slug: "career",
      icon: "💼",
      page: "career.html",
      desc: "পেশাগত উন্নয়ন, স্কিল বিল্ডিং, চাকরি প্রস্তুতি ও ক্যারিয়ার গাইডলাইন।"
    }
  };

  function makeCoverSvg(title, author, bg1, bg2) {
    const t = String(title || "").slice(0, 32);
    const a = String(author || "").slice(0, 28);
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
        <div xmlns="http://www.w3.org/1999/xhtml" style="color:#ffffff;font-family:'Hind Siliguri',sans-serif;font-size:26px;font-weight:700;text-align:center;line-height:1.35;display:flex;align-items:center;justify-content:center;height:100%;">
          ${t.replace(/&/g, "&amp;").replace(/</g, "&lt;")}
        </div>
      </foreignObject>
      <line x1="110" y1="355" x2="250" y2="355" stroke="#ffd21e" stroke-width="2" stroke-opacity="0.7"/>
      <text x="185" y="395" text-anchor="middle" fill="#ffffff" fill-opacity="0.92" font-family="sans-serif" font-size="17">${a.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</text>
    </svg>`;
    return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
  }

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

  // One-time cleanup of legacy local book/category caches so old books can never reappear.
  // Preserves reader accounts ("library_users", "library_current_user") and orders ("reqs").
  function purgeLegacyBookCaches() {
    try {
      if (!localStorage.getItem("books_v2_purged")) {
        [
          "books_custom_adds",
          "books_deleted_ids",
          "books_cover_overrides",
          "books_featured_overrides",
          "books_highlight_order",
          "books_recovery_v1"
        ].forEach(k => localStorage.removeItem(k));
        localStorage.setItem("books_v2_purged", "1");
      }
    } catch {}
  }

  let lastHighlightOrder = [];

  function sortBooksByOrder(list, explicitOrder) {
    const order = Array.isArray(explicitOrder) ? explicitOrder.map(String) : lastHighlightOrder;
    if (!order.length) return list.slice();
    const pos = new Map();
    order.forEach((id, idx) => pos.set(String(id), idx));
    return list.slice().sort((a, b) => {
      const ia = pos.has(String(a.id)) ? pos.get(String(a.id)) : Number.MAX_SAFE_INTEGER;
      const ib = pos.has(String(b.id)) ? pos.get(String(b.id)) : Number.MAX_SAFE_INTEGER;
      return ia - ib;
    });
  }

  function check(r) {
    if (r && r.error) throw r.error;
    return r ? r.data : null;
  }

  function normalizeOrderLocal(raw) {
    const o = raw || {};
    const id = String(o.id || (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()))).trim();
    const bookId = String(o.bookId || o.book_id || "").trim();
    const bookTitle = String(o.bookTitle || "").trim();
    const customerName = String(o.customerName || o.name || "").trim();
    const email = String(o.email || o.gmail || "").trim().toLowerCase();
    const phone = String(o.phone || "").trim();
    const trxId = String(o.trxId || o.trx_id || "").trim();
    const paymentMethod = String(o.payment_method || o.paymentMethod || "bkash").trim().toLowerCase() === "nagad" ? "nagad" : "bkash";
    const rawAmt = o.amount !== undefined && o.amount !== null && o.amount !== "" ? o.amount : o.price;
    const parsedAmt = Number(rawAmt);
    const amount = rawAmt !== undefined && rawAmt !== null && rawAmt !== "" && Number.isFinite(parsedAmt) && parsedAmt >= 0
      ? Math.round(parsedAmt * 100) / 100
      : 20;
    const rawType = String(o.userType || o.order_type || (o.user_id ? "registered" : "guest")).trim().toLowerCase();
    const userType = rawType === "registered" ? "registered" : "guest";
    const st = String(o.status || "pending").trim().toLowerCase();
    const status = (st === "done" || st === "delivered") ? "delivered" : (st === "verified" || st === "confirmed") ? "confirmed" : st === "cancelled" ? "cancelled" : "pending";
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
      user_id: o.user_id || null,
      status,
      createdAt,
      created_at: createdAt
    };
  }

  function mergeOrdersById(primary, secondary) {
    const map = new Map();
    for (const o of (secondary || [])) {
      const n = normalizeOrderLocal(o);
      if (n.id) map.set(n.id, n);
    }
    for (const o of (primary || [])) {
      const n = normalizeOrderLocal(o);
      if (n.id) map.set(n.id, n);
    }
    return Array.from(map.values()).sort((a, b) => Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0));
  }

  purgeLegacyBookCaches();

  const store = {
    async books(adminToken) {
      if (db) {
        return check(await db.from("books").select("*").order("created_at", { ascending: false })) || [];
      }
      const headers = adminToken ? { Authorization: "Bearer " + adminToken } : {};
      const res = await fetch("/api/books?t=" + Date.now(), {
        headers,
        cache: "no-store"
      });
      if (!res.ok) {
        throw new Error("বইয়ের তালিকা লোড করা যায়নি।");
      }
      const data = await res.json();
      if (!data || !data.ok || !Array.isArray(data.books)) {
        throw new Error("বইয়ের তথ্য পাওয়া যায়নি।");
      }
      lastHighlightOrder = Array.isArray(data.highlightOrder) ? data.highlightOrder.map(String) : [];
      return data.books.filter(b => b && SECTIONS[b.section]);
    },
    getHighlightOrder() {
      return lastHighlightOrder.slice();
    },
    sortHighlighted(list, explicitOrder) {
      return sortBooksByOrder(list, explicitOrder);
    },
    async syncBooksToServer(adminToken, payload) {
      if (!adminToken) {
        throw new Error("অ্যাডমিন লগইন প্রয়োজন।");
      }
      const res = await fetch("/api/books", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + adminToken
        },
        body: JSON.stringify({
          action: "sync",
          adds: payload.adds || [],
          edits: payload.edits || {},
          deletes: payload.deletes || [],
          highlightOrder: payload.highlightOrder
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "বই সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।");
      }
      lastHighlightOrder = Array.isArray(data.highlightOrder) ? data.highlightOrder.map(String) : [];
      return data;
    },
    async reqs(adminToken, userEmail) {
      if (db) {
        return check(await db.from("requests").select("*").order("created_at", { ascending: false })) || [];
      }
      const localOrders = load("reqs").map(normalizeOrderLocal);
      try {
        let res = null;
        if (adminToken) {
          res = await fetch("/api/orders?t=" + Date.now(), {
            headers: { Authorization: "Bearer " + adminToken },
            cache: "no-store"
          });
        } else if (userEmail) {
          const qs = new URLSearchParams({ scope: "user", email: userEmail.trim().toLowerCase(), t: String(Date.now()) });
          res = await fetch("/api/orders?" + qs.toString(), { cache: "no-store" });
        }
        if (res && res.ok) {
          const data = await res.json().catch(() => null);
          if (data && data.ok && Array.isArray(data.orders)) {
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
      const existing = load("reqs").filter(x => x.id !== order.id);
      save("reqs", [order, ...existing]);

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
        const qs = new URLSearchParams({ gmail: g, trxId: t, t: String(Date.now()) });
        const res = await fetch("/api/orders?" + qs.toString(), { cache: "no-store" });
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

  function getBookPrice(bookOrVal) {
    const raw = bookOrVal && typeof bookOrVal === "object" ? bookOrVal.price : bookOrVal;
    if (raw === undefined || raw === null || raw === "") return 20;
    const n = Number(raw);
    if (!Number.isFinite(n) || n < 0) return 20;
    return Math.round(n * 100) / 100;
  }

  function toBnDigits(val) {
    const bn = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
    return String(val ?? "").replace(/\d/g, d => bn[Number(d)]);
  }

  global.LibraryApp = {
    SECTIONS,
    store,
    shrinkImage,
    esc,
    makeCoverSvg,
    getBookPrice,
    toBnDigits
  };
})(window);
