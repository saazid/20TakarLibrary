(function (global) {
  const { SECTIONS, store, esc } = global.LibraryApp;

  const ORDER_STEPS = [
    { key: "received", label: "গ্রহণ করা হয়েছে" },
    { key: "verifying", label: "পেমেন্ট যাচাই চলছে" },
    { key: "confirmed", label: "পেমেন্ট নিশ্চিত" },
    { key: "delivered", label: "ইমেইলে পাঠানো হয়েছে" }
  ];

  function normalizeOrderStatus(st) {
    const s = String(st || "received").trim().toLowerCase();
    if (s === "verifying") return "verifying";
    if (s === "confirmed" || s === "verified") return "confirmed";
    if (s === "delivered" || s === "done") return "delivered";
    if (s === "cancelled" || s === "canceled") return "cancelled";
    return "received";
  }

  function statusLabelBn(st) {
    const s = normalizeOrderStatus(st);
    if (s === "verifying") return "🔍 পেমেন্ট যাচাই চলছে";
    if (s === "confirmed") return "✓ পেমেন্ট নিশ্চিত";
    if (s === "delivered") return "✅ ইমেইলে পাঠানো হয়েছে";
    if (s === "cancelled") return "✕ বাতিল";
    return "⏳ গ্রহণ করা হয়েছে";
  }

  function statusBadgeClass(st) {
    const s = normalizeOrderStatus(st);
    if (s === "delivered") return "badge-done";
    if (s === "confirmed" || s === "verifying") return "badge-verified";
    if (s === "cancelled") return "badge-cancelled";
    return "badge-pending";
  }

  function renderNavbar(activeHrefPrefix = "") {
    const user = store.getCurrentUser();
    const profileLabel = user ? `👤 ${esc(user.name.split(" ")[0])}` : "লগইন / অ্যাকাউন্ট";
    const mobileProfileLabel = user ? `👤 ${esc(user.name)} (লগইন করা)` : "👤 লগইন / নতুন অ্যাকাউন্ট";
    return `
      <header class="navbar">
        <div class="container nav-inner">
          <a class="brand" href="index.html#home">
            <img src="assets/logo.jpg" alt="২০ টাকার লাইব্রেরি লোগো">
            <span>২০ টাকার লাইব্রেরি</span>
          </a>

          <nav class="nav-links" id="nav-links" aria-label="প্রধান মেনু">
            <a href="${activeHrefPrefix}#home">হোম</a>
            <a href="${activeHrefPrefix}#popular-books">জনপ্রিয় বই</a>
            <a href="${activeHrefPrefix}#categories">ক্যাটাগরি</a>
            <a href="orders.html">আমার অর্ডার</a>
            <a href="${activeHrefPrefix}#about">আমাদের সম্পর্কে</a>
            <a href="#contact">যোগাযোগ</a>
            <a href="${activeHrefPrefix}#profile" class="mobile-user-item" id="mobile-profile-link">${mobileProfileLabel}</a>
          </nav>

          <div class="nav-actions">
            <button class="btn-profile" id="nav-profile-btn" type="button">${profileLabel}</button>
            <button class="hamburger" id="hamburger-btn" type="button" aria-label="মেনু খুলুন" aria-expanded="false">☰</button>
          </div>
        </div>
      </header>
    `;
  }

  function renderFooter() {
    return `
      <footer class="site-footer" id="contact">
        <div class="container">
          <div class="footer-grid">
            <div>
              <div class="footer-brand">
                <img src="assets/logo.jpg" alt="২০ টাকার লাইব্রেরি">
                <span>২০ টাকার লাইব্রেরি</span>
              </div>
              <p class="footer-desc">পড়ুন, জানুন, বড় হন... জ্ঞানই শক্তি। বিজ্ঞান, প্রযুক্তি, ভূ-পরিবেশ, গবেষণা ও ক্যারিয়ার বিষয়ক বইয়ের PDF মাত্র ২০ টাকায়—সরাসরি আপনার Gmail-এ।</p>
              <div class="social-row">
                <a class="social-btn" href="https://www.facebook.com/20TakarLibrary/" target="_blank" rel="noopener" aria-label="Facebook">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12z"/></svg>
                </a>
                <a class="social-btn" href="https://wa.me/8801603012448" target="_blank" rel="noopener" aria-label="WhatsApp">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12.04 2a9.93 9.93 0 0 0-8.46 15.16L2 22l4.97-1.54A9.94 9.94 0 1 0 12.04 2zm5.8 14.07c-.24.68-1.42 1.3-1.97 1.38-.52.08-1.18.11-1.91-.12-.44-.14-1-.33-1.72-.64-3.03-1.31-5-4.38-5.15-4.58-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.52.28-.3.61-.38.81-.38h.58c.19 0 .44-.07.69.53.25.6.86 2.1.94 2.25.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.31.4-.45.54-.15.15-.3.31-.13.61.18.3.78 1.29 1.68 2.09 1.16 1.03 2.14 1.35 2.44 1.5.3.15.48.13.66-.08.18-.2.76-.88.96-1.18.2-.3.4-.25.68-.15.28.1 1.76.83 2.06.98.3.15.5.23.58.35.08.13.08.73-.16 1.41z"/></svg>
                </a>
                <a class="social-btn" href="mailto:20takarlibrary@gmail.com" aria-label="Gmail / Email">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 4-8 5-8-5V6l8 5 8-5v2z"/></svg>
                </a>
              </div>
            </div>

            <div>
              <h4>ক্যাটাগরি ও লিংক</h4>
              <ul class="footer-links">
                ${Object.values(SECTIONS).map(s => `<li><a href="${esc(s.page)}">${esc(s.name)}</a></li>`).join("")}
                <li><a href="orders.html">আমার অর্ডার</a></li>
                <li><a href="admin.html">অ্যাডমিন প্যানেল</a></li>
              </ul>
            </div>

            <div>
              <h4>যোগাযোগ</h4>
              <ul class="footer-links">
                <li><a href="https://wa.me/8801603012448" target="_blank" rel="noopener">WhatsApp: +880 1603-012448</a></li>
                <li><a href="mailto:20takarlibrary@gmail.com">Email: 20takarlibrary@gmail.com</a></li>
                <li><a href="https://www.facebook.com/20TakarLibrary/" target="_blank" rel="noopener">Facebook: /20TakarLibrary</a></li>
                <li>bKash / Nagad (Send Money): 01603012448</li>
              </ul>
            </div>
          </div>

          <div class="footer-bottom">
            <span>© ২০২৬ ২০ টাকার লাইব্রেরি — সর্বস্বত্ব সংরক্ষিত</span>
            <span>পড়ুন, জানুন, বড় হন...</span>
          </div>
        </div>
      </footer>
    `;
  }

  function bindNavbarEvents(onAuthSuccess) {
    const navLinks = document.getElementById("nav-links");
    const hamburgerBtn = document.getElementById("hamburger-btn");
    const navProfileBtn = document.getElementById("nav-profile-btn");
    const mobileProfileLink = document.getElementById("mobile-profile-link");

    if (navLinks && hamburgerBtn) {
      hamburgerBtn.addEventListener("click", () => {
        const isOpen = navLinks.classList.toggle("open");
        hamburgerBtn.setAttribute("aria-expanded", String(isOpen));
      });

      navLinks.querySelectorAll("a").forEach(a => {
        a.addEventListener("click", () => {
          navLinks.classList.remove("open");
          hamburgerBtn.setAttribute("aria-expanded", "false");
        });
      });
    }

    const handleProfileClick = e => {
      const user = store.getCurrentUser();
      if (user) {
        const sec = document.getElementById("profile");
        if (sec) {
          e.preventDefault();
          sec.scrollIntoView({ behavior: "smooth" });
        } else {
          location.href = "orders.html";
        }
      } else {
        e.preventDefault();
        openAuthModal(onAuthSuccess);
      }
    };

    if (navProfileBtn) navProfileBtn.addEventListener("click", handleProfileClick);
    if (mobileProfileLink) mobileProfileLink.addEventListener("click", handleProfileClick);
  }

  function bindModalViewportLock(dlg) {
    if (!dlg) return;
    if (typeof dlg._cleanupViewportLock === "function") {
      dlg._cleanupViewportLock();
    }

    const html = document.documentElement;
    const body = document.body;
    html.classList.add("modal-open");
    body.classList.add("modal-open");

    const syncViewport = () => {
      if (!dlg.open) return;
      const vv = window.visualViewport;
      if (vv) {
        const avail = Math.max(240, Math.floor(vv.height - 24));
        const maxH = Math.min(avail, Math.floor(window.innerHeight * 0.88) || avail);
        dlg.style.maxHeight = (vv.height < window.innerHeight - 60 ? avail : maxH) + "px";
        dlg.style.marginTop = Math.max(12, Math.floor(vv.offsetTop + 12)) + "px";
        dlg.style.marginBottom = "auto";
        if (vv.height >= window.innerHeight - 60) {
          dlg.style.marginTop = "auto";
          dlg.style.marginBottom = "auto";
        }
      } else {
        dlg.style.maxHeight = "88dvh";
        dlg.style.marginTop = "auto";
        dlg.style.marginBottom = "auto";
      }
    };

    const onFocusIn = e => {
      const target = e.target;
      if (!target || !target.closest || !target.closest(".modal-body")) return;
      if (target.matches("input, select, textarea")) {
        setTimeout(() => {
          if (!dlg.open) return;
          syncViewport();
          try {
            target.scrollIntoView({ block: "nearest", behavior: "smooth" });
          } catch {}
        }, 220);
      }
    };

    const onClose = () => {
      if (typeof dlg._cleanupViewportLock === "function") {
        dlg._cleanupViewportLock();
      }
    };

    dlg._cleanupViewportLock = () => {
      html.classList.remove("modal-open");
      body.classList.remove("modal-open");
      dlg.style.maxHeight = "";
      dlg.style.marginTop = "";
      dlg.style.marginBottom = "";
      if (window.visualViewport) {
        window.visualViewport.removeEventListener("resize", syncViewport);
        window.visualViewport.removeEventListener("scroll", syncViewport);
      }
      dlg.removeEventListener("focusin", onFocusIn);
      dlg.removeEventListener("close", onClose);
      dlg._cleanupViewportLock = null;
    };

    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", syncViewport);
      window.visualViewport.addEventListener("scroll", syncViewport);
    }
    dlg.addEventListener("focusin", onFocusIn);
    dlg.addEventListener("close", onClose);
    syncViewport();
  }

  function openAuthModal(onAuthSuccess, noticeText) {
    const dlg = document.getElementById("dlg");
    if (!dlg) return;

    dlg.innerHTML = `
      <div class="modal-head auth-modal-head">
        <h2>🔐 পাঠক অ্যাকাউন্ট</h2>
        <button type="button" class="modal-close" id="auth-close" aria-label="বন্ধ করুন">✕</button>
      </div>
      <div class="modal-body auth-modal-body">
        ${noticeText ? `<div class="auth-notice-banner">${esc(noticeText)}</div>` : ""}
        <div class="auth-tabs" role="tablist">
          <button type="button" class="auth-tab active" id="tab-login">লগইন</button>
          <button type="button" class="auth-tab" id="tab-register">নতুন অ্যাকাউন্ট</button>
        </div>

        <form id="modal-login-form" class="auth-form">
          <p class="auth-sub">বই অর্ডার করতে ও আপনার অর্ডারের লাইভ স্ট্যাটাস দেখতে লগইন করুন।</p>
          <label>📧 ইমেইল / Gmail <span class="req-star" aria-hidden="true">*</span>
            <input id="m-login-email" type="email" required placeholder="yourname@gmail.com">
          </label>
          <label>🔑 পাসওয়ার্ড <span class="req-star" aria-hidden="true">*</span>
            <input id="m-login-pass" type="password" required placeholder="আপনার পাসওয়ার্ড">
          </label>
          <p id="m-login-msg" class="form-msg"></p>
        </form>

        <form id="modal-reg-form" class="auth-form" style="display:none;">
          <label>👤 আপনার পূর্ণ নাম <span class="req-star" aria-hidden="true">*</span>
            <input id="m-reg-name" required maxlength="80" placeholder="যেমন: তানভীর আহমেদ">
          </label>
          <label>📧 Gmail ঠিকানা (যেখানে বইয়ের অ্যাক্সেস পাবেন) <span class="req-star" aria-hidden="true">*</span>
            <input id="m-reg-email" type="email" required placeholder="yourname@gmail.com">
          </label>
          <label>📱 ফোন নম্বর <span class="opt-tag">(ঐচ্ছিক)</span>
            <input id="m-reg-phone" type="tel" maxlength="20" placeholder="01XXXXXXXXX">
          </label>
          <label>🔑 পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর) <span class="req-star" aria-hidden="true">*</span>
            <input id="m-reg-pass" type="password" required minlength="6" placeholder="কমপক্ষে ৬ অক্ষর">
          </label>
          <p id="m-reg-msg" class="form-msg"></p>
        </form>
      </div>
      <div class="modal-footer" id="auth-modal-footer">
        <button type="submit" form="modal-login-form" id="auth-submit-btn" class="btn btn-yellow btn-full">লগইন করুন</button>
      </div>
    `;

    document.getElementById("auth-close").addEventListener("click", () => dlg.close());

    const tabLogin = document.getElementById("tab-login");
    const tabReg = document.getElementById("tab-register");
    const fLogin = document.getElementById("modal-login-form");
    const fReg = document.getElementById("modal-reg-form");
    const authSubmitBtn = document.getElementById("auth-submit-btn");

    function setTab(which) {
      tabLogin.classList.toggle("active", which === "login");
      tabReg.classList.toggle("active", which === "reg");
      fLogin.style.display = which === "login" ? "block" : "none";
      fReg.style.display = which === "reg" ? "block" : "none";
      if (which === "login") {
        authSubmitBtn.setAttribute("form", "modal-login-form");
        authSubmitBtn.className = "btn btn-yellow btn-full";
        authSubmitBtn.textContent = "লগইন করুন";
      } else {
        authSubmitBtn.setAttribute("form", "modal-reg-form");
        authSubmitBtn.className = "btn btn-full";
        authSubmitBtn.textContent = "অ্যাকাউন্ট তৈরি করুন";
      }
    }

    tabLogin.addEventListener("click", () => setTab("login"));
    tabReg.addEventListener("click", () => setTab("reg"));

    fLogin.addEventListener("submit", async e => {
      e.preventDefault();
      const msg = document.getElementById("m-login-msg");
      msg.textContent = "";
      authSubmitBtn.disabled = true;
      authSubmitBtn.textContent = "লগইন হচ্ছে...";
      try {
        await store.loginUser(
          document.getElementById("m-login-email").value.trim(),
          document.getElementById("m-login-pass").value
        );
        dlg.close();
        if (typeof onAuthSuccess === "function") onAuthSuccess();
      } catch (err) {
        msg.className = "form-msg err";
        msg.textContent = err.message;
      } finally {
        authSubmitBtn.disabled = false;
        if (tabLogin.classList.contains("active")) authSubmitBtn.textContent = "লগইন করুন";
      }
    });

    fReg.addEventListener("submit", async e => {
      e.preventDefault();
      const msg = document.getElementById("m-reg-msg");
      msg.textContent = "";
      authSubmitBtn.disabled = true;
      authSubmitBtn.textContent = "তৈরি হচ্ছে...";
      try {
        await store.registerUser({
          name: document.getElementById("m-reg-name").value.trim(),
          email: document.getElementById("m-reg-email").value.trim(),
          phone: document.getElementById("m-reg-phone").value.trim(),
          password: document.getElementById("m-reg-pass").value
        });
        dlg.close();
        if (typeof onAuthSuccess === "function") onAuthSuccess();
      } catch (err) {
        msg.className = "form-msg err";
        msg.textContent = err.message;
      } finally {
        authSubmitBtn.disabled = false;
        if (tabReg.classList.contains("active")) authSubmitBtn.textContent = "অ্যাকাউন্ট তৈরি করুন";
      }
    });

    dlg.showModal();
    bindModalViewportLock(dlg);
  }

  const SECTION_GRADIENTS = {
    science: ["#1d4ed8", "#1e3a8a"],
    technology: ["#4f46e5", "#312e81"],
    "geo-environment": ["#047857", "#064e3b"],
    research: ["#6d28d9", "#4c1d95"],
    career: ["#b45309", "#78350f"]
  };

  function getBookCover(b) {
    if (b.cover) return b.cover;
    const [bg1, bg2] = SECTION_GRADIENTS[b.section] || ["#4f46e5", "#17175c"];
    return global.LibraryApp.makeCoverSvg(b.name, b.author || "লেখক", bg1, bg2);
  }

  function safeUrl(u) {
    const s = String(u || "").trim();
    if (/^(https?:\/\/|data:image\/|assets\/)/i.test(s)) {
      return s.replace(/["'<>]/g, "");
    }
    return "assets/logo.jpg";
  }

  function renderBookCard(b) {
    const catName = SECTIONS[b.section]?.name || b.section;
    const coverSrc = getBookCover(b);
    return `
      <article class="book-card">
        <div class="book-cover-wrap">
          <img src="${safeUrl(coverSrc)}" alt="${esc(b.name)}" loading="lazy">
          <span class="book-price-badge">২০ টাকা</span>
          <span class="book-bottom-badge">PDF মাত্র ২০ টাকা</span>
        </div>
        <div class="book-body">
          <span class="book-cat">${esc(catName)}</span>
          <h3 class="book-title">${esc(b.name)}</h3>
          <p class="book-author">${esc(b.author || "")}</p>
          <div class="book-footer">
            <span class="book-price">৳২০ <small>PDF</small></span>
            <button type="button" class="btn btn-sm" data-buy-id="${esc(b.id)}">Buy PDF</button>
          </div>
        </div>
      </article>
    `;
  }

  function openBuyModal(book, onOrderSuccess, onAuthNeeded) {
    const user = store.getCurrentUser();
    if (!user) {
      openAuthModal(() => {
        if (typeof onAuthNeeded === "function") onAuthNeeded();
        openBuyModal(book, onOrderSuccess, onAuthNeeded);
      }, "অর্ডার করার আগে অনুগ্রহ করে লগইন করুন বা নতুন অ্যাকাউন্ট তৈরি করুন।");
      return;
    }

    const dlg = document.getElementById("dlg");
    if (!dlg) return;
    let selectedMethod = "bkash";

    dlg.innerHTML = `
      <div class="modal-head">
        <h2>Buy PDF — মাত্র ২০ টাকা</h2>
        <button type="button" class="modal-close" id="dlg-close" aria-label="বন্ধ করুন">✕</button>
      </div>
      <div class="modal-body">
        <div class="modal-book-summary">
          <img src="${safeUrl(getBookCover(book))}" alt="">
          <div>
            <strong>${esc(book.name)}</strong>
            <div class="modal-book-author">লেখক: ${esc(book.author || "")}</div>
            <div class="modal-book-cat">${esc(SECTIONS[book.section]?.name || "")}</div>
            <div class="modal-book-price">মূল্য: ২০ টাকা (PDF)</div>
          </div>
        </div>

        <form id="buy-form" novalidate>
          <label>আপনার পূর্ণ নাম <span class="req-star" aria-hidden="true">*</span>
            <input id="buy-name" required aria-required="true" maxlength="80" value="${esc(user.name || "")}" placeholder="আপনার নাম লিখুন">
          </label>
          <label>Gmail ঠিকানা (লগইন অ্যাকাউন্ট অনুযায়ী) <span class="req-star" aria-hidden="true">*</span>
            <input id="buy-gmail" type="email" required readonly value="${esc(user.email || "")}" style="background:#f8fafc;color:#475569;">
          </label>
          <label>ফোন নম্বর <span class="opt-tag">(ঐচ্ছিক)</span>
            <input id="buy-phone" type="tel" maxlength="20" value="${esc(user.phone || "")}" placeholder="01XXXXXXXXX">
          </label>

          <div class="pay-label">পেমেন্ট মাধ্যম নির্বাচন করুন <span class="req-star" aria-hidden="true">*</span></div>
          <div class="pay-methods">
            <label class="pay-option selected-bkash" id="opt-bkash">
              <input type="radio" name="pay_method" value="bkash" required checked>
              <img src="assets/bkash.png" alt="bKash" class="pay-logo">
              <div class="pay-wordmark">
                <strong class="bkash-text">bKash</strong>
                <small>Send Money</small>
              </div>
            </label>
            <label class="pay-option" id="opt-nagad">
              <input type="radio" name="pay_method" value="nagad" required>
              <img src="assets/nagad.png" alt="Nagad" class="pay-logo">
              <div class="pay-wordmark">
                <strong class="nagad-text">Nagad</strong>
                <small>Send Money</small>
              </div>
            </label>
          </div>

          <div class="pay-instructions">
            <div class="pay-inst-title">পেমেন্ট নির্দেশনা (<span id="method-label">bKash</span>):</div>
            <div class="pay-inst-sub">নিচের নম্বরে <strong>২০ টাকা Send Money</strong> করুন (bKash ও Nagad একই নম্বর):</div>
            <div class="copy-row">
              <strong>01603012448</strong>
              <button type="button" id="copy-num-btn" class="btn btn-sm btn-yellow">নম্বর কপি করুন</button>
            </div>
          </div>

          <label>ট্রানজ্যাকশন আইডি (TrxID) <span class="req-star" aria-hidden="true">*</span>
            <input id="buy-trx" required aria-required="true" maxlength="60" placeholder="যেমন: 9K7A2X5M1Q" autocomplete="off">
          </label>
        </form>
      </div>
      <div class="modal-footer" id="buy-modal-footer">
        <p id="buy-err" class="form-msg"></p>
        <button type="submit" form="buy-form" id="buy-submit-btn" class="btn btn-full" disabled aria-disabled="true">অর্ডার কনফার্ম করুন</button>
      </div>
    `;

    document.getElementById("dlg-close").addEventListener("click", () => dlg.close());

    const nameInput = document.getElementById("buy-name");
    const gmailInput = document.getElementById("buy-gmail");
    const trxInput = document.getElementById("buy-trx");
    const errEl = document.getElementById("buy-err");
    const submitBtn = document.getElementById("buy-submit-btn");
    const optBkash = document.getElementById("opt-bkash");
    const optNagad = document.getElementById("opt-nagad");
    const methodLabel = document.getElementById("method-label");
    const payRadios = Array.from(dlg.querySelectorAll('input[name="pay_method"]'));
    const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    function getCheckedPayMethod() {
      const checked = payRadios.find(r => r.checked);
      return checked && (checked.value === "bkash" || checked.value === "nagad") ? checked.value : "";
    }

    function isOrderFormValid() {
      const name = (nameInput.value || "").trim();
      const gmail = (gmailInput.value || "").trim();
      const method = getCheckedPayMethod();
      const trxId = (trxInput.value || "").trim();
      return name.length >= 2 && EMAIL_RX.test(gmail) && Boolean(method) && trxId.length >= 4;
    }

    function updateOrderSubmitState() {
      const valid = isOrderFormValid();
      if (submitBtn && submitBtn.textContent !== "অর্ডার জমা হচ্ছে...") {
        submitBtn.disabled = !valid;
        submitBtn.setAttribute("aria-disabled", String(!valid));
      }
      if (valid && errEl && errEl.classList.contains("err")) {
        errEl.textContent = "";
        errEl.className = "form-msg";
      }
    }

    payRadios.forEach(radio => {
      radio.addEventListener("change", () => {
        selectedMethod = getCheckedPayMethod() || selectedMethod;
        optBkash.classList.toggle("selected-bkash", selectedMethod === "bkash");
        optNagad.classList.toggle("selected-nagad", selectedMethod === "nagad");
        methodLabel.textContent = selectedMethod === "bkash" ? "bKash" : "Nagad";
        updateOrderSubmitState();
      });
    });

    [nameInput, trxInput].forEach(el => {
      el.addEventListener("input", updateOrderSubmitState);
      el.addEventListener("change", updateOrderSubmitState);
    });
    updateOrderSubmitState();

    const copyBtn = document.getElementById("copy-num-btn");
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText("01603012448");
        copyBtn.textContent = "✓ কপি হয়েছে!";
        setTimeout(() => (copyBtn.textContent = "নম্বর কপি করুন"), 2000);
      } catch {
        copyBtn.textContent = "01603012448";
      }
    });

    document.getElementById("buy-form").addEventListener("submit", async ev => {
      ev.preventDefault();
      const name = (nameInput.value || "").trim();
      const phone = (document.getElementById("buy-phone")?.value || "").trim();
      const method = getCheckedPayMethod();
      const trxId = (trxInput.value || "").trim();

      errEl.textContent = "";
      errEl.className = "form-msg";
      if (!name || name.length < 2) {
        errEl.className = "form-msg err";
        errEl.textContent = "অনুগ্রহ করে আপনার সঠিক নাম লিখুন।";
        nameInput.focus();
        updateOrderSubmitState();
        return;
      }
      if (!method) {
        errEl.className = "form-msg err";
        errEl.textContent = "অনুগ্রহ করে পেমেন্ট মাধ্যম (bKash বা Nagad) নির্বাচন করুন।";
        updateOrderSubmitState();
        return;
      }
      if (!trxId || trxId.length < 4) {
        errEl.className = "form-msg err";
        errEl.textContent = "অনুগ্রহ করে সঠিক ট্রানজ্যাকশন আইডি (TrxID) লিখুন।";
        trxInput.focus();
        updateOrderSubmitState();
        return;
      }
      selectedMethod = method;

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.setAttribute("aria-disabled", "true");
        submitBtn.textContent = "অর্ডার জমা হচ্ছে...";
      }

      try {
        await store.addReq({
          bookId: book.id,
          bookTitle: book.name,
          buyerName: name,
          phone,
          trxId,
          paymentMethod: selectedMethod
        });
        if (typeof onOrderSuccess === "function") onOrderSuccess();

        dlg.querySelector(".modal-body").innerHTML = `
          <div class="order-success-box">
            <div class="success-icon">✅</div>
            <h3>আপনার অর্ডারটি গ্রহণ করা হয়েছে!</h3>
            <p>বই: <strong>${esc(book.name)}</strong><br>মাধ্যম: <strong>${selectedMethod === "bkash" ? "bKash" : "Nagad"}</strong> (${esc(trxId)})</p>
            <div class="success-note">
              পেমেন্ট যাচাই হওয়ার পর আপনার <strong>${esc(user.email)}</strong> ঠিকানায় PDF পাঠানো হবে। <strong>“আমার অর্ডার”</strong> পাতায় লাইভ স্ট্যাটাস দেখতে পারবেন।
            </div>
          </div>
        `;
        const footer = document.getElementById("buy-modal-footer");
        if (footer) {
          footer.innerHTML = `<a href="orders.html" class="btn btn-yellow btn-full">আমার অর্ডার দেখুন →</a>`;
        }
      } catch (err) {
        if (submitBtn) {
          submitBtn.textContent = "অর্ডার কনফার্ম করুন";
          updateOrderSubmitState();
        }
        errEl.className = "form-msg err";
        errEl.textContent = err.message || "অর্ডার পাঠানো যায়নি। আবার চেষ্টা করুন।";
      }
    });

    dlg.showModal();
    bindModalViewportLock(dlg);
  }

  function renderOrderTrackerCard(order, book) {
    const st = normalizeOrderStatus(order.status);
    const title = order.bookTitle || (book ? book.name : "বই");
    const methodLabel = (order.paymentMethod || order.payment_method || "bkash").toLowerCase() === "nagad" ? "Nagad" : "bKash";
    const orderCreated = order.createdAt || order.created_at || "";
    const dateStr = orderCreated ? new Date(orderCreated).toLocaleString("bn-BD") : "-";
    const orderTrx = order.trxId || order.trx_id || "N/A";
    const price = order.amount || 20;

    const currentStepIdx = ORDER_STEPS.findIndex(s => s.key === st);

    return `
      <article class="order-track-card">
        <div class="order-track-head">
          <div>
            <h4>${esc(title)}</h4>
            <div class="order-track-meta">
              <span><strong>মূল্য:</strong> ${esc(String(price))} টাকা</span>
              <span><strong>পেমেন্ট:</strong> ${esc(methodLabel)} • <strong>TrxID:</strong> ${esc(orderTrx)}</span>
              <span><strong>তারিখ:</strong> ${esc(dateStr)}</span>
            </div>
          </div>
          <span class="${statusBadgeClass(st)}">${statusLabelBn(st)}</span>
        </div>

        ${st === "cancelled" ? `
          <div class="order-cancel-box">
            <strong>✕ অর্ডার বাতিল করা হয়েছে</strong>
            ${order.cancelReason ? `<p style="margin:4px 0 0;">কারণ: ${esc(order.cancelReason)}</p>` : ""}
          </div>
        ` : `
          <div class="order-timeline-4" aria-label="অর্ডারের ধাপসমূহ">
            ${ORDER_STEPS.map((step, idx) => {
              const done = currentStepIdx >= idx;
              const active = currentStepIdx === idx;
              return `
                <div class="t4-step ${done ? "done" : ""} ${active ? "active" : ""}">
                  <div class="t4-dot">${done ? "✓" : idx + 1}</div>
                  <div class="t4-label">${esc(step.label)}</div>
                </div>
              `;
            }).join("")}
          </div>
        `}
      </article>
    `;
  }

  global.LibraryUI = {
    renderNavbar,
    renderFooter,
    bindNavbarEvents,
    openAuthModal,
    renderBookCard,
    openBuyModal,
    renderOrderTrackerCard,
    normalizeOrderStatus,
    statusLabelBn,
    statusBadgeClass
  };
})(window);
