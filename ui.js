(function (global) {
  const { SECTIONS, store, esc, getBookPrice, toBnDigits } = global.LibraryApp;

  function renderNavbar(activeHrefPrefix = "") {
    const user = store.getCurrentUser();
    const profileLabel = user ? `👤 ${esc(user.name.split(" ")[0])}` : "অ্যাকাউন্ট / লগইন";
    const mobileProfileLabel = user ? `👤 ${esc(user.name)} (পাঠক অ্যাকাউন্ট)` : "👤 অ্যাকাউন্ট খুলুন / লগইন করুন";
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
              <h4>ক্যাটাগরি সমূহ</h4>
              <ul class="footer-links">
                ${Object.values(SECTIONS).map(s => `<li><a href="${esc(s.page)}">${esc(s.name)}</a></li>`).join("")}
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
          location.href = "index.html#profile";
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

  function openAuthModal(onAuthSuccess) {
    const dlg = document.getElementById("dlg");
    if (!dlg) return;
    dlg.classList.remove("modal-preview");

    dlg.innerHTML = `
      <div class="modal-head auth-modal-head">
        <h2>🔐 পাঠক অ্যাকাউন্ট</h2>
        <button type="button" class="modal-close" id="auth-close" aria-label="বন্ধ করুন">✕</button>
      </div>
      <div class="modal-body auth-modal-body">
        <div class="auth-tabs" role="tablist">
          <button type="button" class="auth-tab active" id="tab-login">লগইন</button>
          <button type="button" class="auth-tab" id="tab-register">নতুন অ্যাকাউন্ট খুলুন</button>
          <button type="button" class="auth-tab" id="tab-guest">অর্ডার ট্র্যাক</button>
        </div>

        <form id="modal-login-form" class="auth-form">
          <p class="auth-sub">আপনার কেনা সব PDF বই ও ৬–১২ ঘণ্টার অর্ডার স্ট্যাটাস দেখতে লগইন করুন।</p>
          <label>📧 Gmail / ইমেইল
            <input id="m-login-email" type="email" required placeholder="yourname@gmail.com">
          </label>
          <label>🔑 পাসওয়ার্ড
            <input id="m-login-pass" type="password" required placeholder="আপনার পাসওয়ার্ড">
          </label>
          <p id="m-login-msg" class="form-msg"></p>
        </form>

        <form id="modal-reg-form" class="auth-form" style="display:none;">
          <label>👤 আপনার পূর্ণ নাম
            <input id="m-reg-name" required maxlength="80" placeholder="যেমন: তানভীর আহমেদ">
          </label>
          <label>📧 Gmail ঠিকানা (PDF কেনার সময় যেটি ব্যবহার করেন)
            <input id="m-reg-email" type="email" required placeholder="yourname@gmail.com">
          </label>
          <label>📱 ফোন নম্বর
            <input id="m-reg-phone" type="tel" required placeholder="01XXXXXXXXX">
          </label>
          <label>🔑 পাসওয়ার্ড
            <input id="m-reg-pass" type="password" required minlength="4" placeholder="কমপক্ষে ৪ অক্ষর">
          </label>
          <p id="m-reg-msg" class="form-msg"></p>
        </form>

        <form id="modal-guest-form" class="auth-form" style="display:none;">
          <p class="auth-sub">অ্যাকাউন্ট না থাকলে আপনার Gmail ও Transaction ID (TrxID) দিয়ে অর্ডার স্ট্যাটাস দেখুন।</p>
          <label>📧 Gmail ঠিকানা
            <input id="m-gt-gmail" type="email" required placeholder="yourname@gmail.com">
          </label>
          <label>🧾 Transaction ID (TrxID)
            <input id="m-gt-trx" required placeholder="যেমন: 9K7A2X5M1Q">
          </label>
          <div id="m-gt-result" style="margin-top:12px;"></div>
        </form>
      </div>
      <div class="modal-footer" id="auth-modal-footer">
        <button type="submit" form="modal-login-form" id="auth-submit-btn" class="btn btn-yellow btn-full">লগইন করুন</button>
      </div>
    `;

    document.getElementById("auth-close").addEventListener("click", () => dlg.close());

    const tabLogin = document.getElementById("tab-login");
    const tabReg = document.getElementById("tab-register");
    const tabGuest = document.getElementById("tab-guest");
    const fLogin = document.getElementById("modal-login-form");
    const fReg = document.getElementById("modal-reg-form");
    const fGuest = document.getElementById("modal-guest-form");
    const authSubmitBtn = document.getElementById("auth-submit-btn");

    function setTab(which) {
      tabLogin.classList.toggle("active", which === "login");
      tabReg.classList.toggle("active", which === "reg");
      tabGuest.classList.toggle("active", which === "guest");
      fLogin.style.display = which === "login" ? "block" : "none";
      fReg.style.display = which === "reg" ? "block" : "none";
      fGuest.style.display = which === "guest" ? "block" : "none";
      if (which === "login") {
        authSubmitBtn.setAttribute("form", "modal-login-form");
        authSubmitBtn.className = "btn btn-yellow btn-full";
        authSubmitBtn.textContent = "লগইন করুন";
      } else if (which === "reg") {
        authSubmitBtn.setAttribute("form", "modal-reg-form");
        authSubmitBtn.className = "btn btn-full";
        authSubmitBtn.textContent = "অ্যাকাউন্ট তৈরি করুন";
      } else {
        authSubmitBtn.setAttribute("form", "modal-guest-form");
        authSubmitBtn.className = "btn btn-full";
        authSubmitBtn.textContent = "অর্ডার খুঁজুন";
      }
    }

    tabLogin.addEventListener("click", () => setTab("login"));
    tabReg.addEventListener("click", () => setTab("reg"));
    tabGuest.addEventListener("click", () => setTab("guest"));

    fLogin.addEventListener("submit", e => {
      e.preventDefault();
      const msg = document.getElementById("m-login-msg");
      try {
        store.loginUser(
          document.getElementById("m-login-email").value.trim(),
          document.getElementById("m-login-pass").value
        );
        dlg.close();
        if (typeof onAuthSuccess === "function") onAuthSuccess();
      } catch (err) {
        msg.className = "form-msg err";
        msg.textContent = err.message;
      }
    });

    fReg.addEventListener("submit", e => {
      e.preventDefault();
      const msg = document.getElementById("m-reg-msg");
      try {
        store.registerUser({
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
      }
    });

    fGuest.addEventListener("submit", async e => {
      e.preventDefault();
      const resBox = document.getElementById("m-gt-result");
      const matches = await store.findOrder(
        document.getElementById("m-gt-gmail").value,
        document.getElementById("m-gt-trx").value
      );
      if (!matches.length) {
        resBox.innerHTML = `<p class="form-msg err">এই Gmail এবং TrxID-এর কোনো অর্ডার পাওয়া যায়নি।</p>`;
        return;
      }
      const books = await store.books();
      resBox.innerHTML = matches.map(o => renderOrderTrackerCard(o, books.find(b => b.id === o.book_id))).join("");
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
    const [bg1, bg2] = SECTION_GRADIENTS[b.section] || ["#5b1fb5", "#17175c"];
    return global.LibraryApp.makeCoverSvg(b.name, b.author || "২০ টাকার লাইব্রেরি", bg1, bg2);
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
    const hasPreview = Boolean(b.previewUrl);
    const priceBn = toBnDigits(getBookPrice(b));
    return `
      <article class="book-card">
        <div class="book-cover-wrap">
          <img src="${safeUrl(coverSrc)}" alt="${esc(b.name)}" loading="lazy">
          <span class="book-price-badge">${esc(priceBn)} টাকা</span>
          <span class="book-bottom-badge">PDF মাত্র ${esc(priceBn)} টাকা</span>
        </div>
        <div class="book-body">
          <span class="book-cat">${esc(catName)}</span>
          <h3 class="book-title">${esc(b.name)}</h3>
          <p class="book-author">${esc(b.author || "২০ টাকার লাইব্রেরি")}</p>
          <div class="book-footer">
            <span class="book-price">৳${esc(priceBn)} <small>PDF</small></span>
            <div class="book-card-actions">
              <button type="button" class="btn btn-sm btn-preview ${hasPreview ? "" : "btn-preview-empty"}" data-preview-id="${esc(b.id)}">📖 প্রিভিউ দেখুন</button>
              <button type="button" class="btn btn-sm" data-buy-id="${esc(b.id)}">Buy PDF</button>
            </div>
          </div>
        </div>
      </article>
    `;
  }

  function openPreviewModal(book) {
    const dlg = document.getElementById("dlg");
    if (!dlg || !book) return;

    dlg.classList.add("modal-preview");
    const unlockScroll = () => {
      document.documentElement.classList.remove("modal-open");
      document.body.classList.remove("modal-open");
      dlg.classList.remove("modal-preview");
    };
    dlg.addEventListener("close", unlockScroll, { once: true });

    const rawUrl = String(book.previewUrl || "").trim();
    const previewSrc = rawUrl ? safeUrl(rawUrl) : "";
    const isValidHttp = /^https?:\/\//i.test(previewSrc);
    const isPdf = isValidHttp && (
      book.previewType === "pdf" ||
      /\.pdf(\?|#|$)/i.test(previewSrc) ||
      /\/raw\/upload\//i.test(previewSrc)
    );

    let zoomPct = 100;

    dlg.innerHTML = `
      <div class="modal-head preview-modal-head">
        <div class="preview-head-title">
          <h2>${esc(book.name)}</h2>
          <span class="preview-sub-label">সূচিপত্র / প্রিভিউ</span>
        </div>
        <button type="button" class="modal-close preview-close-btn" id="preview-dlg-close" aria-label="বন্ধ করুন">✕</button>
      </div>
      ${isValidHttp && !isPdf ? `
        <div class="preview-toolbar">
          <button type="button" class="btn btn-sm preview-zoom-btn" id="preview-zoom-out" aria-label="ছোট করুন">− জুম</button>
          <span id="preview-zoom-label" class="preview-zoom-label">100%</span>
          <button type="button" class="btn btn-sm preview-zoom-btn" id="preview-zoom-in" aria-label="বড় করুন">+ জুম</button>
          <button type="button" class="btn btn-sm preview-zoom-reset" id="preview-zoom-reset">রিসেট</button>
        </div>
      ` : ""}
      <div class="modal-body preview-modal-body" id="preview-scroll-body">
        ${!isValidHttp ? `
          <div class="preview-empty-state">
            <div class="preview-empty-icon">📄</div>
            <p>এই বইটির সূচিপত্র এখনো যুক্ত করা হয়নি।</p>
            <button type="button" class="btn btn-sm btn-yellow" id="preview-empty-close">ঠিক আছে</button>
          </div>
        ` : isPdf ? `
          <div class="preview-pdf-wrap">
            <div class="preview-pdf-actions">
              <a href="${previewSrc}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-yellow">বড় করে PDF খুলুন ↗</a>
            </div>
            <iframe src="${previewSrc}" class="preview-pdf-frame" title="${esc(book.name)} সূচিপত্র PDF"></iframe>
          </div>
        ` : `
          <div class="preview-img-stage">
            <img id="preview-zoom-img" src="${previewSrc}" alt="${esc(book.name)} সূচিপত্র" class="preview-zoom-img">
          </div>
        `}
      </div>
    `;

    const closePreview = () => dlg.close();
    document.getElementById("preview-dlg-close").addEventListener("click", closePreview);
    const emptyClose = document.getElementById("preview-empty-close");
    if (emptyClose) emptyClose.addEventListener("click", closePreview);

    dlg.onclick = e => {
      if (e.target === dlg) closePreview();
    };

    if (isValidHttp && !isPdf) {
      const stageEl = document.querySelector(".preview-img-stage");
      const imgEl = document.getElementById("preview-zoom-img");
      const labelEl = document.getElementById("preview-zoom-label");
      const zIn = document.getElementById("preview-zoom-in");
      const zOut = document.getElementById("preview-zoom-out");
      const zReset = document.getElementById("preview-zoom-reset");

      let scale = 1;
      let tx = 0;
      let ty = 0;

      const clampPan = (nx, ny, s) => {
        if (!stageEl || !imgEl || s <= 1) return { x: 0, y: 0 };
        const baseW = imgEl.offsetWidth || stageEl.clientWidth;
        const baseH = imgEl.offsetHeight || stageEl.clientHeight;
        const maxX = Math.max(0, (baseW * s - stageEl.clientWidth) / 2 + 24);
        const maxY = Math.max(0, (baseH * s - stageEl.clientHeight) / 2 + 24);
        return {
          x: Math.max(-maxX, Math.min(maxX, nx)),
          y: Math.max(-maxY, Math.min(maxY, ny))
        };
      };

      const renderTransform = (smooth) => {
        if (!imgEl || !stageEl) return;
        const clamped = clampPan(tx, ty, scale);
        tx = clamped.x;
        ty = clamped.y;
        imgEl.style.transition = smooth ? "transform 0.18s ease-out" : "none";
        imgEl.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${scale})`;
        stageEl.classList.toggle("is-zoomed", scale > 1);
        stageEl.style.touchAction = scale > 1 ? "none" : "pan-y";
        if (labelEl) labelEl.textContent = Math.round(scale * 100) + "%";
      };

      const setScale = (nextScale, smooth = true) => {
        scale = Math.max(1, Math.min(4, Number(nextScale) || 1));
        if (scale === 1) {
          tx = 0;
          ty = 0;
        }
        renderTransform(smooth);
      };

      if (zIn) zIn.addEventListener("click", () => setScale(scale + 0.4, true));
      if (zOut) zOut.addEventListener("click", () => setScale(scale - 0.4, true));
      if (zReset) zReset.addEventListener("click", () => setScale(1, true));

      if (stageEl && imgEl) {
        // Double-click on desktop
        stageEl.addEventListener("dblclick", e => {
          e.preventDefault();
          setScale(scale > 1.1 ? 1 : 2.2, true);
        });

        // Mouse drag pan on desktop when zoomed in
        let mouseDown = false;
        let mStartX = 0;
        let mStartY = 0;
        let mOrigX = 0;
        let mOrigY = 0;

        stageEl.addEventListener("mousedown", e => {
          if (scale <= 1 || e.button !== 0) return;
          e.preventDefault();
          mouseDown = true;
          mStartX = e.clientX;
          mStartY = e.clientY;
          mOrigX = tx;
          mOrigY = ty;
          stageEl.classList.add("is-dragging");
        });

        window.addEventListener("mousemove", e => {
          if (!mouseDown) return;
          tx = mOrigX + (e.clientX - mStartX);
          ty = mOrigY + (e.clientY - mStartY);
          renderTransform(false);
        });

        const endMouseDrag = () => {
          if (!mouseDown) return;
          mouseDown = false;
          stageEl.classList.remove("is-dragging");
        };
        window.addEventListener("mouseup", endMouseDrag);
        dlg.addEventListener("close", () => window.removeEventListener("mouseup", endMouseDrag), { once: true });

        // Touch Pinch-to-Zoom, Single-Finger Pan, and Double-Tap
        let pinchStartDist = 0;
        let pinchStartScale = 1;
        let panStartX = 0;
        let panStartY = 0;
        let panOrigX = 0;
        let panOrigY = 0;
        let isPanning = false;
        let isPinching = false;
        let lastTapTime = 0;
        let lastTapX = 0;
        let lastTapY = 0;
        let movedDuringTap = false;

        const getDist = touches => Math.hypot(
          touches[0].clientX - touches[1].clientX,
          touches[0].clientY - touches[1].clientY
        );

        stageEl.addEventListener("touchstart", e => {
          if (e.touches.length === 2) {
            isPinching = true;
            isPanning = false;
            movedDuringTap = true;
            pinchStartDist = getDist(e.touches) || 1;
            pinchStartScale = scale;
          } else if (e.touches.length === 1) {
            isPinching = false;
            movedDuringTap = false;
            panStartX = e.touches[0].clientX;
            panStartY = e.touches[0].clientY;
            panOrigX = tx;
            panOrigY = ty;
            if (scale > 1) {
              isPanning = true;
            }
          }
        }, { passive: true });

        stageEl.addEventListener("touchmove", e => {
          if (e.touches.length === 2 && isPinching) {
            e.preventDefault();
            const dist = getDist(e.touches);
            scale = Math.max(1, Math.min(4, pinchStartScale * (dist / pinchStartDist)));
            if (scale === 1) {
              tx = 0;
              ty = 0;
            }
            renderTransform(false);
          } else if (e.touches.length === 1) {
            const dx = e.touches[0].clientX - panStartX;
            const dy = e.touches[0].clientY - panStartY;
            if (Math.hypot(dx, dy) > 8) movedDuringTap = true;
            if (isPanning && scale > 1) {
              e.preventDefault();
              tx = panOrigX + dx;
              ty = panOrigY + dy;
              renderTransform(false);
            }
          }
        }, { passive: false });

        stageEl.addEventListener("touchend", e => {
          if (e.touches.length < 2) isPinching = false;
          if (e.touches.length === 0) {
            isPanning = false;
            if (!movedDuringTap && e.changedTouches.length === 1) {
              const now = Date.now();
              const tap = e.changedTouches[0];
              const dt = now - lastTapTime;
              const dist = Math.hypot(tap.clientX - lastTapX, tap.clientY - lastTapY);
              if (dt > 0 && dt < 300 && dist < 28) {
                e.preventDefault();
                setScale(scale > 1.1 ? 1 : 2.2, true);
                lastTapTime = 0;
              } else {
                lastTapTime = now;
                lastTapX = tap.clientX;
                lastTapY = tap.clientY;
              }
            }
          } else if (e.touches.length === 1 && scale > 1) {
            isPanning = true;
            panStartX = e.touches[0].clientX;
            panStartY = e.touches[0].clientY;
            panOrigX = tx;
            panOrigY = ty;
          }
        }, { passive: false });
      }
    }

    document.documentElement.classList.add("modal-open");
    document.body.classList.add("modal-open");
    dlg.showModal();
  }

  function openBuyModal(book, onOrderSuccess) {
    const dlg = document.getElementById("dlg");
    if (!dlg) return;
    dlg.classList.remove("modal-preview");
    const user = store.getCurrentUser();
    let selectedMethod = "bkash";
    const priceNum = getBookPrice(book);
    const priceBn = toBnDigits(priceNum);

    dlg.innerHTML = `
      <div class="modal-head">
        <h2>Buy PDF — মাত্র ${esc(priceBn)} টাকা</h2>
        <button type="button" class="modal-close" id="dlg-close" aria-label="বন্ধ করুন">✕</button>
      </div>
      <div class="modal-body">
        <div class="modal-book-summary">
          <img src="${safeUrl(getBookCover(book))}" alt="">
          <div>
            <strong>${esc(book.name)}</strong>
            <div class="modal-book-author">লেখক: ${esc(book.author || "অজানা লেখক")}</div>
            <div class="modal-book-cat">${esc(SECTIONS[book.section]?.name || "")}</div>
            <div class="modal-book-price">মূল্য: ${esc(priceBn)} টাকা (PDF)</div>
          </div>
        </div>

        <form id="buy-form" novalidate>
          <label>আপনার পূর্ণ নাম <span class="req-star" aria-hidden="true">*</span>
            <input id="buy-name" required aria-required="true" maxlength="80" value="${esc(user ? user.name : "")}" placeholder="আপনার নাম লিখুন">
          </label>
          <label>Gmail ঠিকানা (যেই ইমেইলে PDF পাবেন) <span class="req-star" aria-hidden="true">*</span>
            <input id="buy-gmail" type="email" required aria-required="true" value="${esc(user ? user.email : "")}" placeholder="yourname@gmail.com">
          </label>
          <label>ফোন নম্বর <span class="opt-tag">(ঐচ্ছিক)</span>
            <input id="buy-phone" type="tel" maxlength="20" value="${esc(user ? (user.phone || "") : "")}" placeholder="01XXXXXXXXX">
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
            <div class="pay-inst-sub">নিচের নম্বরে <strong>${esc(priceBn)} টাকা Send Money</strong> করুন (bKash ও Nagad একই নম্বর):</div>
            <div class="copy-row">
              <strong>01603012448</strong>
              <button type="button" id="copy-num-btn" class="btn btn-sm btn-yellow">নম্বর কপি করুন</button>
            </div>
          </div>

          <label>ট্রানজ্যাকশন আইডি (TrxID) অথবা যে নম্বর থেকে টাকা পাঠিয়েছেন <span class="req-star" aria-hidden="true">*</span>
            <input id="buy-trx" required aria-required="true" maxlength="60" placeholder="যেমন: 9K7A2X5M1Q অথবা 017XXXXXXXX" autocomplete="off">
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

    [nameInput, gmailInput, trxInput].forEach(el => {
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
      const gmail = (gmailInput.value || "").trim().toLowerCase();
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
      if (!EMAIL_RX.test(gmail)) {
        errEl.className = "form-msg err";
        errEl.textContent = "অনুগ্রহ করে সঠিক ইমেইল (Gmail) ঠিকানা লিখুন।";
        gmailInput.focus();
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
        const nowIso = new Date().toISOString();
        const userType = user ? "registered" : "guest";
        const order = {
          id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
          bookId: book.id,
          book_id: book.id,
          bookTitle: book.name,
          customerName: name,
          name,
          email: gmail,
          gmail,
          phone,
          trxId,
          trx_id: trxId,
          payment_method: selectedMethod,
          amount: priceNum,
          price: priceNum,
          userType,
          order_type: userType,
          user_id: user ? user.id : null,
          status: "pending",
          createdAt: nowIso,
          created_at: nowIso
        };
        await store.addReq(order);
        if (typeof onOrderSuccess === "function") onOrderSuccess();

        dlg.querySelector(".modal-body").innerHTML = `
          <div class="order-success-box">
            <div class="success-icon">✅</div>
            <h3>আপনার অর্ডারটি গ্রহণ করা হয়েছে!</h3>
            <p>বই: <strong>${esc(book.name)}</strong><br>মাধ্যম: <strong>${selectedMethod === "bkash" ? "bKash" : "Nagad"}</strong> (${esc(trxId)})</p>
            <div class="success-note">
              পেমেন্ট যাচাই হওয়ার পর আপনার <strong>${esc(gmail)}</strong> ঠিকানায় PDF লিংক পাঠানো হবে। যেকোনো প্রয়োজনে WhatsApp করুন: <strong>+880 1603-012448</strong>
            </div>
          </div>
        `;
        const footer = document.getElementById("buy-modal-footer");
        if (footer) {
          footer.innerHTML = `<button type="button" id="done-close" class="btn btn-full">ঠিক আছে</button>`;
          document.getElementById("done-close").addEventListener("click", () => dlg.close());
        }
      } catch {
        if (submitBtn) {
          submitBtn.textContent = "অর্ডার কনফার্ম করুন";
          updateOrderSubmitState();
        }
        errEl.className = "form-msg err";
        errEl.textContent = "অর্ডার পাঠানো যায়নি। আবার চেষ্টা করুন।";
      }
    });

    dlg.showModal();
    bindModalViewportLock(dlg);
  }

  function formatRemaining12h(createdAt) {
    const start = Date.parse(createdAt) || Date.now();
    const target = start + 12 * 3600 * 1000;
    const diffSec = Math.max(0, Math.floor((target - Date.now()) / 1000));
    if (diffSec === 0) return "সময়সীমা অতিক্রান্ত (WhatsApp-এ যোগাযোগ করুন)";
    const h = String(Math.floor(diffSec / 3600)).padStart(2, "0");
    const m = String(Math.floor((diffSec % 3600) / 60)).padStart(2, "0");
    const s = String(diffSec % 60).padStart(2, "0");
    return `${h}:${m}:${s} বাকি (৬–১২ ঘণ্টার মধ্যে ডেলিভারি)`;
  }

  function normalizeOrderStatus(st) {
    const s = (st || "pending").toLowerCase();
    if (s === "done" || s === "delivered") return "delivered";
    if (s === "verified" || s === "confirmed") return "confirmed";
    if (s === "cancelled") return "cancelled";
    return "pending";
  }

  function renderOrderTrackerCard(order, book) {
    const status = normalizeOrderStatus(order.status);
    const isCancelled = status === "cancelled";
    const step1Done = !isCancelled;
    const step2Done = status === "confirmed" || status === "delivered";
    const step3Done = status === "delivered";
    const step2Active = status === "pending";
    const step3Active = status === "confirmed";

    const catName = book ? (SECTIONS[book.section]?.name || book.section) : "লাইব্রেরি";
    const coverSrc = book ? getBookCover(book) : "assets/logo.jpg";
    const title = order.bookTitle || (book ? book.name : "বই");
    const methodLabel = (order.payment_method || "bkash").toLowerCase() === "nagad" ? "Nagad" : "bKash";
    const orderEmail = order.email || order.gmail || "";
    const orderTrx = order.trxId || order.trx_id || "N/A";
    const orderCreated = order.createdAt || order.created_at || "";
    const dateStr = orderCreated ? new Date(orderCreated).toLocaleString("bn-BD") : "";

    const statusBadge =
      status === "delivered"
        ? `<span class="badge-done">✓ পাঠানো হয়েছে (Delivered)</span>`
        : status === "confirmed"
        ? `<span class="badge-verified">✓ নিশ্চিত (Confirmed)</span>`
        : status === "cancelled"
        ? `<span class="badge-cancelled">✕ বাতিল (Cancelled)</span>`
        : `<span class="badge-pending">⏳ অপেক্ষমাণ (Pending)</span>`;

    return `
      <article class="order-card">
        <div class="order-card-top">
          <img class="order-cover" src="${safeUrl(coverSrc)}" alt="${esc(title)}">
          <div class="order-meta">
            <span class="book-cat">${esc(catName)}</span>
            <h4>${esc(title)}</h4>
            <div class="order-details-list">
              <span><strong>মূল্য:</strong> ${esc(toBnDigits(getBookPrice(order.amount !== undefined && order.amount !== null ? order.amount : order.price)))} টাকা</span>
              <span><strong>তারিখ:</strong> ${esc(dateStr)}</span>
              <span><strong>পেমেন্ট:</strong> ${esc(methodLabel)} • <strong>TrxID:</strong> ${esc(orderTrx)}</span>
              <span><strong>Gmail:</strong> ${esc(orderEmail)}</span>
            </div>
            <div class="order-status-wrap">${statusBadge}</div>
          </div>
        </div>

        ${isCancelled ? `
          <div class="tracker-footer">
            <span class="form-msg err" style="margin:0;">অর্ডারটি বাতিল করা হয়েছে। প্রয়োজনে WhatsApp-এ যোগাযোগ করুন: +880 1603-012448</span>
          </div>
        ` : `
          <div class="tracker-steps" aria-label="অর্ডার ট্র্যাকিং">
            <div class="t-step ${step1Done ? "done" : ""}">
              <span class="t-dot">১</span>
              <span class="t-label">অর্ডার গৃহীত</span>
            </div>
            <div class="t-line ${step2Done ? "done" : ""}"></div>
            <div class="t-step ${step2Done ? "done" : step2Active ? "active" : ""}">
              <span class="t-dot">২</span>
              <span class="t-label">নিশ্চিত (${esc(methodLabel)})</span>
            </div>
            <div class="t-line ${step3Done ? "done" : ""}"></div>
            <div class="t-step ${step3Done ? "done" : step3Active ? "active" : ""}">
              <span class="t-dot">৩</span>
              <span class="t-label">Gmail-এ PDF পাঠানো</span>
            </div>
          </div>

          <div class="tracker-footer">
            ${status === "delivered"
              ? `<span class="tracker-done-msg">✅ আপনার Gmail (Inbox ও Spam ফোল্ডার) চেক করুন।</span>`
              : `<span class="tracker-timer" data-order-created="${esc(order.created_at || "")}">⏱️ ${formatRemaining12h(order.created_at)}</span>`}
          </div>
        `}
      </article>
    `;
  }

  global.LibraryUI = {
    renderNavbar,
    renderFooter,
    bindNavbarEvents,
    renderBookCard,
    getBookCover,
    openPreviewModal,
    openBuyModal,
    openAuthModal,
    renderOrderTrackerCard,
    normalizeOrderStatus,
    formatRemaining12h
  };
})(window);
