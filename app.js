(function () {
  const { SECTIONS, store, esc } = window.LibraryApp;
  const { renderNavbar, renderFooter, bindNavbarEvents, renderBookCard, openBuyModal, renderOrderTrackerCard, formatRemaining12h } = window.LibraryUI;

  const navRoot = document.getElementById("nav-root");
  const app = document.getElementById("app");
  const footerRoot = document.getElementById("footer-root");

  let allBooks = [];
  let timerInterval = 0;

  if (location.hash === "#admin") {
    location.replace("admin.html");
    return;
  }

  window.addEventListener("hashchange", () => {
    if (location.hash === "#admin") location.href = "admin.html";
  });

  function updateNavProfile() {
    const btn = document.getElementById("nav-profile-btn");
    const mobLink = document.getElementById("mobile-profile-link");
    const user = store.getCurrentUser();
    if (btn) btn.textContent = user ? `👤 ${user.name.split(" ")[0]}` : "অ্যাকাউন্ট / লগইন";
    if (mobLink) mobLink.textContent = user ? `👤 ${user.name} (পাঠক অ্যাকাউন্ট)` : "👤 অ্যাকাউন্ট খুলুন / লগইন করুন";
  }

  function renderPage() {
    navRoot.innerHTML = renderNavbar("");
    footerRoot.innerHTML = renderFooter();
    bindNavbarEvents(() => {
      updateNavProfile();
      renderProfileSection(true);
    });
    updateNavProfile();

    const catCounts = {};
    Object.keys(SECTIONS).forEach(k => (catCounts[k] = 0));
    allBooks.forEach(b => {
      if (catCounts[b.section] !== undefined) catCounts[b.section]++;
    });

    const popularBooks = store.sortHighlighted(allBooks.filter(b => Boolean(b.featured)));

    app.innerHTML = `
      <!-- 1. Clean Hero Banner (No contact strip) -->
      <section class="hero" id="home">
        <div class="container hero-grid">
          <div>
            <span class="hero-badge">📚 বাংলাদেশের সবচেয়ে সাশ্রয়ী ডিজিটাল লাইব্রেরি</span>
            <p class="hero-slogan">পড়ুন, জানুন, বড় হন...</p>
            <h1>২০ টাকার লাইব্রেরি</h1>
            <p class="hero-desc">জ্ঞানই শক্তি! ইসলামিক বই, বাংলা সাহিত্য, থ্রিলার, শিশু-কিশোর ও আত্মউন্নয়নমূলক নির্বাচিত বইয়ের PDF সংগ্রহ করুন মাত্র ২০ টাকায়—সরাসরি আপনার Gmail-এ।</p>
            <div class="hero-cta">
              <a href="#categories" class="btn btn-yellow">📖 ক্যাটাগরি দেখুন</a>
              <a href="#popular-books" class="btn btn-outline">জনপ্রিয় বই সমগ্র</a>
            </div>
          </div>
          <div class="hero-media">
            <img src="assets/cover.jpg" alt="২০ টাকার লাইব্রেরি — জ্ঞানই শক্তি">
          </div>
        </div>
      </section>

      <!-- 2. Popular / Best-Selling Books Section -->
      <section class="section" id="popular-books">
        <div class="container">
          <div class="section-head">
            <span class="section-tag">সেরা ও পাঠকপ্রিয়</span>
            <h2>জনপ্রিয় বই সমগ্র</h2>
            <p>পাঠকদের সবচেয়ে পছন্দের নির্বাচিত বইগুলো। প্রতিটি PDF মাত্র ২০ টাকা।</p>
          </div>
          <div class="books-grid" id="popular-grid">
            ${popularBooks.length
              ? popularBooks.map(renderBookCard).join("")
              : `<p style="grid-column:1/-1;text-align:center;color:var(--muted);padding:24px 0;">এখনো কোনো বই হাইলাইট করা হয়নি। অ্যাডমিন প্যানেল (/admin) থেকে হাইলাইটেড / বেস্ট সেলিং বই যোগ করুন।</p>`}
          </div>
        </div>
      </section>

      <!-- 3. Library Categories (5 Dedicated Pages) -->
      <section class="section section-alt" id="categories">
        <div class="container">
          <div class="section-head">
            <span class="section-tag">লাইব্রেরি ফোল্ডার</span>
            <h2>ক্যাটাগরি অনুযায়ী বই দেখুন</h2>
            <p>আপনার পছন্দের বিষয়ভিত্তিক ফোল্ডারে ক্লিক করে সেই ক্যাটাগরির সম্পূর্ণ বইয়ের সংগ্রহ দেখুন।</p>
          </div>
          <div class="cat-grid">
            ${Object.entries(SECTIONS).map(([k, s]) => `
              <a class="cat-card" href="${esc(s.page)}">
                <div class="cat-icon">${s.icon}</div>
                <h3>${esc(s.name)}</h3>
                <span class="cat-count">${catCounts[k] || 0}টি বই সংগ্রহে আছে</span>
                <p class="cat-desc">${esc(s.desc)}</p>
                <span class="btn btn-sm">বই দেখুন →</span>
              </a>
            `).join("")}
          </div>
        </div>
      </section>

      <!-- 4. How It Works Section -->
      <section class="section section-white" id="how-it-works">
        <div class="container">
          <div class="section-head">
            <span class="section-tag">সহজ ৩ ধাপ</span>
            <h2>কীভাবে PDF বই সংগ্রহ করবেন?</h2>
            <p>মাত্র ১ মিনিটেই আপনার পছন্দের বই অর্ডার করতে পারবেন।</p>
          </div>
          <div class="steps-grid">
            <div class="step-card">
              <div class="step-num">১</div>
              <h3>বই পছন্দ করুন</h3>
              <p>যেকোনো ক্যাটাগরি বা জনপ্রিয় বই থেকে আপনার পছন্দের বই বেছে <strong>"Buy PDF"</strong> বাটনে ক্লিক করুন।</p>
            </div>
            <div class="step-card">
              <div class="step-num">২</div>
              <h3>bKash বা Nagad-এ সেন্ড মানি</h3>
              <p><strong>01603012448</strong> নম্বরে ২০ টাকা Send Money করে TrxID ও আপনার Gmail দিন।</p>
            </div>
            <div class="step-card">
              <div class="step-num">৩</div>
              <h3>Gmail-এ PDF বুঝে নিন</h3>
              <p>পেমেন্ট যাচাই হওয়ার সাথে সাথেই আপনার Gmail ইনবক্সে বইয়ের PDF লিংক পৌঁছে যাবে।</p>
            </div>
          </div>
        </div>
      </section>

      <!-- 5. Why Choose Us & Testimonials -->
      <section class="section section-alt" id="about">
        <div class="container">
          <div class="section-head">
            <span class="section-tag">আমাদের বিশেষত্ব</span>
            <h2>কেন ২০ টাকার লাইব্রেরি সেরা?</h2>
            <p>জ্ঞান চর্চা সবার জন্য সহজ ও সাশ্রয়ী করাই আমাদের মূল লক্ষ্য।</p>
          </div>
          <div class="features-grid">
            <div class="feature-card">
              <h3>💰 মাত্র ২০ টাকায় প্রতিটি বই</h3>
              <p>ছাত্র-ছাত্রী থেকে শুরু করে সব পাঠকের সামর্থ্যের মধ্যে সেরা মানের PDF বই।</p>
            </div>
            <div class="feature-card">
              <h3>⚡ দ্রুত ডিজিটাল ডেলিভারি</h3>
              <p>অর্ডার কনফার্ম করার পর সরাসরি আপনার Gmail-এ নিরাপদ PDF অ্যাক্সেস।</p>
            </div>
            <div class="feature-card">
              <h3>📚 সমৃদ্ধ বাংলা সংগ্রহ</h3>
              <p>ইসলামিক, সাহিত্য, থ্রিলার, কমিকস ও আত্মউন্নয়নমূলক নির্বাচিত বইয়ের সমাহার।</p>
            </div>
          </div>

          <div class="testimonials-grid">
            <div class="testi-card">
              <div class="stars">★★★★★</div>
              <p>"মাত্র ২০ টাকায় এত সুন্দর ক্লিয়ার প্রিন্টের PDF বই পাব ভাবিনি! বিকাশে পেমেন্ট করার কিছুক্ষণের মধ্যেই মেইলে বই পেয়ে গেছি।"</p>
              <div class="testi-author">— তানভীর আহমেদ, ঢাকা</div>
            </div>
            <div class="testi-card">
              <div class="stars">★★★★★</div>
              <p>"ইসলামিক লাইব্রেরি আর হুমায়ূন আহমেদের বইগুলোর কালেকশন দারুণ। ছাত্রদের জন্য সেরা একটা উদ্যোগ।"</p>
              <div class="testi-author">— নুসরাত জাহান, চট্টগ্রাম</div>
            </div>
            <div class="testi-card">
              <div class="stars">★★★★★</div>
              <p>"নগদে পেমেন্ট করে সাথে সাথেই অর্ডার করতে পেরেছি। সার্ভিস খুবই ভালো এবং বিশ্বস্ত।"</p>
              <div class="testi-author">— রাফিউল ইসলাম, রাজশাহী</div>
            </div>
          </div>
        </div>
      </section>

      <!-- 6. Conditional Reader Account Section (Visible only when logged in) -->
      <section class="section section-white" id="profile" hidden style="display:none;">
        <div class="container">
          <div class="section-head">
            <span class="section-tag">পাঠক অ্যাকাউন্ট</span>
            <h2>আপনার পাঠক ড্যাশবোর্ড</h2>
            <p>আপনার প্রোফাইল তথ্য, কেনা পিডিএফসমূহ ও ৬–১২ ঘণ্টার অর্ডার ট্র্যাকিং।</p>
          </div>
          <div class="profile-wrap" id="profile-container"></div>
        </div>
      </section>
    `;

    document.querySelectorAll("[data-buy-id]").forEach(btn => {
      btn.addEventListener("click", () => {
        const book = allBooks.find(x => x.id === btn.dataset.buyId);
        if (book) openBuyModal(book, renderProfileSection);
      });
    });

    renderProfileSection();
  }

  function startLiveTimers() {
    clearInterval(timerInterval);
    timerInterval = window.setInterval(() => {
      document.querySelectorAll("[data-order-created]").forEach(el => {
        const created = el.getAttribute("data-order-created");
        if (created) el.textContent = "⏱️ " + formatRemaining12h(created);
      });
    }, 1000);
  }

  async function renderProfileSection(scrollIntoView = false) {
    const profileSec = document.getElementById("profile");
    const container = document.getElementById("profile-container");
    if (!profileSec || !container) return;

    const user = store.getCurrentUser();
    if (!user) {
      clearInterval(timerInterval);
      profileSec.hidden = true;
      profileSec.style.display = "none";
      container.innerHTML = "";
      return;
    }

    profileSec.hidden = false;
    profileSec.style.display = "block";
    const reqs = await store.reqs(null, user.email);
    const myOrders = store.getUserOrders(user, reqs);

    container.className = "user-dashboard";
    container.innerHTML = `
      <div class="card-box dashboard-header-card">
        <div class="dashboard-user-info">
          <div class="user-avatar">${esc(user.name.charAt(0))}</div>
          <div>
            <h3 style="margin:0 0 4px;">স্বাগতম, ${esc(user.name)}! 👋</h3>
            <div class="user-meta-line">📧 ${esc(user.email)} • 📱 ${esc(user.phone)}</div>
          </div>
        </div>
        <div class="dashboard-actions">
          <span class="badge-done">মোট কেনা বই: ${myOrders.length}টি</span>
          <button type="button" id="user-logout-btn" class="btn btn-danger btn-sm">লগআউট</button>
        </div>
      </div>

      <div class="purchased-section">
        <div class="purchased-head">
          <h3>আমার কেনা পিডিএফসমূহ (My Purchased PDFs)</h3>
          <p>আপনার Gmail (${esc(user.email)}) দিয়ে কেনা সব বই ও ৬–১২ ঘণ্টার লাইভ ডেলিভারি ট্র্যাকার।</p>
        </div>
        ${myOrders.length
          ? `<div class="orders-grid">${myOrders.map(o => {
              const book = allBooks.find(b => b.id === o.book_id);
              return renderOrderTrackerCard(o, book);
            }).join("")}</div>`
          : `<div class="card-box empty-orders-box" style="text-align:center;">
              <p style="color:var(--muted);margin:0 0 14px;font-size:1rem;">আপনার এখনো কোনো অর্ডার নেই। বই কিনতে লাইব্রেরি ঘুরে দেখুন!</p>
              <a href="#categories" class="btn btn-yellow btn-sm">বই দেখুন →</a>
            </div>`}
      </div>
    `;

    document.getElementById("user-logout-btn").addEventListener("click", () => {
      store.logoutUser();
      updateNavProfile();
      renderProfileSection(false);
    });
    startLiveTimers();

    if (scrollIntoView) {
      profileSec.scrollIntoView({ behavior: "smooth" });
    }
  }

  async function init() {
    allBooks = await store.books();
    renderPage();
  }

  init();
})();
