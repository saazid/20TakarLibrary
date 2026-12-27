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
      : `<p style="grid-column:1/-1;text-align:center;color:var(--muted);padding:32px 0;">এই ক্যাটাগরিতে কোনো বই পাওয়া যায়নি।</p>`;

    grid.querySelectorAll("[data-buy-id]").forEach(btn => {
      btn.addEventListener("click", () => {
        const book = categoryBooks.find(x => x.id === btn.dataset.buyId);
        if (book) openBuyModal(book);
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
    navRoot.innerHTML = renderNavbar("index.html");
    footerRoot.innerHTML = renderFooter();
    bindNavbarEvents();

    const allBooks = await store.books();
    categoryBooks = allBooks.filter(b => b.section === sectionKey);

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
