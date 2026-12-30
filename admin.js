(function () {
  const { SECTIONS, store, esc, makeCoverSvg, getBookPrice, toBnDigits } = window.LibraryApp;
  const adminApp = document.getElementById("admin-app");
  const dlg = document.getElementById("admin-dlg");

  const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
  const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

  // Strictly volatile in-memory session (auto-logs out on every refresh/reload)
  let isAdminAuthenticated = false;
  let adminSessionToken = null;

  // Clear any legacy persistent auth keys
  try {
    sessionStorage.removeItem("20tl_admin_auth");
    localStorage.removeItem("20tl_admin_auth");
  } catch {}

  function validateImageFile(file) {
    const isImg = file && (ALLOWED_IMAGE_TYPES.includes(file.type) || String(file.type || "").startsWith("image/"));
    if (!isImg || file.size > MAX_IMAGE_BYTES) {
      throw new Error("শুধুমাত্র ১০MB-এর নিচের ছবি (JPG, PNG, WEBP, GIF) আপলোড করা যাবে।");
    }
  }

  // Signed, admin-only Cloudinary upload to folder "20takar-library"
  async function uploadToCloudinary(file, bookId) {
    validateImageFile(file);
    if (!adminSessionToken) {
      throw new Error("ছবি আপলোডের জন্য পুনরায় অ্যাডমিন লগইন করুন।");
    }

    const signRes = await fetch("/api/cloudinary-sign", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + adminSessionToken
      },
      body: JSON.stringify({ bookId: bookId || "" })
    });
    const signData = await signRes.json().catch(() => ({}));
    if (!signRes.ok || !signData.ok || !signData.signature) {
      throw new Error(signData.error || "নিরাপদ আপলোড সিগনেচার পাওয়া যায়নি।");
    }

    const fd = new FormData();
    fd.append("file", file);
    fd.append("api_key", signData.apiKey);
    fd.append("timestamp", String(signData.timestamp));
    fd.append("signature", signData.signature);
    fd.append("folder", signData.folder);
    if (signData.tags) fd.append("tags", signData.tags);
    if (signData.context) fd.append("context", signData.context);

    const uploadUrl = `https://api.cloudinary.com/v1_1/${encodeURIComponent(signData.cloudName)}/image/upload`;
    const res = await fetch(uploadUrl, { method: "POST", body: fd });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.secure_url) {
      throw new Error((data.error && data.error.message) || "ছবি আপলোড করা যায়নি।");
    }
    return data.secure_url;
  }

  const ALLOWED_PREVIEW_TYPES = ["image/png", "image/jpeg", "image/webp", "application/pdf"];
  const MAX_PREVIEW_BYTES = 15 * 1024 * 1024;

  function validatePreviewFile(file) {
    if (!file) throw new Error("অনুগ্রহ করে একটি ফাইল নির্বাচন করুন।");
    const name = String(file.name || "").toLowerCase();
    const extOk = /\.(png|jpe?g|webp|pdf)$/i.test(name);
    const typeOk = ALLOWED_PREVIEW_TYPES.includes(file.type);
    if ((!typeOk && !extOk) || file.size > MAX_PREVIEW_BYTES) {
      throw new Error("শুধুমাত্র ১৫MB-এর নিচের PNG, JPG, WEBP বা PDF ফাইল আপলোড করা যাবে।");
    }
    return file.type === "application/pdf" || /\.pdf$/i.test(name);
  }

  function inferPreviewType(url) {
    const s = String(url || "").trim();
    if (!s) return "";
    return (/\.pdf(\?|#|$)/i.test(s) || /\/raw\/upload\//i.test(s)) ? "pdf" : "image";
  }

  async function uploadPreviewToCloudinary(file, bookId) {
    const isPdf = validatePreviewFile(file);
    if (!adminSessionToken) {
      throw new Error("সূচিপত্র আপলোডের জন্য পুনরায় অ্যাডমিন লগইন করুন।");
    }

    const signRes = await fetch("/api/cloudinary-sign", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + adminSessionToken
      },
      body: JSON.stringify({ bookId: bookId || "", kind: "preview" })
    });
    const signData = await signRes.json().catch(() => ({}));
    if (!signRes.ok || !signData.ok || !signData.signature) {
      throw new Error(signData.error || "নিরাপদ আপলোড সিগনেচার পাওয়া যায়নি।");
    }

    const fd = new FormData();
    fd.append("file", file);
    fd.append("api_key", signData.apiKey);
    fd.append("timestamp", String(signData.timestamp));
    fd.append("signature", signData.signature);
    fd.append("folder", signData.folder);
    if (signData.tags) fd.append("tags", signData.tags);
    if (signData.context) fd.append("context", signData.context);

    const resourceType = isPdf ? "auto" : "image";
    const uploadUrl = `https://api.cloudinary.com/v1_1/${encodeURIComponent(signData.cloudName)}/${resourceType}/upload`;
    const res = await fetch(uploadUrl, { method: "POST", body: fd });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.secure_url) {
      throw new Error((data.error && data.error.message) || "সূচিপত্র ফাইল আপলোড করা যায়নি।");
    }
    return {
      secureUrl: data.secure_url,
      previewType: isPdf ? "pdf" : "image"
    };
  }

  // Draft / staging state (committed only when Admin clicks "সেভ করুন")
  let baseBooks = [];
  let baseReqs = [];
  let draftAdds = [];
  let draftEdits = {};
  let draftDeletes = new Set();
  let draftCovers = {};
  let draftFeatured = {};
  let draftPrices = {};
  let draftHighlightOrder = null;
  let draftOrderStatuses = {};
  let draftOrderDeletes = new Set();
  let draftUserDeletes = new Set();
  let lastSavedMsg = "";
  let loginNoticeMsg = "";
  let activeTab = "orders"; // "orders" | "users" | "books" | "security"

  // Persistent filter states across re-renders
  let orderSearch = "";
  let orderStatusFilter = "all";
  let orderTypeFilter = "all";
  let userSearch = "";
  let bookSearch = "";
  let bookCatFilter = "all";

  function normalizeStatus(st) {
    const s = (st || "pending").toLowerCase();
    if (s === "done" || s === "delivered") return "delivered";
    if (s === "verified" || s === "confirmed") return "confirmed";
    if (s === "cancelled") return "cancelled";
    return "pending";
  }

  function statusLabelBn(st) {
    const s = normalizeStatus(st);
    if (s === "delivered") return "✅ পাঠানো হয়েছে (Delivered)";
    if (s === "confirmed") return "✓ নিশ্চিত (Confirmed)";
    if (s === "cancelled") return "✕ বাতিল (Cancelled)";
    return "⏳ অপেক্ষমাণ (Pending)";
  }

  function statusBadgeClass(st) {
    const s = normalizeStatus(st);
    if (s === "delivered") return "badge-done";
    if (s === "confirmed") return "badge-verified";
    if (s === "cancelled") return "badge-cancelled";
    return "badge-pending";
  }

  function hasPendingChanges() {
    return (
      draftAdds.length > 0 ||
      Object.keys(draftEdits).length > 0 ||
      draftDeletes.size > 0 ||
      Object.keys(draftCovers).length > 0 ||
      Object.keys(draftFeatured).length > 0 ||
      Object.keys(draftPrices).length > 0 ||
      draftHighlightOrder !== null ||
      Object.keys(draftOrderStatuses).length > 0 ||
      draftOrderDeletes.size > 0 ||
      draftUserDeletes.size > 0
    );
  }

  function pendingCount() {
    return (
      draftAdds.length +
      Object.keys(draftEdits).length +
      draftDeletes.size +
      Object.keys(draftCovers).length +
      Object.keys(draftFeatured).length +
      Object.keys(draftPrices).length +
      (draftHighlightOrder !== null ? 1 : 0) +
      Object.keys(draftOrderStatuses).length +
      draftOrderDeletes.size +
      draftUserDeletes.size
    );
  }

  function resetDraftState() {
    draftAdds = [];
    draftEdits = {};
    draftDeletes = new Set();
    draftCovers = {};
    draftFeatured = {};
    draftPrices = {};
    draftHighlightOrder = null;
    draftOrderStatuses = {};
    draftOrderDeletes = new Set();
    draftUserDeletes = new Set();
  }

  function isLoggedIn() {
    return isAdminAuthenticated === true && Boolean(adminSessionToken);
  }

  function setLoggedIn(val, token) {
    isAdminAuthenticated = Boolean(val);
    adminSessionToken = val ? (token || "mem") : null;
  }

  function renderLogin() {
    adminApp.innerHTML = `
      <div class="admin-login-wrap">
        <form class="admin-login-card" id="admin-login-form">
          <div style="text-align:center;margin-bottom:20px;">
            <img src="assets/logo.jpg" alt="লোগো" style="width:60px;height:60px;border-radius:14px;margin:0 auto 10px;border:2px solid var(--y);">
            <h1 style="margin:0;font-size:1.5rem;color:var(--n);">অ্যাডমিন লগইন</h1>
            <p style="margin:4px 0 0;color:var(--muted);font-size:0.92rem;">২০ টাকার লাইব্রেরি — কন্ট্রোল প্যানেল</p>
          </div>
          <label>অ্যাডমিন ইমেইল
            <input id="admin-email" type="email" required placeholder="ইমেইল লিখুন" autocomplete="off">
          </label>
          <label>পাসওয়ার্ড
            <input id="admin-pass" type="password" required placeholder="পাসওয়ার্ড লিখুন" autocomplete="off">
          </label>
          <button type="submit" id="admin-login-submit" class="btn btn-full">লগইন করুন</button>
          <p id="login-err" class="form-msg ${loginNoticeMsg ? 'ok' : 'err'}">${esc(loginNoticeMsg)}</p>
          <div style="text-align:center;margin-top:16px;">
            <a href="index.html" style="color:var(--p);text-decoration:none;font-weight:600;font-size:0.92rem;">← পাবলিক ওয়েবসাইটে ফিরে যান</a>
          </div>
        </form>
      </div>
    `;

    document.getElementById("admin-login-form").addEventListener("submit", async e => {
      e.preventDefault();
      const email = document.getElementById("admin-email").value.trim().toLowerCase();
      const pass = document.getElementById("admin-pass").value;
      const errEl = document.getElementById("login-err");
      const btn = document.getElementById("admin-login-submit");

      errEl.textContent = "";
      btn.disabled = true;
      btn.textContent = "যাচাই হচ্ছে...";

      try {
        const res = await fetch("/api/admin-login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password: pass })
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.authenticated && data.token) {
          loginNoticeMsg = "";
          setLoggedIn(true, data.token);
          await loadAndRender();
        } else {
          errEl.className = "form-msg err";
          errEl.textContent = data.error || "ইমেইল বা পাসওয়ার্ড সঠিক নয়।";
        }
      } catch {
        errEl.className = "form-msg err";
        errEl.textContent = "সার্ভারের সাথে সংযোগ করা যায়নি। আবার চেষ্টা করুন।";
      } finally {
        btn.disabled = false;
        btn.textContent = "লগইন করুন";
      }
    });
  }

  function getWorkingBooks() {
    return [...draftAdds, ...baseBooks].map(b => {
      const edit = draftEdits[b.id] || {};
      return {
        ...b,
        ...edit,
        cover: draftCovers[b.id] ? draftCovers[b.id].url : (edit.cover !== undefined ? edit.cover : b.cover),
        price: draftPrices[b.id] !== undefined ? draftPrices[b.id] : (edit.price !== undefined ? edit.price : getBookPrice(b)),
        featured: draftFeatured[b.id] !== undefined ? draftFeatured[b.id] : (edit.featured !== undefined ? Boolean(edit.featured) : Boolean(b.featured)),
        _pendingDelete: draftDeletes.has(b.id)
      };
    });
  }

  function getWorkingReqs() {
    return baseReqs.map(r => ({
      ...r,
      status: draftOrderStatuses[r.id] !== undefined ? draftOrderStatuses[r.id] : r.status,
      _pendingDelete: draftOrderDeletes.has(r.id)
    }));
  }

  async function commitChanges() {
    const hasBookChanges =
      draftAdds.length > 0 ||
      Object.keys(draftEdits).length > 0 ||
      draftDeletes.size > 0 ||
      Object.keys(draftCovers).length > 0 ||
      Object.keys(draftFeatured).length > 0 ||
      draftHighlightOrder !== null;

    if (hasBookChanges) {
      const addsPayload = draftAdds.map(a => ({
        id: a.id,
        section: a.section,
        name: a.name,
        author: a.author,
        price: draftPrices[a.id] !== undefined ? draftPrices[a.id] : getBookPrice(a),
        cover: draftCovers[a.id] ? draftCovers[a.id].url : (a.cover || a.coverUrl || ""),
        previewUrl: a.previewUrl || "",
        previewType: a.previewType || "",
        pdf_link: a.pdf_link || "",
        can_sell: true,
        featured: draftFeatured[a.id] !== undefined ? draftFeatured[a.id] : Boolean(a.featured)
      }));

      const editsPayload = {};
      const editedIds = new Set([
        ...Object.keys(draftEdits),
        ...Object.keys(draftCovers),
        ...Object.keys(draftFeatured),
        ...Object.keys(draftPrices)
      ]);
      for (const id of editedIds) {
        if (draftAdds.some(a => a.id === id) || draftDeletes.has(id)) continue;
        const patch = { ...(draftEdits[id] || {}) };
        if (draftCovers[id]) patch.cover = draftCovers[id].url;
        if (draftFeatured[id] !== undefined) patch.featured = Boolean(draftFeatured[id]);
        if (draftPrices[id] !== undefined) patch.price = draftPrices[id];
        editsPayload[id] = patch;
      }

      await store.syncBooksToServer(adminSessionToken, {
        adds: addsPayload,
        edits: editsPayload,
        deletes: Array.from(draftDeletes),
        highlightOrder: draftHighlightOrder !== null ? draftHighlightOrder.slice() : undefined
      });
    }

    if (Object.keys(draftOrderStatuses).length) {
      const validUpdates = {};
      for (const [id, st] of Object.entries(draftOrderStatuses)) {
        if (!draftOrderDeletes.has(id)) validUpdates[id] = st;
      }
      await store.batchUpdateReqStatuses(validUpdates, adminSessionToken);
    }
    if (draftOrderDeletes.size) {
      await store.batchDelReqs(Array.from(draftOrderDeletes), adminSessionToken);
    }
    for (const id of draftUserDeletes) {
      store.delUser(id);
    }
    resetDraftState();
    lastSavedMsg = "✓ সফলভাবে সেভ হয়েছে! লাইভ ওয়েবসাইটে সব পরিবর্তন যুক্ত হয়েছে।";
    await loadAndRender();
  }

  async function loadAndRender() {
    let bookLoadErr = "";
    const [bRes, rRes] = await Promise.allSettled([
      store.books(adminSessionToken),
      store.reqs(adminSessionToken)
    ]);
    if (bRes.status === "fulfilled") {
      baseBooks = bRes.value;
    } else {
      baseBooks = [];
      bookLoadErr = "সার্ভার থেকে বইয়ের তালিকা লোড করা যায়নি।";
    }
    baseReqs = rRes.status === "fulfilled" ? rRes.value : [];
    renderDashboard();
    if (bookLoadErr) {
      const bar = document.getElementById("save-bar-top");
      if (bar) {
        const p = document.createElement("div");
        p.className = "form-msg err";
        p.textContent = bookLoadErr;
        bar.appendChild(p);
      }
    }
  }

  function renderDashboard() {
    const books = getWorkingBooks();
    const activeBooksCount = books.filter(b => !b._pendingDelete).length;
    const reqs = getWorkingReqs();
    const users = store.getUsers().filter(u => !draftUserDeletes.has(u.id));
    const findBook = id => books.find(b => b.id === id);
    const bookTitle = id => esc(findBook(id)?.name || "মুছে ফেলা বই");
    const dirty = hasPendingChanges();
    const pCount = pendingCount();
    const pendingOrdersCount = reqs.filter(r => normalizeStatus(r.status) === "pending").length;

    adminApp.innerHTML = `
      <div class="container" style="padding:28px 16px 56px;">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:14px;margin-bottom:20px;">
          <div>
            <h1 style="margin:0;color:var(--n);">অ্যাডমিন কন্ট্রোল প্যানেল</h1>
            <p style="margin:2px 0 0;color:var(--muted);">সব পরিবর্তন খসড়া হিসেবে থাকে—স্থায়ী করতে <strong>"সেভ করুন"</strong> বাটনে ক্লিক করুন।</p>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <a href="index.html" class="btn btn-yellow btn-sm">পাবলিক সাইট দেখুন ↗</a>
            <button type="button" id="admin-logout-btn" class="btn btn-danger btn-sm">লগআউট</button>
          </div>
        </div>

        <div class="card-box" id="save-bar-top" style="margin-bottom:22px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;border:2px solid ${dirty ? 'var(--p)' : 'var(--border)'};background:${dirty ? '#f6f1ff' : '#fff'};">
          <div>
            <strong>${dirty ? `অসংরক্ষিত পরিবর্তন: ${pCount}টি` : "সব পরিবর্তন সংরক্ষিত আছে"}</strong>
            ${lastSavedMsg ? `<div class="form-msg ok" style="margin-top:4px;">${esc(lastSavedMsg)}</div>` : ""}
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            ${dirty ? `<button type="button" id="discard-btn-top" class="btn btn-sm btn-danger">বাতিল করুন</button>` : ""}
            <button type="button" id="save-all-btn-top" class="btn ${dirty ? 'btn-yellow' : ''}" ${dirty ? "" : "disabled style='opacity:0.6;cursor:not-allowed;'"}>💾 সেভ করুন</button>
          </div>
        </div>

        <div class="admin-stats">
          <div class="stat-card"><span>মোট বই</span><strong>${activeBooksCount}</strong></div>
          <div class="stat-card"><span>মোট PDF অর্ডার (${pendingOrdersCount}টি অপেক্ষমাণ)</span><strong>${reqs.length}</strong></div>
          <div class="stat-card"><span>নিবন্ধিত পাঠক</span><strong>${users.length}</strong></div>
        </div>

        <!-- Admin Navigation Tabs -->
        <div class="admin-tabs" role="tablist">
          <button type="button" class="admin-tab ${activeTab === "orders" ? "active" : ""}" data-admin-tab="orders">📋 সকল অর্ডার (${reqs.length})</button>
          <button type="button" class="admin-tab ${activeTab === "users" ? "active" : ""}" data-admin-tab="users">👥 পাঠক প্রোফাইলসমূহ (${users.length})</button>
          <button type="button" class="admin-tab ${activeTab === "books" ? "active" : ""}" data-admin-tab="books">📚 বই পরিচালনা (${activeBooksCount})</button>
          <button type="button" class="admin-tab ${activeTab === "security" ? "active" : ""}" data-admin-tab="security">🔐 সিকিউরিটি ও পাসওয়ার্ড</button>
        </div>

        <!-- Tab 1: All Orders (Registered + Guest) -->
        <section id="tab-panel-orders" style="display:${activeTab === "orders" ? "block" : "none"};">
          <div class="card-box">
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px;">
              <div>
                <h3 style="margin:0;">সকল PDF অর্ডার (রেজিস্টার্ড ও গেস্ট)</h3>
                <small style="color:var(--muted);">bKash / Nagad নম্বর: <strong>01603012448</strong> • প্রতিটি বই ২০ টাকা</small>
              </div>
            </div>

            <div class="admin-filter-bar">
              <input id="order-search-input" type="search" placeholder="🔍 Gmail, নাম, TrxID বা অর্ডার আইডি খুঁজুন..." value="${esc(orderSearch)}">
              <select id="order-status-filter">
                <option value="all" ${orderStatusFilter === "all" ? "selected" : ""}>সব স্ট্যাটাস</option>
                <option value="pending" ${orderStatusFilter === "pending" ? "selected" : ""}>⏳ অপেক্ষমাণ (Pending)</option>
                <option value="confirmed" ${orderStatusFilter === "confirmed" ? "selected" : ""}>✓ নিশ্চিত (Confirmed)</option>
                <option value="delivered" ${orderStatusFilter === "delivered" ? "selected" : ""}>✅ পাঠানো হয়েছে (Delivered)</option>
                <option value="cancelled" ${orderStatusFilter === "cancelled" ? "selected" : ""}>✕ বাতিল (Cancelled)</option>
              </select>
              <select id="order-type-filter">
                <option value="all" ${orderTypeFilter === "all" ? "selected" : ""}>সব ধরন (ইউজার + গেস্ট)</option>
                <option value="registered" ${orderTypeFilter === "registered" ? "selected" : ""}>রেজিস্টার্ড ইউজার</option>
                <option value="guest" ${orderTypeFilter === "guest" ? "selected" : ""}>গেস্ট অর্ডার</option>
              </select>
            </div>

            <div id="admin-orders-list" class="admin-orders-grid"></div>
          </div>
        </section>

        <!-- Tab 2: Registered User Profiles -->
        <section id="tab-panel-users" style="display:${activeTab === "users" ? "block" : "none"};">
          <div class="card-box">
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;margin-bottom:14px;">
              <div>
                <h3 style="margin:0;">নিবন্ধিত পাঠক প্রোফাইলসমূহ (${users.length})</h3>
                <small style="color:var(--muted);">যেকোনো পাঠকের নামের ওপর ক্লিক করে তাঁর সব অর্ডার দেখুন।</small>
              </div>
              <input id="user-search-input" type="search" placeholder="🔍 নাম, Gmail বা ফোন নম্বর খুঁজুন..." value="${esc(userSearch)}" style="max-width:300px;margin:0;">
            </div>
            <div id="admin-users-list"></div>
          </div>
        </section>

        <!-- Tab 3: Book Management -->
        <section id="tab-panel-books" style="display:${activeTab === "books" ? "block" : "none"};">
          <div class="admin-grid">
            <form class="card-box" id="add-book-form">
              <h3>নতুন বই যোগ করুন</h3>
              <label>ক্যাটাগরি নির্বাচন করুন <span class="req-star" aria-hidden="true">*</span>
                <select id="b-section" required aria-required="true">
                  <option value="">— ক্যাটাগরি নির্বাচন করুন —</option>
                  ${Object.entries(SECTIONS).map(([k, s]) => `<option value="${k}">${esc(s.name)}</option>`).join("")}
                </select>
              </label>
              <label>বইয়ের নাম <span class="req-star" aria-hidden="true">*</span>
                <input id="b-title" required aria-required="true" maxlength="150" placeholder="বইয়ের পূর্ণ নাম লিখুন">
              </label>
              <label>লেখকের নাম <span class="req-star" aria-hidden="true">*</span>
                <input id="b-author" required aria-required="true" maxlength="100" placeholder="লেখকের নাম লিখুন">
              </label>
              <label>মূল্য / দাম (টাকা) <span class="req-star" aria-hidden="true">*</span>
                <input id="b-price" type="number" min="0" step="1" required aria-required="true" value="20" placeholder="যেমন: 20">
              </label>
              <label>প্রচ্ছদের ছবি আপলোড করুন (নিরাপদ signed upload — JPG, PNG, WEBP, GIF, সর্বোচ্চ ১০MB)
                <input id="b-file" type="file" accept="image/*">
              </label>
              <p id="add-upload-status" class="form-msg" style="margin:-6px 0 10px;"></p>
              <label>অথবা ছবির URL দিন <span class="opt-tag">(ঐচ্ছিক)</span>
                <input id="b-url" type="url" placeholder="https://example.com/cover.jpg">
              </label>
              <div id="cover-preview-wrap" style="display:none;margin-bottom:12px;">
                <span style="font-size:0.85rem;color:var(--muted);display:block;margin-bottom:4px;">প্রচ্ছদ প্রিভিউ:</span>
                <img id="cover-preview" src="" alt="প্রিভিউ" style="width:90px;height:120px;object-fit:cover;border-radius:8px;border:1px solid var(--border);">
              </div>
              <label>PDF / Google Drive লিংক <span class="opt-tag">(ঐচ্ছিক)</span>
                <input id="b-pdf" type="url" placeholder="https://drive.google.com/...">
              </label>
              <label>সূচিপত্র / প্রিভিউ আপলোড করুন <span class="opt-tag">(PNG, JPG, WEBP বা PDF — ঐচ্ছিক)</span>
                <input id="b-preview-file" type="file" accept="image/png,image/jpeg,image/webp,application/pdf,.png,.jpg,.jpeg,.webp,.pdf">
              </label>
              <p id="add-preview-upload-status" class="form-msg" style="margin:-6px 0 10px;"></p>
              <label>অথবা সূচিপত্র / প্রিভিউ URL <span class="opt-tag">(ঐচ্ছিক)</span>
                <div style="display:flex;gap:8px;align-items:center;">
                  <input id="b-preview-url" type="url" placeholder="https://res.cloudinary.com/..." style="margin:0;flex:1;">
                  <button type="button" id="b-preview-clear" class="btn btn-sm btn-danger" style="display:none;flex-shrink:0;">সরান</button>
                </div>
              </label>
              <label class="checkbox-row">
                <input id="b-featured" type="checkbox">
                <span>জনপ্রিয় বই হিসেবে হাইলাইট করুন (Highlight as popular)</span>
              </label>
              <button type="submit" id="add-draft-btn" class="btn btn-full">তালিকায় যোগ করুন (খসড়া)</button>
              <p id="add-book-msg" class="form-msg"></p>
            </form>

            <div class="card-box">
              <h3>বিদ্যমান সব বই (${activeBooksCount})</h3>
              <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
                <input id="admin-book-search" type="search" placeholder="🔍 বই বা লেখক খুঁজুন..." value="${esc(bookSearch)}" style="flex:1 1 180px;margin:0;">
                <select id="admin-book-cat" style="width:auto;min-width:160px;margin:0;">
                  <option value="all" ${bookCatFilter === "all" ? "selected" : ""}>সব ক্যাটাগরি</option>
                  <option value="featured" ${bookCatFilter === "featured" ? "selected" : ""}>★ হাইলাইটেড</option>
                  ${Object.entries(SECTIONS).map(([k, s]) => `<option value="${k}" ${bookCatFilter === k ? "selected" : ""}>${esc(s.name)}</option>`).join("")}
                </select>
              </div>
              <div id="admin-books-list" style="max-height:460px;overflow-y:auto;"></div>
            </div>
          </div>
        </section>

        <!-- Tab 4: Security & Password -->
        <section id="tab-panel-security" style="display:${activeTab === "security" ? "block" : "none"};">
          <div class="card-box" style="max-width:520px;margin:0 auto;">
            <h3>🔐 সিকিউরিটি ও পাসওয়ার্ড পরিবর্তন</h3>
            <p style="margin:0 0 16px;color:var(--muted);font-size:0.92rem;">নিরাপত্তার স্বার্থে পাসওয়ার্ড সার্ভারে এনক্রিপ্ট (Salted Hash) করে সংরক্ষণ করা হয়।</p>
            <form id="change-pass-form">
              <label>বর্তমান পাসওয়ার্ড (Current Password)
                <div class="pw-wrap">
                  <input id="sec-current-pw" type="password" required placeholder="বর্তমান পাসওয়ার্ড লিখুন" autocomplete="off">
                  <button type="button" class="pw-eye" data-toggle-pw="sec-current-pw" aria-label="দেখুন/লুকান">👁</button>
                </div>
              </label>
              <label>নতুন পাসওয়ার্ড (New Password — কমপক্ষে ৮ অক্ষর)
                <div class="pw-wrap">
                  <input id="sec-new-pw" type="password" required minlength="8" placeholder="কমপক্ষে ৮ অক্ষরের নতুন পাসওয়ার্ড" autocomplete="new-password">
                  <button type="button" class="pw-eye" data-toggle-pw="sec-new-pw" aria-label="দেখুন/লুকান">👁</button>
                </div>
              </label>
              <div class="pw-strength-bar">
                <div id="pw-strength-fill" class="pw-strength-fill"></div>
              </div>
              <div id="pw-strength-label" class="pw-strength-label">পাসওয়ার্ডের শক্তি: —</div>
              <label style="margin-top:12px;">নতুন পাসওয়ার্ড নিশ্চিত করুন (Confirm New Password)
                <div class="pw-wrap">
                  <input id="sec-confirm-pw" type="password" required minlength="8" placeholder="নতুন পাসওয়ার্ড পুনরায় লিখুন" autocomplete="new-password">
                  <button type="button" class="pw-eye" data-toggle-pw="sec-confirm-pw" aria-label="দেখুন/লুকান">👁</button>
                </div>
              </label>
              <button type="submit" id="sec-submit-btn" class="btn btn-full">পাসওয়ার্ড পরিবর্তন করুন</button>
              <p id="sec-msg" class="form-msg"></p>
            </form>
          </div>
        </section>

        <div class="card-box" style="margin-top:24px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">
          <span>${dirty ? `মোট ${pCount}টি পরিবর্তন সেভ করার জন্য অপেক্ষমাণ।` : "সব পরিবর্তন সংরক্ষিত।"}</span>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            ${dirty ? `<button type="button" id="discard-btn-bottom" class="btn btn-sm btn-danger">বাতিল করুন</button>` : ""}
            <button type="button" id="save-all-btn-bottom" class="btn ${dirty ? 'btn-yellow' : ''}" ${dirty ? "" : "disabled style='opacity:0.6;cursor:not-allowed;'"}>💾 সেভ করুন</button>
          </div>
        </div>
      </div>
    `;

    // Logout & Save/Discard
    document.getElementById("admin-logout-btn").addEventListener("click", () => {
      resetDraftState();
      setLoggedIn(false);
      renderLogin();
    });

    const bindSave = id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("click", commitChanges);
    };
    const bindDiscard = id => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener("click", () => {
          resetDraftState();
          lastSavedMsg = "";
          renderDashboard();
        });
      }
    };
    bindSave("save-all-btn-top");
    bindSave("save-all-btn-bottom");
    bindDiscard("discard-btn-top");
    bindDiscard("discard-btn-bottom");

    // Tab switching
    adminApp.querySelectorAll("[data-admin-tab]").forEach(btn => {
      btn.addEventListener("click", () => {
        activeTab = btn.dataset.adminTab;
        renderDashboard();
      });
    });

    // === Orders Tab Rendering ===
    function renderOrdersList() {
      const listEl = document.getElementById("admin-orders-list");
      const q = orderSearch.trim().toLowerCase();
      const filtered = reqs.filter(r => {
        const isReg = store.isRegisteredOrder(r, users);
        const normSt = normalizeStatus(r.status);
        const matchStatus = orderStatusFilter === "all" || normSt === orderStatusFilter;
        const matchType = orderTypeFilter === "all" || (orderTypeFilter === "registered" ? isReg : !isReg);
        const rName = (r.customerName || r.name || "").toLowerCase();
        const rEmail = (r.email || r.gmail || "").toLowerCase();
        const rTrx = (r.trxId || r.trx_id || "").toLowerCase();
        const rTitle = (r.bookTitle || (findBook(r.bookId || r.book_id)?.name || "")).toLowerCase();
        const matchQ =
          !q ||
          rName.includes(q) ||
          rEmail.includes(q) ||
          rTrx.includes(q) ||
          rTitle.includes(q) ||
          (r.id || "").toLowerCase().includes(q);
        return matchStatus && matchType && matchQ;
      });

      if (!filtered.length) {
        listEl.innerHTML = `<p style="color:var(--muted);margin:12px 0;">কোনো অর্ডার পাওয়া যায়নি।</p>`;
        return;
      }

      listEl.innerHTML = filtered.map(r => {
        const isReg = store.isRegisteredOrder(r, users);
        const normSt = normalizeStatus(r.status);
        const method = (r.payment_method || "bkash").toLowerCase() === "nagad" ? "Nagad" : "bKash";
        const created = r.createdAt || r.created_at || "";
        const dateStr = created ? new Date(created).toLocaleString("bn-BD") : "";
        const shortId = (r.id || "").slice(0, 8).toUpperCase();
        const isModified = draftOrderStatuses[r.id] !== undefined;
        const isDel = r._pendingDelete;
        const custName = r.customerName || r.name || "";
        const custEmail = r.email || r.gmail || "";
        const custPhone = r.phone || "";
        const dispTitle = r.bookTitle || (findBook(r.bookId || r.book_id)?.name || "মুছে ফেলা বই");
        const trxVal = r.trxId || r.trx_id || "N/A";
        const rawOrderAmt = r.amount !== undefined && r.amount !== null ? r.amount : r.price;
        const priceVal = toBnDigits(getBookPrice(rawOrderAmt));

        return `
          <article class="order-admin-card" style="${isDel ? 'opacity:0.55;background:#fef3f2;border-color:#ef4444;' : isModified ? 'border-color:var(--p);background:#faf7ff;' : ''}">
            <div class="order-admin-head">
              <div>
                <span class="order-id-tag">#${esc(shortId)}</span>
                <span class="${isReg ? 'badge-registered' : 'badge-guest'}">${isReg ? "রেজিস্টার্ড ইউজার" : "গেস্ট অর্ডার"}</span>
                ${isDel ? `<span class="badge-cancelled" style="font-size:0.72rem;">মুছে ফেলা হবে</span>` : isModified ? `<span class="badge-pending" style="font-size:0.72rem;">অসংরক্ষিত</span>` : ""}
              </div>
              <small style="color:var(--muted);">${esc(dateStr)}</small>
            </div>

            <div class="order-admin-body" style="${isDel ? 'text-decoration:line-through;' : ''}">
              <div><strong>গ্রাহক:</strong> ${esc(custName)}${custPhone ? ` • 📞 ${esc(custPhone)}` : ""}</div>
              <div><strong>Gmail:</strong> ${esc(custEmail)}</div>
              <div><strong>বই:</strong> ${esc(dispTitle)} (<strong>${esc(String(priceVal))} টাকা</strong>)</div>
              <div><strong>পেমেন্ট:</strong> ${esc(method)} → 01603012448 • <strong>TrxID:</strong> <code>${esc(trxVal)}</code></div>
            </div>

            <div class="order-admin-footer">
              <span class="${statusBadgeClass(normSt)}">${statusLabelBn(normSt)}</span>
              ${isDel ? `
                <button type="button" class="btn btn-sm btn-yellow" data-order-undo-id="${esc(r.id)}">↩ বাতিল / Undo</button>
              ` : `
                <div class="order-action-btns">
                  <button type="button" class="btn-act btn-act-confirm" data-set-status="confirmed" data-order-id="${esc(r.id)}">✓ নিশ্চিত</button>
                  <button type="button" class="btn-act btn-act-deliver" data-set-status="delivered" data-order-id="${esc(r.id)}">✅ পাঠানো হয়েছে</button>
                  <button type="button" class="btn-act btn-act-cancel" data-set-status="cancelled" data-order-id="${esc(r.id)}">⚠ বাতিল</button>
                  <button type="button" class="btn-act btn-act-delete" data-order-del-id="${esc(r.id)}">🗑 মুছুন</button>
                </div>
              `}
            </div>
          </article>
        `;
      }).join("");

      listEl.querySelectorAll("[data-set-status]").forEach(btn => {
        btn.addEventListener("click", () => {
          draftOrderStatuses[btn.dataset.orderId] = btn.dataset.setStatus;
          lastSavedMsg = "";
          renderDashboard();
        });
      });

      listEl.querySelectorAll("[data-order-del-id]").forEach(btn => {
        btn.addEventListener("click", () => {
          draftOrderDeletes.add(btn.dataset.orderDelId);
          lastSavedMsg = "";
          renderDashboard();
        });
      });

      listEl.querySelectorAll("[data-order-undo-id]").forEach(btn => {
        btn.addEventListener("click", () => {
          draftOrderDeletes.delete(btn.dataset.orderUndoId);
          lastSavedMsg = "";
          renderDashboard();
        });
      });
    }

    document.getElementById("order-search-input").addEventListener("input", e => {
      orderSearch = e.target.value;
      renderOrdersList();
    });
    document.getElementById("order-status-filter").addEventListener("change", e => {
      orderStatusFilter = e.target.value;
      renderOrdersList();
    });
    document.getElementById("order-type-filter").addEventListener("change", e => {
      orderTypeFilter = e.target.value;
      renderOrdersList();
    });
    renderOrdersList();

    // === Users Tab Rendering ===
    function renderUsersList() {
      const listEl = document.getElementById("admin-users-list");
      const q = userSearch.trim().toLowerCase();
      const filtered = users.filter(u =>
        !q ||
        (u.name || "").toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q) ||
        (u.phone || "").toLowerCase().includes(q)
      );

      if (!filtered.length) {
        listEl.innerHTML = `<p style="color:var(--muted);margin:12px 0;">কোনো নিবন্ধিত পাঠক পাওয়া যায়নি।</p>`;
        return;
      }

      listEl.innerHTML = filtered.map(u => {
        const uOrders = store.getUserOrders(u, reqs);
        const createdStr = u.created_at ? new Date(u.created_at).toLocaleDateString("bn-BD") : "-";
        return `
          <div class="admin-list-item user-profile-row" data-user-id="${esc(u.id)}">
            <div class="user-profile-info">
              <div class="user-avatar" style="width:40px;height:40px;font-size:1.1rem;flex-shrink:0;">${esc((u.name || "U").charAt(0))}</div>
              <div class="user-profile-meta">
                <strong>${esc(u.name)}</strong><br>
                <small>📧 ${esc(u.email)} • 📱 ${esc(u.phone || "নেই")} • যোগদান: ${esc(createdStr)}</small>
              </div>
            </div>
            <div class="user-profile-actions">
              <span class="badge-done">মোট অর্ডার: ${uOrders.length}টি</span>
              <button type="button" class="btn btn-sm btn-yellow" data-user-view="${esc(u.id)}">বিস্তারিত →</button>
              <button type="button" class="btn-act btn-act-delete" data-user-del="${esc(u.id)}">🗑 রিমুভ করুন</button>
            </div>
          </div>
        `;
      }).join("");

      listEl.querySelectorAll("[data-user-del]").forEach(btn => {
        btn.addEventListener("click", e => {
          e.stopPropagation();
          if (!confirm("আপনি কি এই পাঠককে তালিকা থেকে রিমুভ করতে চান?")) return;
          draftUserDeletes.add(btn.dataset.userDel);
          lastSavedMsg = "";
          renderDashboard();
        });
      });

      listEl.querySelectorAll("[data-user-id]").forEach(row => {
        row.addEventListener("click", () => {
          const u = users.find(x => x.id === row.dataset.userId);
          if (!u) return;
          const uOrders = store.getUserOrders(u, reqs);
          const createdStr = u.created_at ? new Date(u.created_at).toLocaleString("bn-BD") : "-";
          dlg.innerHTML = `
            <div class="modal-head">
              <h2>পাঠক প্রোফাইল: ${esc(u.name)}</h2>
              <button type="button" class="modal-close" id="u-dlg-close">✕</button>
            </div>
            <div class="modal-body">
              <div style="background:#f5f1fd;padding:12px;border-radius:10px;margin-bottom:14px;font-size:0.92rem;">
                <div><strong>নাম:</strong> ${esc(u.name)}</div>
                <div><strong>Gmail:</strong> ${esc(u.email)}</div>
                <div><strong>ফোন:</strong> ${esc(u.phone || "দেওয়া হয়নি")}</div>
                <div><strong>অ্যাকাউন্ট তৈরির তারিখ:</strong> ${esc(createdStr)}</div>
                <div><strong>মোট অর্ডার:</strong> ${uOrders.length}টি</div>
              </div>
              <h3 style="margin:0 0 10px;font-size:1.05rem;color:var(--n);">এই অ্যাকাউন্টের অর্ডার সমূহ</h3>
              ${uOrders.length ? uOrders.map(o => {
                const b = findBook(o.bookId || o.book_id);
                const catName = b ? (SECTIONS[b.section]?.name || b.section) : "লাইব্রেরি";
                const method = (o.payment_method || "bkash").toLowerCase() === "nagad" ? "Nagad" : "bKash";
                const oCreated = o.createdAt || o.created_at || "";
                const oDate = oCreated ? new Date(oCreated).toLocaleString("bn-BD") : "";
                const oTitle = o.bookTitle || (b ? b.name : "মুছে ফেলা বই");
                const oTrx = o.trxId || o.trx_id || "N/A";
                const rawUAmt = o.amount !== undefined && o.amount !== null ? o.amount : o.price;
                const oPrice = toBnDigits(getBookPrice(rawUAmt));
                return `
                  <div class="admin-list-item" style="flex-direction:column;align-items:stretch;gap:4px;">
                    <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                      <strong>${esc(oTitle)}</strong>
                      <span class="${statusBadgeClass(o.status)}">${statusLabelBn(o.status)}</span>
                    </div>
                    <small style="color:var(--muted);">ক্যাটাগরি: ${esc(catName)} • মূল্য: ${esc(String(oPrice))} টাকা</small>
                    <small style="color:var(--muted);">পেমেন্ট: ${esc(method)} • TrxID: <code>${esc(oTrx)}</code> • ${esc(oDate)}</small>
                  </div>
                `;
              }).join("") : `<p style="color:var(--muted);margin:0;">এই অ্যাকাউন্ট থেকে এখনো কোনো অর্ডার করা হয়নি।</p>`}
            </div>
          `;
          document.getElementById("u-dlg-close").addEventListener("click", () => dlg.close());
          dlg.showModal();
        });
      });
    }

    document.getElementById("user-search-input").addEventListener("input", e => {
      userSearch = e.target.value;
      renderUsersList();
    });
    renderUsersList();

    // === Books Tab Logic ===
    const sectionSelect = document.getElementById("b-section");
    const fileInput = document.getElementById("b-file");
    const urlInput = document.getElementById("b-url");
    const previewWrap = document.getElementById("cover-preview-wrap");
    const previewImg = document.getElementById("cover-preview");
    const uploadStatus = document.getElementById("add-upload-status");
    const addDraftBtn = document.getElementById("add-draft-btn");
    const addBookMsg = document.getElementById("add-book-msg");
    const previewFileInput = document.getElementById("b-preview-file");
    const previewUrlInput = document.getElementById("b-preview-url");
    const previewUploadStatus = document.getElementById("add-preview-upload-status");
    const previewClearBtn = document.getElementById("b-preview-clear");
    let uploadedDataUrl = "";
    let uploadedPreviewUrl = "";
    let uploadedPreviewType = "";

    if (previewFileInput) {
      previewFileInput.addEventListener("change", async () => {
        const f = previewFileInput.files[0];
        if (!f) return;
        if (!sectionSelect.value || !SECTIONS[sectionSelect.value]) {
          previewFileInput.value = "";
          previewUploadStatus.className = "form-msg err";
          previewUploadStatus.textContent = "সূচিপত্র আপলোড করার আগে ক্যাটাগরি নির্বাচন করুন।";
          sectionSelect.focus();
          return;
        }
        previewUploadStatus.className = "form-msg";
        previewUploadStatus.textContent = "⏳ সূচিপত্র আপলোড হচ্ছে...";
        addDraftBtn.disabled = true;
        try {
          const out = await uploadPreviewToCloudinary(f);
          uploadedPreviewUrl = out.secureUrl;
          uploadedPreviewType = out.previewType;
          previewUrlInput.value = out.secureUrl;
          if (previewClearBtn) previewClearBtn.style.display = "inline-flex";
          previewUploadStatus.className = "form-msg ok";
          previewUploadStatus.textContent = `✓ সূচিপত্র (${out.previewType === "pdf" ? "PDF" : "ছবি"}) আপলোড সম্পন্ন!`;
        } catch (err) {
          previewUploadStatus.className = "form-msg err";
          previewUploadStatus.textContent = err.message || "সূচিপত্র আপলোড ব্যর্থ হয়েছে।";
        } finally {
          addDraftBtn.disabled = false;
        }
      });
    }

    if (previewUrlInput) {
      previewUrlInput.addEventListener("input", () => {
        const v = previewUrlInput.value.trim();
        uploadedPreviewUrl = v;
        uploadedPreviewType = inferPreviewType(v);
        if (previewClearBtn) previewClearBtn.style.display = v ? "inline-flex" : "none";
      });
    }

    if (previewClearBtn) {
      previewClearBtn.addEventListener("click", () => {
        uploadedPreviewUrl = "";
        uploadedPreviewType = "";
        if (previewUrlInput) previewUrlInput.value = "";
        if (previewFileInput) previewFileInput.value = "";
        if (previewUploadStatus) previewUploadStatus.textContent = "";
        previewClearBtn.style.display = "none";
      });
    }

    fileInput.addEventListener("change", async () => {
      const f = fileInput.files[0];
      if (!f) return;
      if (!sectionSelect.value || !SECTIONS[sectionSelect.value]) {
        fileInput.value = "";
        uploadStatus.className = "form-msg err";
        uploadStatus.textContent = "ছবি আপলোড করার আগে অনুগ্রহ করে ক্যাটাগরি নির্বাচন করুন।";
        sectionSelect.focus();
        return;
      }
      uploadStatus.className = "form-msg";
      uploadStatus.textContent = "⏳ ছবি আপলোড হচ্ছে...";
      addDraftBtn.disabled = true;
      try {
        const secureUrl = await uploadToCloudinary(f);
        uploadedDataUrl = secureUrl;
        urlInput.value = secureUrl;
        previewImg.src = secureUrl;
        previewWrap.style.display = "block";
        uploadStatus.className = "form-msg ok";
        uploadStatus.textContent = "✓ ছবি নিরাপদে আপলোড সম্পন্ন! (Cloudinary Signed)";
      } catch (err) {
        uploadStatus.className = "form-msg err";
        uploadStatus.textContent = err.message || "আপলোড ব্যর্থ হয়েছে। আবার চেষ্টা করুন।";
      } finally {
        addDraftBtn.disabled = false;
      }
    });

    urlInput.addEventListener("input", () => {
      if (!uploadedDataUrl && urlInput.value.trim()) {
        previewImg.src = urlInput.value.trim();
        previewWrap.style.display = "block";
      }
    });

    document.getElementById("add-book-form").addEventListener("submit", e => {
      e.preventDefault();
      const title = document.getElementById("b-title").value.trim();
      const author = document.getElementById("b-author").value.trim();
      const priceInput = document.getElementById("b-price");
      const rawPrice = priceInput ? priceInput.value.trim() : "20";
      const parsedPrice = rawPrice === "" ? 20 : Number(rawPrice);
      const section = sectionSelect.value.trim();
      const pdfLink = document.getElementById("b-pdf").value.trim();
      const isFeatured = document.getElementById("b-featured").checked;
      const urlVal = urlInput.value.trim();

      if (!section || !SECTIONS[section]) {
        if (addBookMsg) {
          addBookMsg.className = "form-msg err";
          addBookMsg.textContent = "অনুগ্রহ করে একটি ক্যাটাগরি নির্বাচন করুন।";
        }
        sectionSelect.focus();
        return;
      }
      if (!title) {
        if (addBookMsg) {
          addBookMsg.className = "form-msg err";
          addBookMsg.textContent = "অনুগ্রহ করে বইয়ের নাম লিখুন।";
        }
        document.getElementById("b-title").focus();
        return;
      }
      if (!author) {
        if (addBookMsg) {
          addBookMsg.className = "form-msg err";
          addBookMsg.textContent = "অনুগ্রহ করে লেখকের নাম লিখুন।";
        }
        document.getElementById("b-author").focus();
        return;
      }

      if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
        if (addBookMsg) {
          addBookMsg.className = "form-msg err";
          addBookMsg.textContent = "অনুগ্রহ করে সঠিক মূল্য (০ বা তার বেশি সংখ্যা) লিখুন।";
        }
        if (priceInput) priceInput.focus();
        return;
      }

      const finalCover = uploadedDataUrl || urlVal || makeCoverSvg(title, author, "#4f46e5", "#17175c");
      const finalPreviewUrl = uploadedPreviewUrl || (previewUrlInput ? previewUrlInput.value.trim() : "");
      const finalPreviewType = finalPreviewUrl ? (uploadedPreviewType || inferPreviewType(finalPreviewUrl)) : "";
      const newId = crypto.randomUUID ? crypto.randomUUID() : String(Date.now());

      const bookObj = {
        id: newId,
        section,
        name: title,
        author,
        price: Math.round(parsedPrice * 100) / 100,
        previewUrl: finalPreviewUrl,
        previewType: finalPreviewType,
        pdf_link: pdfLink,
        can_sell: true,
        featured: isFeatured
      };

      draftAdds.unshift({
        ...bookObj,
        cover: finalCover,
        book: bookObj,
        blob: null,
        coverUrl: finalCover
      });
      lastSavedMsg = "";
      renderDashboard();
      const msg = document.getElementById("add-book-msg");
      if (msg) {
        msg.className = "form-msg ok";
        msg.textContent = "খসড়া তালিকায় যোগ হয়েছে! লাইভ করতে 'সেভ করুন' চাপুন।";
      }
    });

    function getThumb(b) {
      return b.cover || makeCoverSvg(b.name, b.author || "২০ টাকার লাইব্রেরি", "#5b1fb5", "#17175c");
    }

    function getOrderedHighlightedBooks() {
      const allHl = books.filter(b => Boolean(b.featured) && !b._pendingDelete);
      const order = draftHighlightOrder !== null ? draftHighlightOrder : store.getHighlightOrder();
      return store.sortHighlighted(allHl, order);
    }

    function applyHighlightOrderMove(orderedIds, fromIdx, toIdx) {
      if (fromIdx < 0 || toIdx < 0 || fromIdx >= orderedIds.length || toIdx >= orderedIds.length || fromIdx === toIdx) return;
      const next = orderedIds.slice();
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      draftHighlightOrder = next;
      lastSavedMsg = "";
      renderDashboard();
    }

    function renderAdminBooksList() {
      const listEl = document.getElementById("admin-books-list");
      const q = bookSearch.trim().toLowerCase();
      const cat = bookCatFilter;
      const isHighlightMode = cat === "featured";
      const baseFiltered = isHighlightMode
        ? getOrderedHighlightedBooks().filter(b => !q || (b.name || "").toLowerCase().includes(q) || (b.author || "").toLowerCase().includes(q))
        : books.filter(b => {
            const matchCat = cat === "all" || b.section === cat;
            const matchQ = !q || (b.name || "").toLowerCase().includes(q) || (b.author || "").toLowerCase().includes(q);
            return matchCat && matchQ;
          });
      const slice = isHighlightMode ? baseFiltered : baseFiltered.slice(0, 50);
      const canReorder = isHighlightMode && !q && slice.length > 1;
      const fullHlIds = isHighlightMode ? getOrderedHighlightedBooks().map(b => b.id) : [];

      const hintHtml = isHighlightMode
        ? `<div class="hl-hint-bar">⋮⋮ ড্র্যাগ করে অথবা <strong>↑ ↓</strong> বাটনে চাপ দিয়ে হাইলাইটেড বইয়ের সিরিয়াল পরিবর্তন করুন, তারপর উপরে <strong>“💾 সেভ করুন”</strong> চাপুন।${draftHighlightOrder !== null ? ' <span class="badge-pending">ক্রম পরিবর্তন অসংরক্ষিত</span>' : ''}</div>`
        : "";

      listEl.innerHTML = hintHtml + (slice.length ? slice.map((b, idx) => `
        <div class="admin-list-item admin-book-row ${isHighlightMode ? "hl-row" : ""}"
             ${canReorder ? `draggable="true" data-hl-id="${esc(b.id)}" data-hl-idx="${idx}"` : ""}
             style="opacity:${b._pendingDelete ? '0.55' : '1'};background:${b._pendingDelete ? '#fef3f2' : ''};">
          <div class="admin-book-info">
            ${isHighlightMode ? `
              <span class="hl-serial-badge" title="সিরিয়াল নম্বর">#${idx + 1}</span>
              ${canReorder ? '<span class="hl-drag-handle" title="ড্র্যাগ করে ক্রম পরিবর্তন করুন" aria-label="ড্র্যাগ হ্যান্ডেল">⋮⋮</span>' : ''}
            ` : ''}
            <img class="admin-book-thumb" src="${esc(getThumb(b))}" alt="">
            <div class="admin-book-meta">
              <strong style="text-decoration:${b._pendingDelete ? 'line-through' : 'none'};">${esc(b.name)}</strong>
              ${b.featured && !b._pendingDelete ? '<span class="badge-done" style="font-size:0.72rem;">★ হাইলাইটেড</span>' : ''}
              ${b._pendingDelete ? '<span class="badge-pending" style="font-size:0.72rem;">মুছে ফেলা হবে</span>' : ''}
              ${b.previewUrl ? '<span class="badge-done" style="font-size:0.7rem;">📄 সূচিপত্র</span>' : ''}
              <br>
              <small style="color:var(--muted);">${esc(SECTIONS[b.section]?.name || b.section)}${b.author ? " • " + esc(b.author) : ""} • <strong>৳${esc(toBnDigits(getBookPrice(b)))}</strong></small>
            </div>
          </div>
          <div class="admin-book-actions">
            ${canReorder ? `
              <div class="hl-arrow-group">
                <button type="button" class="hl-move-btn" data-hl-up="${esc(b.id)}" ${idx === 0 ? "disabled" : ""} title="উপরে নিন" aria-label="উপরে নিন">↑</button>
                <button type="button" class="hl-move-btn" data-hl-down="${esc(b.id)}" ${idx === slice.length - 1 ? "disabled" : ""} title="নিচে নিন" aria-label="নিচে নিন">↓</button>
              </div>
            ` : ''}
            ${b._pendingDelete ? `
              <button type="button" class="btn btn-sm btn-yellow" data-undo-id="${esc(b.id)}">↩ বাতিল / Undo</button>
            ` : `
              <label class="admin-price-inline" title="মূল্য / দাম (টাকা)">
                <span>৳</span>
                <input type="number" min="0" step="1" data-price-id="${esc(b.id)}" value="${esc(String(getBookPrice(b)))}" aria-label="মূল্য / দাম (টাকা)">
              </label>
              <label class="checkbox-row admin-feat-chk" style="background:${b.featured ? '#ecfdf3' : '#fff'};">
                <input type="checkbox" data-feat-id="${esc(b.id)}" ${b.featured ? "checked" : ""}>
                <span>হাইলাইটেড</span>
              </label>
              <button type="button" class="btn btn-sm" data-edit-id="${esc(b.id)}">সম্পাদনা</button>
              <button type="button" class="btn btn-sm" data-cover-id="${esc(b.id)}">প্রচ্ছদ</button>
              <button type="button" class="btn btn-sm" data-preview-id="${esc(b.id)}">সূচিপত্র</button>
              <button type="button" class="btn btn-sm btn-yellow" data-view-id="${esc(b.id)}">দেখুন</button>
              <button type="button" class="btn btn-sm btn-danger" data-del-id="${esc(b.id)}">মুছুন</button>
            `}
          </div>
        </div>
      `).join("") + (!isHighlightMode && baseFiltered.length > 50 ? `<p style="color:var(--muted);font-size:0.85rem;text-align:center;">আরও ${baseFiltered.length - 50}টি বই আছে — খুঁজতে উপরের সার্চ বক্স ব্যবহার করুন।</p>` : "") : `<p style="color:var(--muted);padding:16px 0;text-align:center;">এখনো কোনো বই যোগ করা হয়নি।</p>`);

      if (canReorder) {
        listEl.querySelectorAll("[data-hl-up]").forEach(btn => {
          btn.addEventListener("click", () => {
            const i = fullHlIds.indexOf(btn.dataset.hlUp);
            if (i > 0) applyHighlightOrderMove(fullHlIds, i, i - 1);
          });
        });
        listEl.querySelectorAll("[data-hl-down]").forEach(btn => {
          btn.addEventListener("click", () => {
            const i = fullHlIds.indexOf(btn.dataset.hlDown);
            if (i >= 0 && i < fullHlIds.length - 1) applyHighlightOrderMove(fullHlIds, i, i + 1);
          });
        });

        let dragFromIdx = null;
        listEl.querySelectorAll(".hl-row[draggable='true']").forEach(row => {
          row.addEventListener("dragstart", e => {
            dragFromIdx = Number(row.dataset.hlIdx);
            row.classList.add("dragging");
            if (e.dataTransfer) {
              e.dataTransfer.effectAllowed = "move";
              e.dataTransfer.setData("text/plain", String(dragFromIdx));
            }
          });
          row.addEventListener("dragover", e => {
            e.preventDefault();
            if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
            listEl.querySelectorAll(".hl-row.drag-over").forEach(el => el.classList.remove("drag-over"));
            if (Number(row.dataset.hlIdx) !== dragFromIdx) {
              row.classList.add("drag-over");
            }
          });
          row.addEventListener("dragleave", () => {
            row.classList.remove("drag-over");
          });
          row.addEventListener("drop", e => {
            e.preventDefault();
            const toIdx = Number(row.dataset.hlIdx);
            row.classList.remove("drag-over");
            const fromIdx = dragFromIdx !== null ? dragFromIdx : Number(e.dataTransfer ? e.dataTransfer.getData("text/plain") : NaN);
            if (!Number.isNaN(fromIdx) && fromIdx !== toIdx) {
              applyHighlightOrderMove(fullHlIds, fromIdx, toIdx);
            }
          });
          row.addEventListener("dragend", () => {
            dragFromIdx = null;
            listEl.querySelectorAll(".hl-row").forEach(el => {
              el.classList.remove("dragging");
              el.classList.remove("drag-over");
            });
          });
        });
      }

      listEl.querySelectorAll("[data-edit-id]").forEach(btn => {
        btn.addEventListener("click", () => {
          const b = books.find(x => x.id === btn.dataset.editId);
          if (!b) return;
          let editCoverUrl = b.cover || "";
          dlg.innerHTML = `
            <div class="modal-head">
              <h2>বই সম্পাদনা করুন</h2>
              <button type="button" class="modal-close" id="edit-close" aria-label="বন্ধ করুন">✕</button>
            </div>
            <div class="modal-body">
              <form id="edit-book-form">
                <label>ক্যাটাগরি <span class="req-star" aria-hidden="true">*</span>
                  <select id="e-section" required aria-required="true">
                    <option value="">— ক্যাটাগরি নির্বাচন করুন —</option>
                    ${Object.entries(SECTIONS).map(([k, s]) => `<option value="${k}" ${b.section === k ? "selected" : ""}>${esc(s.name)}</option>`).join("")}
                  </select>
                </label>
                <label>বইয়ের নাম <span class="req-star" aria-hidden="true">*</span>
                  <input id="e-title" required maxlength="150" value="${esc(b.name || "")}">
                </label>
                <label>লেখকের নাম <span class="req-star" aria-hidden="true">*</span>
                  <input id="e-author" required maxlength="100" value="${esc(b.author || "")}">
                </label>
                <label>মূল্য / দাম (টাকা) <span class="req-star" aria-hidden="true">*</span>
                  <input id="e-price" type="number" min="0" step="1" required value="${esc(String(getBookPrice(b)))}">
                </label>
                <label>প্রচ্ছদের ছবি পরিবর্তন (নিরাপদ signed upload — সর্বোচ্চ ১০MB)
                  <input id="e-file" type="file" accept="image/*">
                </label>
                <p id="e-upload-status" class="form-msg" style="margin:-6px 0 10px;"></p>
                <label>অথবা ছবির URL <span class="opt-tag">(ঐচ্ছিক)</span>
                  <input id="e-url" type="url" value="${/^https?:\/\//i.test(b.cover || "") ? esc(b.cover) : ""}" placeholder="https://example.com/cover.jpg">
                </label>
                <img id="e-prev" src="${esc(getThumb(b))}" alt="" style="width:96px;height:130px;object-fit:cover;border-radius:8px;margin:4px auto 12px;border:1px solid var(--border);">
                <label>PDF / Google Drive লিংক <span class="opt-tag">(ঐচ্ছিক)</span>
                  <input id="e-pdf" type="url" value="${esc(b.pdf_link || "")}" placeholder="https://drive.google.com/...">
                </label>
                <label>সূচিপত্র / প্রিভিউ আপলোড (PNG, JPG, WEBP বা PDF)
                  <input id="e-preview-file" type="file" accept="image/png,image/jpeg,image/webp,application/pdf,.png,.jpg,.jpeg,.webp,.pdf">
                </label>
                <p id="e-preview-status" class="form-msg" style="margin:-6px 0 10px;"></p>
                <label>সূচিপত্র / প্রিভিউ URL <span class="opt-tag">(ঐচ্ছিক)</span>
                  <div style="display:flex;gap:8px;align-items:center;">
                    <input id="e-preview-url" type="url" value="${esc(b.previewUrl || "")}" placeholder="https://res.cloudinary.com/..." style="margin:0;flex:1;">
                    <button type="button" id="e-preview-clear" class="btn btn-sm btn-danger" style="display:${b.previewUrl ? "inline-flex" : "none"};flex-shrink:0;">সরান</button>
                  </div>
                </label>
                <label class="checkbox-row">
                  <input id="e-featured" type="checkbox" ${b.featured ? "checked" : ""}>
                  <span>জনপ্রিয় বই হিসেবে হাইলাইট করুন (Highlight as popular)</span>
                </label>
              </form>
            </div>
            <div class="modal-footer">
              <p id="e-err" class="form-msg"></p>
              <button type="submit" form="edit-book-form" id="edit-save-btn" class="btn btn-full">খসড়ায় সংরক্ষণ করুন</button>
            </div>
          `;
          document.getElementById("edit-close").addEventListener("click", () => dlg.close());
          const eStatus = document.getElementById("e-upload-status");
          const eUrl = document.getElementById("e-url");
          const ePrev = document.getElementById("e-prev");
          const eSave = document.getElementById("edit-save-btn");
          const eErr = document.getElementById("e-err");

          document.getElementById("e-file").addEventListener("change", async ev => {
            const f = ev.target.files[0];
            if (!f) return;
            const sec = document.getElementById("e-section").value;
            if (!sec || !SECTIONS[sec]) {
              ev.target.value = "";
              eStatus.className = "form-msg err";
              eStatus.textContent = "ছবি আপলোড করার আগে অনুগ্রহ করে ক্যাটাগরি নির্বাচন করুন।";
              return;
            }
            eStatus.className = "form-msg";
            eStatus.textContent = "⏳ ছবি আপলোড হচ্ছে...";
            eSave.disabled = true;
            try {
              const secureUrl = await uploadToCloudinary(f, b.id);
              editCoverUrl = secureUrl;
              eUrl.value = secureUrl;
              ePrev.src = secureUrl;
              eStatus.className = "form-msg ok";
              eStatus.textContent = "✓ ছবি নিরাপদে আপলোড সম্পন্ন! (Cloudinary Signed)";
            } catch (err) {
              eStatus.className = "form-msg err";
              eStatus.textContent = err.message || "আপলোড ব্যর্থ হয়েছে।";
            } finally {
              eSave.disabled = false;
            }
          });

          eUrl.addEventListener("input", () => {
            if (eUrl.value.trim()) {
              editCoverUrl = eUrl.value.trim();
              ePrev.src = editCoverUrl;
            }
          });

          let editPreviewUrl = b.previewUrl || "";
          let editPreviewType = b.previewType || inferPreviewType(editPreviewUrl);
          const ePreviewStatus = document.getElementById("e-preview-status");
          const ePreviewUrl = document.getElementById("e-preview-url");
          const ePreviewClear = document.getElementById("e-preview-clear");

          document.getElementById("e-preview-file").addEventListener("change", async ev => {
            const f = ev.target.files[0];
            if (!f) return;
            ePreviewStatus.className = "form-msg";
            ePreviewStatus.textContent = "⏳ সূচিপত্র আপলোড হচ্ছে...";
            eSave.disabled = true;
            try {
              const out = await uploadPreviewToCloudinary(f, b.id);
              editPreviewUrl = out.secureUrl;
              editPreviewType = out.previewType;
              ePreviewUrl.value = out.secureUrl;
              ePreviewClear.style.display = "inline-flex";
              ePreviewStatus.className = "form-msg ok";
              ePreviewStatus.textContent = `✓ সূচিপত্র (${out.previewType === "pdf" ? "PDF" : "ছবি"}) আপলোড সম্পন্ন!`;
            } catch (err) {
              ePreviewStatus.className = "form-msg err";
              ePreviewStatus.textContent = err.message || "সূচিপত্র আপলোড ব্যর্থ হয়েছে।";
            } finally {
              eSave.disabled = false;
            }
          });

          ePreviewUrl.addEventListener("input", () => {
            const v = ePreviewUrl.value.trim();
            editPreviewUrl = v;
            editPreviewType = inferPreviewType(v);
            ePreviewClear.style.display = v ? "inline-flex" : "none";
          });

          ePreviewClear.addEventListener("click", () => {
            editPreviewUrl = "";
            editPreviewType = "";
            ePreviewUrl.value = "";
            document.getElementById("e-preview-file").value = "";
            ePreviewClear.style.display = "none";
            ePreviewStatus.className = "form-msg";
            ePreviewStatus.textContent = "সূচিপত্র সরানো হয়েছে (সেভ করলে স্থায়ী হবে)।";
          });

          document.getElementById("edit-book-form").addEventListener("submit", ev => {
            ev.preventDefault();
            const sec = document.getElementById("e-section").value.trim();
            const name = document.getElementById("e-title").value.trim();
            const author = document.getElementById("e-author").value.trim();
            const rawPrice = (document.getElementById("e-price")?.value || "").trim();
            const parsedPrice = rawPrice === "" ? 20 : Number(rawPrice);
            const pdf_link = document.getElementById("e-pdf").value.trim();
            const featured = document.getElementById("e-featured").checked;
            const finalCover = editCoverUrl || eUrl.value.trim() || b.cover || makeCoverSvg(name, author, "#4f46e5", "#17175c");
            const finalPreviewUrl = editPreviewUrl || ePreviewUrl.value.trim();
            const finalPreviewType = finalPreviewUrl ? (editPreviewType || inferPreviewType(finalPreviewUrl)) : "";

            if (!sec || !SECTIONS[sec]) {
              eErr.className = "form-msg err";
              eErr.textContent = "অনুগ্রহ করে একটি বৈধ ক্যাটাগরি নির্বাচন করুন।";
              return;
            }
            if (!name || !author) {
              eErr.className = "form-msg err";
              eErr.textContent = "বইয়ের নাম এবং লেখকের নাম আবশ্যক।";
              return;
            }
            if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
              eErr.className = "form-msg err";
              eErr.textContent = "অনুগ্রহ করে সঠিক মূল্য (০ বা তার বেশি সংখ্যা) লিখুন।";
              return;
            }
            const price = Math.round(parsedPrice * 100) / 100;

            const addIdx = draftAdds.findIndex(x => x.id === b.id);
            if (addIdx !== -1) {
              draftAdds[addIdx] = {
                ...draftAdds[addIdx],
                section: sec,
                name,
                author,
                price,
                pdf_link,
                previewUrl: finalPreviewUrl,
                previewType: finalPreviewType,
                featured,
                cover: finalCover,
                coverUrl: finalCover
              };
            } else {
              draftEdits[b.id] = {
                section: sec,
                name,
                author,
                price,
                pdf_link,
                previewUrl: finalPreviewUrl,
                previewType: finalPreviewType,
                featured,
                cover: finalCover
              };
              delete draftFeatured[b.id];
              delete draftCovers[b.id];
              delete draftPrices[b.id];
            }
            lastSavedMsg = "";
            dlg.close();
            renderDashboard();
          });

          dlg.showModal();
        });
      });

      listEl.querySelectorAll("[data-price-id]").forEach(inp => {
        inp.addEventListener("change", () => {
          const val = Number(inp.value);
          if (!Number.isFinite(val) || val < 0) {
            inp.value = String(getBookPrice(books.find(x => x.id === inp.dataset.priceId)));
            return;
          }
          draftPrices[inp.dataset.priceId] = Math.round(val * 100) / 100;
          lastSavedMsg = "";
          renderDashboard();
        });
      });

      listEl.querySelectorAll("[data-feat-id]").forEach(chk => {
        chk.addEventListener("change", () => {
          draftFeatured[chk.dataset.featId] = chk.checked;
          lastSavedMsg = "";
          renderDashboard();
        });
      });

      listEl.querySelectorAll("[data-del-id]").forEach(btn => {
        btn.addEventListener("click", () => {
          const id = btn.dataset.delId;
          const idx = draftAdds.findIndex(x => x.id === id);
          if (idx !== -1) {
            draftAdds.splice(idx, 1);
          } else {
            draftDeletes.add(id);
          }
          lastSavedMsg = "";
          renderDashboard();
        });
      });

      listEl.querySelectorAll("[data-undo-id]").forEach(btn => {
        btn.addEventListener("click", () => {
          draftDeletes.delete(btn.dataset.undoId);
          lastSavedMsg = "";
          renderDashboard();
        });
      });

      listEl.querySelectorAll("[data-cover-id]").forEach(btn => {
        btn.addEventListener("click", () => {
          const b = books.find(x => x.id === btn.dataset.coverId);
          if (!b) return;
          let newUrl = "";
          dlg.innerHTML = `
            <div class="modal-head">
              <h2>প্রচ্ছদ আপলোড / পরিবর্তন</h2>
              <button type="button" class="modal-close" id="cov-close">✕</button>
            </div>
            <div class="modal-body">
              <p style="margin-top:0;"><strong>বই:</strong> ${esc(b.name)}</p>
              <label>নতুন প্রচ্ছদের ছবি (JPG, PNG, WEBP, GIF — সর্বোচ্চ ১০MB)
                <input id="cov-file" type="file" accept="image/*">
              </label>
              <p id="cov-upload-status" class="form-msg" style="margin:-6px 0 10px;"></p>
              <label>অথবা ছবির URL দিন
                <input id="cov-url" type="url" placeholder="https://example.com/cover.jpg">
              </label>
              <img id="cov-prev" src="${esc(getThumb(b))}" alt="" style="width:110px;height:150px;object-fit:cover;border-radius:8px;margin:8px auto 14px;">
            </div>
            <div class="modal-footer">
              <button type="button" id="cov-save" class="btn btn-full">খসড়ায় যোগ করুন</button>
            </div>
          `;
          const covSaveBtn = document.getElementById("cov-save");
          const covStatus = document.getElementById("cov-upload-status");
          const covUrlInput = document.getElementById("cov-url");
          document.getElementById("cov-close").addEventListener("click", () => dlg.close());
          document.getElementById("cov-file").addEventListener("change", async e => {
            const f = e.target.files[0];
            if (!f) return;
            covStatus.className = "form-msg";
            covStatus.textContent = "⏳ ছবি আপলোড হচ্ছে...";
            covSaveBtn.disabled = true;
            try {
              const secureUrl = await uploadToCloudinary(f, b.id);
              newUrl = secureUrl;
              covUrlInput.value = secureUrl;
              document.getElementById("cov-prev").src = secureUrl;
              covStatus.className = "form-msg ok";
              covStatus.textContent = "✓ ছবি আপলোড সম্পন্ন! (Cloudinary)";
            } catch (err) {
              covStatus.className = "form-msg err";
              covStatus.textContent = err.message || "আপলোড ব্যর্থ হয়েছে। আবার চেষ্টা করুন।";
            } finally {
              covSaveBtn.disabled = false;
            }
          });
          covUrlInput.addEventListener("input", e => {
            if (e.target.value.trim()) {
              newUrl = e.target.value.trim();
              document.getElementById("cov-prev").src = newUrl;
            }
          });
          covSaveBtn.addEventListener("click", () => {
            const finalUrl = newUrl || covUrlInput.value.trim();
            if (!finalUrl) return;
            draftCovers[b.id] = { blob: null, url: finalUrl };
            lastSavedMsg = "";
            dlg.close();
            renderDashboard();
          });
          dlg.showModal();
        });
      });

      listEl.querySelectorAll("[data-preview-id]").forEach(btn => {
        btn.addEventListener("click", () => {
          const b = books.find(x => x.id === btn.dataset.previewId);
          if (!b) return;
          let pUrl = b.previewUrl || "";
          let pType = b.previewType || inferPreviewType(pUrl);

          const renderPreviewArea = () => {
            if (!pUrl) {
              return `<p style="color:var(--muted);text-align:center;margin:12px 0;">এখনো কোনো সূচিপত্র / প্রিভিউ আপলোড করা হয়নি।</p>`;
            }
            if (pType === "pdf") {
              return `
                <div style="border:1px solid var(--border);border-radius:10px;overflow:hidden;margin-bottom:10px;">
                  <iframe src="${esc(pUrl)}" style="width:100%;height:260px;border:0;" title="সূচিপত্র PDF"></iframe>
                </div>
                <div style="text-align:center;">
                  <a href="${esc(pUrl)}" target="_blank" rel="noopener" class="btn btn-sm btn-yellow">নতুন ট্যাবে PDF দেখুন ↗</a>
                </div>
              `;
            }
            return `<img src="${esc(pUrl)}" alt="সূচিপত্র" style="width:100%;max-height:280px;object-fit:contain;border-radius:10px;border:1px solid var(--border);background:#f8fafc;">`;
          };

          dlg.innerHTML = `
            <div class="modal-head">
              <h2>সূচিপত্র / প্রিভিউ: ${esc(b.name)}</h2>
              <button type="button" class="modal-close" id="p-close" aria-label="বন্ধ করুন">✕</button>
            </div>
            <div class="modal-body">
              <div id="p-current-box" style="margin-bottom:14px;">${renderPreviewArea()}</div>
              <label>নতুন সূচিপত্র আপলোড করুন (PNG, JPG, WEBP বা PDF — সর্বোচ্চ ১৫MB)
                <input id="p-file" type="file" accept="image/png,image/jpeg,image/webp,application/pdf,.png,.jpg,.jpeg,.webp,.pdf">
              </label>
              <p id="p-status" class="form-msg" style="margin:-6px 0 10px;"></p>
              <label>অথবা সরাসরি প্রিভিউ URL দিন
                <input id="p-url" type="url" value="${esc(pUrl)}" placeholder="https://res.cloudinary.com/...">
              </label>
            </div>
            <div class="modal-footer" style="display:flex;gap:10px;flex-wrap:wrap;">
              ${pUrl ? `<button type="button" id="p-remove" class="btn btn-sm btn-danger">🗑 সূচিপত্র সরান</button>` : `<button type="button" id="p-remove" class="btn btn-sm btn-danger" style="display:none;">🗑 সূচিপত্র সরান</button>`}
              <button type="button" id="p-save" class="btn" style="flex:1;">খসড়ায় সংরক্ষণ করুন</button>
            </div>
          `;

          const pStatus = document.getElementById("p-status");
          const pUrlInp = document.getElementById("p-url");
          const pBox = document.getElementById("p-current-box");
          const pSave = document.getElementById("p-save");
          const pRem = document.getElementById("p-remove");

          document.getElementById("p-close").addEventListener("click", () => dlg.close());

          document.getElementById("p-file").addEventListener("change", async ev => {
            const f = ev.target.files[0];
            if (!f) return;
            pStatus.className = "form-msg";
            pStatus.textContent = "⏳ সূচিপত্র আপলোড হচ্ছে...";
            pSave.disabled = true;
            try {
              const out = await uploadPreviewToCloudinary(f, b.id);
              pUrl = out.secureUrl;
              pType = out.previewType;
              pUrlInp.value = pUrl;
              pBox.innerHTML = renderPreviewArea();
              pRem.style.display = "inline-flex";
              pStatus.className = "form-msg ok";
              pStatus.textContent = `✓ সূচিপত্র (${pType === "pdf" ? "PDF" : "ছবি"}) আপলোড সম্পন্ন!`;
            } catch (err) {
              pStatus.className = "form-msg err";
              pStatus.textContent = err.message || "আপলোড ব্যর্থ হয়েছে।";
            } finally {
              pSave.disabled = false;
            }
          });

          pUrlInp.addEventListener("input", () => {
            pUrl = pUrlInp.value.trim();
            pType = inferPreviewType(pUrl);
            pBox.innerHTML = renderPreviewArea();
            pRem.style.display = pUrl ? "inline-flex" : "none";
          });

          pRem.addEventListener("click", () => {
            pUrl = "";
            pType = "";
            pUrlInp.value = "";
            document.getElementById("p-file").value = "";
            pBox.innerHTML = renderPreviewArea();
            pRem.style.display = "none";
            pStatus.className = "form-msg";
            pStatus.textContent = "সূচিপত্র সরানো হয়েছে। নিচে সংরক্ষণ করুন।";
          });

          pSave.addEventListener("click", () => {
            const finalUrl = pUrlInp.value.trim();
            const finalType = finalUrl ? (pType || inferPreviewType(finalUrl)) : "";
            const addIdx = draftAdds.findIndex(x => x.id === b.id);
            if (addIdx !== -1) {
              draftAdds[addIdx] = { ...draftAdds[addIdx], previewUrl: finalUrl, previewType: finalType };
            } else {
              draftEdits[b.id] = {
                ...(draftEdits[b.id] || {
                  section: b.section,
                  name: b.name,
                  author: b.author,
                  pdf_link: b.pdf_link || "",
                  featured: Boolean(b.featured),
                  cover: b.cover || ""
                }),
                previewUrl: finalUrl,
                previewType: finalType
              };
            }
            lastSavedMsg = "";
            dlg.close();
            renderDashboard();
          });

          dlg.showModal();
        });
      });

      listEl.querySelectorAll("[data-view-id]").forEach(btn => {
        btn.addEventListener("click", () => {
          const b = books.find(x => x.id === btn.dataset.viewId);
          if (!b) return;
          dlg.innerHTML = `
            <div class="modal-head">
              <h2>${esc(b.name)}</h2>
              <button type="button" class="modal-close" id="view-close">✕</button>
            </div>
            <div class="modal-body" style="text-align:center;">
              <img src="${esc(getThumb(b))}" alt="" style="width:160px;height:220px;object-fit:cover;border-radius:10px;margin:0 auto 12px;">
              <p><strong>ক্যাটাগরি:</strong> ${esc(SECTIONS[b.section]?.name || b.section)}</p>
              <p><strong>লেখক:</strong> ${esc(b.author || "২০ টাকার লাইব্রেরি")}</p>
              <p><strong>মূল্য:</strong> ${esc(toBnDigits(getBookPrice(b)))} টাকা</p>
              ${b.pdf_link ? `<p><a href="${esc(b.pdf_link)}" target="_blank" rel="noopener" class="btn btn-sm">PDF লিংক খুলুন ↗</a></p>` : ""}
            </div>
          `;
          document.getElementById("view-close").addEventListener("click", () => dlg.close());
          dlg.showModal();
        });
      });
    }

    document.getElementById("admin-book-search").addEventListener("input", e => {
      bookSearch = e.target.value;
      renderAdminBooksList();
    });
    document.getElementById("admin-book-cat").addEventListener("change", e => {
      bookCatFilter = e.target.value;
      renderAdminBooksList();
    });
    renderAdminBooksList();

    // === Security & Password Tab Logic ===
    adminApp.querySelectorAll("[data-toggle-pw]").forEach(btn => {
      btn.addEventListener("click", () => {
        const inp = document.getElementById(btn.dataset.togglePw);
        if (!inp) return;
        inp.type = inp.type === "password" ? "text" : "password";
      });
    });

    const newPwInput = document.getElementById("sec-new-pw");
    const strengthFill = document.getElementById("pw-strength-fill");
    const strengthLabel = document.getElementById("pw-strength-label");
    if (newPwInput && strengthFill && strengthLabel) {
      newPwInput.addEventListener("input", () => {
        const val = newPwInput.value;
        let score = 0;
        if (val.length >= 8) score++;
        if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score++;
        if (/\d/.test(val)) score++;
        if (/[^A-Za-z0-9]/.test(val)) score++;

        if (!val) {
          strengthFill.style.width = "0%";
          strengthFill.className = "pw-strength-fill";
          strengthLabel.textContent = "পাসওয়ার্ডের শক্তি: —";
        } else if (val.length < 8 || score <= 1) {
          strengthFill.style.width = "33%";
          strengthFill.className = "pw-strength-fill weak";
          strengthLabel.textContent = "পাসওয়ার্ডের শক্তি: দুর্বল";
        } else if (score <= 2) {
          strengthFill.style.width = "66%";
          strengthFill.className = "pw-strength-fill medium";
          strengthLabel.textContent = "পাসওয়ার্ডের শক্তি: মাঝারি";
        } else {
          strengthFill.style.width = "100%";
          strengthFill.className = "pw-strength-fill strong";
          strengthLabel.textContent = "পাসওয়ার্ডের শক্তি: শক্তিশালী";
        }
      });
    }

    const changePassForm = document.getElementById("change-pass-form");
    if (changePassForm) {
      changePassForm.addEventListener("submit", async e => {
        e.preventDefault();
        const currentPassword = document.getElementById("sec-current-pw").value;
        const newPassword = document.getElementById("sec-new-pw").value;
        const confirmPassword = document.getElementById("sec-confirm-pw").value;
        const msgEl = document.getElementById("sec-msg");
        const subBtn = document.getElementById("sec-submit-btn");

        msgEl.textContent = "";
        if (newPassword.length < 8) {
          msgEl.className = "form-msg err";
          msgEl.textContent = "নতুন পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।";
          return;
        }
        if (newPassword !== confirmPassword) {
          msgEl.className = "form-msg err";
          msgEl.textContent = "নতুন পাসওয়ার্ড এবং নিশ্চিতকরণ পাসওয়ার্ড মেলেনি।";
          return;
        }

        subBtn.disabled = true;
        subBtn.textContent = "পরিবর্তন হচ্ছে...";
        try {
          const res = await fetch("/api/admin-change-password", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": "Bearer " + adminSessionToken
            },
            body: JSON.stringify({ currentPassword, newPassword, confirmPassword })
          });
          const data = await res.json().catch(() => ({}));
          if (res.ok && data.updated) {
            resetDraftState();
            setLoggedIn(false);
            loginNoticeMsg = data.message || "✅ পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে! নিরাপত্তার জন্য অনুগ্রহ করে নতুন পাসওয়ার্ড দিয়ে পুনরায় লগইন করুন।";
            renderLogin();
            return;
          }
          msgEl.className = "form-msg err";
          msgEl.textContent = data.error || "পাসওয়ার্ড পরিবর্তন করা যায়নি।";
        } catch {
          msgEl.className = "form-msg err";
          msgEl.textContent = "সার্ভারের সাথে সংযোগ করা যায়নি। আবার চেষ্টা করুন।";
        } finally {
          subBtn.disabled = false;
          subBtn.textContent = "পাসওয়ার্ড পরিবর্তন করুন";
        }
      });
    }
  }

  if (isLoggedIn()) {
    loadAndRender();
  } else {
    renderLogin();
  }
})();
