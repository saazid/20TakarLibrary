(function () {
  const { store, esc } = window.LibraryApp;
  const { renderNavbar, renderFooter, bindNavbarEvents, openAuthModal, renderOrderTrackerCard } = window.LibraryUI;

  const navRoot = document.getElementById("nav-root");
  const app = document.getElementById("app");
  const footerRoot = document.getElementById("footer-root");

  let allBooks = [];
  let pollTimer = 0;

  function renderOrdersList(orders) {
    const box = document.getElementById("my-orders-list");
    const countBadge = document.getElementById("orders-count-badge");
    if (!box) return;
    if (countBadge) countBadge.textContent = `মোট অর্ডার: ${orders.length}টি`;
    box.innerHTML = orders.length
      ? `<div class="orders-grid">${orders.map(o => renderOrderTrackerCard(o, allBooks.find(b => b.id === o.bookId))).join("")}</div>`
      : `<div class="empty-state-box">
          <div class="empty-icon">🧾</div>
          <h3>আপনার এখনো কোনো অর্ডার নেই</h3>
          <p>লাইব্রেরি থেকে আপনার পছন্দের বই বেছে অর্ডার করলে এখানে লাইভ স্ট্যাটাস দেখা যাবে।</p>
          <a href="index.html#categories" class="btn btn-yellow btn-sm">বই দেখুন →</a>
        </div>`;
  }

  async function refreshOrders() {
    const user = store.getCurrentUser();
    if (!user) return;
    try {
      const orders = await store.reqs();
      renderOrdersList(orders);
    } catch {}
  }

  function startPolling() {
    clearInterval(pollTimer);
    pollTimer = window.setInterval(() => {
      if (document.visibilityState === "visible" && store.getCurrentUser()) {
        refreshOrders();
      }
    }, 20000);
  }

  async function renderPage() {
    const user = store.getCurrentUser();
    navRoot.innerHTML = renderNavbar("index.html");
    footerRoot.innerHTML = renderFooter();
    bindNavbarEvents(async () => {
      await store.fetchSession();
      renderPage();
    });

    if (!user) {
      clearInterval(pollTimer);
      app.innerHTML = `
        <section class="cat-hero">
          <div class="container">
            <a class="breadcrumb" href="index.html">← হোমে ফিরে যান</a>
            <h1>🧾 আমার অর্ডার</h1>
            <p>আপনার কেনা বইয়ের তালিকা ও লাইভ ডেলিভারি স্ট্যাটাস দেখুন।</p>
          </div>
        </section>
        <section class="section">
          <div class="container">
            <div class="empty-state-box">
              <div class="empty-icon">🔐</div>
              <h3>অর্ডার দেখতে লগইন করুন</h3>
              <p>নিরাপত্তার জন্য শুধুমাত্র লগইন করা ক্রেতারা তাঁদের নিজেদের অর্ডারের লাইভ স্ট্যাটাস দেখতে পারবেন।</p>
              <button type="button" id="orders-login-btn" class="btn btn-yellow">লগইন / নতুন অ্যাকাউন্ট</button>
            </div>
          </div>
        </section>
      `;
      document.getElementById("orders-login-btn").addEventListener("click", () => {
        openAuthModal(async () => {
          await store.fetchSession();
          renderPage();
        });
      });
      return;
    }

    app.innerHTML = `
      <section class="cat-hero">
        <div class="container">
          <a class="breadcrumb" href="index.html">← হোমে ফিরে যান</a>
          <h1>🧾 আমার অর্ডার</h1>
          <p>আপনার সব অর্ডার এবং রিয়েল-টাইম স্ট্যাটাস (প্রতি ২০ সেকেন্ডে স্বয়ংক্রিয়ভাবে আপডেট হয়)।</p>
        </div>
      </section>
      <section class="section">
        <div class="container">
          <div class="card-box dashboard-header-card" style="margin-bottom:20px;">
            <div class="dashboard-user-info">
              <div class="user-avatar">${esc((user.name || "U").charAt(0))}</div>
              <div>
                <h3 style="margin:0 0 4px;">স্বাগতম, ${esc(user.name)}!</h3>
                <div class="user-meta-line">📧 ${esc(user.email)}${user.phone ? ` • 📱 ${esc(user.phone)}` : ""}</div>
              </div>
            </div>
            <div class="dashboard-actions">
              <span class="badge-done" id="orders-count-badge">লোড হচ্ছে...</span>
              <button type="button" id="orders-logout-btn" class="btn btn-danger btn-sm">লগআউট</button>
            </div>
          </div>
          <div id="my-orders-list"><p style="color:var(--muted);text-align:center;">অর্ডার লোড হচ্ছে...</p></div>
        </div>
      </section>
    `;

    document.getElementById("orders-logout-btn").addEventListener("click", async () => {
      await store.logoutUser();
      renderPage();
    });

    await refreshOrders();
    startPolling();
  }

  async function init() {
    await Promise.all([
      store.fetchSession(),
      store.books().then(b => { allBooks = b; }).catch(() => { allBooks = []; })
    ]);
    renderPage();
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && store.getCurrentUser()) {
      refreshOrders();
    }
  });

  init();
})();
