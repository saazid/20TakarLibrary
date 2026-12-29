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

  // Remove legacy localStorage user/password/order/book caches (including plaintext passwords)
  function purgeLegacyCaches() {
    try {
      [
        "library_users",
        "library_current_user",
        "reqs",
        "books_custom_adds",
        "books_deleted_ids",
        "books_cover_overrides",
        "books_featured_overrides",
        "books_highlight_order",
        "books_recovery_v1"
      ].forEach(k => localStorage.removeItem(k));
    } catch {}
  }

  purgeLegacyCaches();

  let currentBuyer = null;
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

  const store = {
    async fetchSession() {
      try {
        const res = await fetch("/api/buyer-auth?t=" + Date.now(), {
          credentials: "same-origin",
          cache: "no-store"
        });
        if (!res.ok) {
          currentBuyer = null;
          return null;
        }
        const data = await res.json().catch(() => null);
        currentBuyer = data && data.authenticated && data.buyer ? data.buyer : null;
        return currentBuyer;
      } catch {
        currentBuyer = null;
        return null;
      }
    },
    getCurrentUser() {
      return currentBuyer;
    },
    async registerUser(u) {
      const res = await fetch("/api/buyer-auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          action: "register",
          name: String(u.name || "").trim(),
          email: String(u.email || "").trim().toLowerCase(),
          phone: String(u.phone || "").trim(),
          password: String(u.password || "")
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok || !data.buyer) {
        throw new Error(data.error || "অ্যাকাউন্ট তৈরি করা যায়নি।");
      }
      currentBuyer = data.buyer;
      return currentBuyer;
    },
    async loginUser(email, password) {
      const res = await fetch("/api/buyer-auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          action: "login",
          email: String(email || "").trim().toLowerCase(),
          password: String(password || "")
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok || !data.buyer) {
        throw new Error(data.error || "ইমেইল বা পাসওয়ার্ড সঠিক নয়।");
      }
      currentBuyer = data.buyer;
      return currentBuyer;
    },
    async logoutUser() {
      currentBuyer = null;
      try {
        await fetch("/api/buyer-auth", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ action: "logout" })
        });
      } catch {}
    },
    async books(adminToken) {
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
      if (!adminToken) throw new Error("অ্যাডমিন লগইন প্রয়োজন।");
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
    async reqs(adminToken) {
      const headers = adminToken ? { Authorization: "Bearer " + adminToken } : {};
      const res = await fetch("/api/orders?t=" + Date.now(), {
        headers,
        credentials: "same-origin",
        cache: "no-store"
      });
      if (res.status === 401) return [];
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || !data.ok || !Array.isArray(data.orders)) {
        throw new Error((data && data.error) || "অর্ডার তালিকা লোড করা যায়নি।");
      }
      return data.orders;
    },
    async addReq(orderPayload) {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(orderPayload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok || !data.order) {
        throw new Error(data.error || "অর্ডার পাঠানো যায়নি।");
      }
      return data.order;
    },
    async updateOrderStatus(id, status, cancelReason, adminToken) {
      if (!adminToken) throw new Error("Unauthorized");
      const res = await fetch("/api/orders", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + adminToken
        },
        body: JSON.stringify({ id, status, cancelReason: cancelReason || "" })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "স্ট্যাটাস পরিবর্তন করা যায়নি।");
      }
      return data.order;
    },
    async delReq(id, adminToken) {
      if (!adminToken) throw new Error("Unauthorized");
      const res = await fetch("/api/orders", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + adminToken
        },
        body: JSON.stringify({ id })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "অর্ডার মুছে ফেলা যায়নি।");
      }
      return data;
    },
    async fetchBuyers(adminToken) {
      if (!adminToken) return [];
      const res = await fetch("/api/buyers?t=" + Date.now(), {
        headers: { Authorization: "Bearer " + adminToken },
        cache: "no-store"
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok || !Array.isArray(data.buyers)) return [];
      return data.buyers;
    }
  };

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
    esc,
    makeCoverSvg
  };
})(window);
