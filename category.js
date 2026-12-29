(function () {
  const { SECTIONS, store, esc } = window.LibraryApp;
  const { renderNavbar, renderFooter, bindNavbarEvents, renderBookCard, openBuyModal } = window.LibraryUI;

  const sectionKey = document.body.dataset.section;
  const info = SECTIONS[sectionKey];
  const navRoot = document.getElementById("nav-root");
  const app = document.getElementById("app");
  const footerRoot = document.getElementById("footer-root");

  const PAGE_SIZE = 48;
  let categoryBooks = [];
  let query = "";
  let visibleCount = PAGE_SIZE;

  function renderGrid() {
    const grid = document.getElementById("cat-books-grid");
    const moreWrap = document.getElementById("cat-more-wrap");
    if (!grid) return;

    const q = query.trim().toLowerCase();
    const list = categoryBooks.filter(b =>
      !q ||
      (b.name || "").toLowerCase().includes(q) ||
      (b.author || "").toLowerCase().includes(q)
    );

    const slice = list.slice(0, visibleCount);
    grid.innerHTML = slice.length
      ? slice.map(renderBookCard).join("")
      : `<div class="empty-state-box">
          <div class="empty-icon">${info ? info.icon : "📚"}</div>
          <h3>${q ? "আপনার অনুসন্ধানে কোনো বই পাওয়া যায়নি" : "এই ক্যাটাগরিতে এখনো কোনো বই প্রকাশিত হয়নি"}</h3>
          <p>${q ? "অন্য কোনো নাম বা লেখকের নাম লিখে আবার চেষ্টা করুন।" : "শীঘ্রই এই ক্যাটাগরিতে নতুন বই যুক্ত করা হবে।"}</p>
          <a href="index.html#categories" class="btn btn-sm btn-yellow">← সব ক্যাটাগরি দেখুন</a>
        </div>`;

    grid.querySelectorAll("[data-buy-id]").forEach(btn => {
      btn.addEventListener("click", () => {
        const book = categoryBooks.find(x => x.id === btn.dataset.buyId);
        if (book) {
          openBuyModal(book, null, () => {
            navRoot.innerHTML = renderNavbar("index.html");
            bindNavbarEvents();
          });
        }
      });
    });

    if (moreWrap) {
      if (list.length > visibleCount) {
        moreWrap.innerHTML = `<button type="button" id="load-more-btn" class="btn btn-yellow">আরও বই দেখুন (${list.length - visibleCount}টি বাকি)</button>`;
        document.getElementById("load-more-btn").addEventListener("click", () => {
          visibleCount += PAGE_SIZE;
          renderGrid();
        });
      } else {
        moreWrap.innerHTML = "";
      }
    }
  }

  async function init() {
    await store.fetchSession();
    navRoot.innerHTML = renderNavbar("index.html");
    footerRoot.innerHTML = renderFooter();
    bindNavbarEvents(() => {
      navRoot.innerHTML = renderNavbar("index.html");
      bindNavbarEvents();
    });

    try {
      const allBooks = await store.books();
      categoryBooks = allBooks.filter(b => b.section === sectionKey);
    } catch {
      categoryBooks = [];
    }

    app.innerHTML = `
      <section class="cat-hero">
        <div class="container">
          <a class="breadcrumb" href="index.html#categories">← সব ক্যাটাগরিতে ফিরে যান</a>
          <h1>${info ? `${info.icon} ${esc(info.name)}` : "ক্যাটাগরি"}</h1>
          <p>${info ? esc(info.desc) : ""}</p>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="cat-toolbar">
            <div><strong>মোট বই:</strong> ${categoryBooks.length}টি</div>
            <div class="search-box">
              <input id="cat-search" type="search" placeholder="🔍 এই ক্যাটাগরিতে বই খুঁজুন...">
            </div>
          </div>
          <div class="books-grid" id="cat-books-grid"></div>
          <div id="cat-more-wrap" style="text-align:center;margin-top:28px;"></div>
        </div>
      </section>
    `;

    document.getElementById("cat-search").addEventListener("input", e => {
      query = e.target.value;
      visibleCount = PAGE_SIZE;
      renderGrid();
    });

    renderGrid();
  }

  init();
})();
