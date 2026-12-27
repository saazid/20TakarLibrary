declare const supabase: any;
interface Book { id: string; section: string; name: string; cover: string; can_sell: boolean; }
interface Req { id: string; name: string; gmail: string; book_id: string; status: string; created_at: string; }

const SECTIONS: Record<string, string> = {
  islamic: "ইসলামিক লাইব্রেরি", bangla: "বাংলা সাহিত্য", thriller: "থ্রিলার ও রহস্য",
  kids: "শিশু-কিশোর ও কমিকস", history: "ইতিহাস, ভ্রমণ ও আত্মউন্নয়ন"
};
const cfg = (window as any).CONFIG;
const db: any = cfg.url ? supabase.createClient(cfg.url, cfg.anonKey) : null;
const app = document.getElementById("app")!;
const dlg = document.getElementById("dlg") as HTMLDialogElement;
let timer = 0;

const esc = (s: string) => s.replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const $ = <T extends HTMLElement = HTMLInputElement>(id: string) => document.getElementById(id) as T;
const load = <T>(k: string): T[] => JSON.parse(localStorage.getItem(k) || "[]");
const save = (k: string, v: unknown) => localStorage.setItem(k, JSON.stringify(v));
const check = (r: any) => { if (r.error) throw r.error; return r.data; };

const store = {
  async books(): Promise<Book[]> {
    return db ? check(await db.from("books").select("*").order("created_at", { ascending: false })) : load<Book>("books");
  },
  async addBook(b: Book, img: Blob, dataUrl: string) {
    if (!db) return save("books", [{ ...b, cover: dataUrl }, ...load<Book>("books")]);
    const path = b.id + ".jpg";
    check(await db.storage.from("covers").upload(path, img, { contentType: "image/jpeg" }));
    b.cover = db.storage.from("covers").getPublicUrl(path).data.publicUrl;
    check(await db.from("books").insert(b));
  },
  async delBook(id: string) {
    if (!db) return save("books", load<Book>("books").filter(b => b.id !== id));
    check(await db.from("books").delete().eq("id", id));
    await db.storage.from("covers").remove([id + ".jpg"]);
  },
  async addReq(r: Req) {
    if (!db) return save("reqs", [r, ...load<Req>("reqs")]);
    check(await db.from("requests").insert({ id: r.id, name: r.name, gmail: r.gmail, book_id: r.book_id }));
  },
  async status(id: string): Promise<{ status: string; created_at: string } | undefined> {
    if (!db) return load<Req>("reqs").find(r => r.id === id);
    return check(await db.rpc("req_status", { rid: id }))[0];
  },
  async reqs(): Promise<Req[]> {
    return db ? check(await db.from("requests").select("*").order("created_at", { ascending: false })) : load<Req>("reqs");
  },
  async done(id: string) {
    if (!db) return save("reqs", load<Req>("reqs").map(r => r.id === id ? { ...r, status: "done" } : r));
    check(await db.from("requests").update({ status: "done" }).eq("id", id));
  }
};

function home() {
  app.innerHTML = `<img class="cover" src="assets/cover.jpg" alt="২০ টাকার লাইব্রেরি — জ্ঞানই শক্তি"><nav class="sections">` +
    Object.entries(SECTIONS).map(([k, v]) => `<a href="#s/${k}">${v}<small>বই দেখুন</small></a>`).join("") + `</nav>`;
}

async function section(key: string) {
  const books = (await store.books()).filter(b => b.section === key);
  app.innerHTML = `<h1>${SECTIONS[key] || ""}</h1><input id="q" placeholder="বইয়ের নাম খুঁজুন"><div class="grid" id="g"></div>`;
  const draw = () => {
    const list = books.filter(b => b.name.toLowerCase().includes($("q").value.toLowerCase()));
    $("g").innerHTML = list.map(b => `<div class="book"><img src="${esc(b.cover)}" alt=""><h3>${esc(b.name)}</h3>${
      b.can_sell ? `<button data-id="${b.id}">Buy PDF</button>` : ""}</div>`).join("") || "<p>এখানে কোনো বই পাওয়া যায়নি।</p>";
    $("g").querySelectorAll("button").forEach(el => el.onclick = () => buy(books.find(b => b.id === el.dataset.id)!));
  };
  $("q").oninput = draw; draw();
}

function buy(b: Book): void {
  if (localStorage.getItem("req:" + b.id)) { wait(b); return; }
  dlg.innerHTML = `<form id="f"><h2>${esc(b.name)}</h2><label>আপনার নাম<input id="n" required maxlength="80"></label>
    <label>Gmail আইডি<input id="m" type="email" required pattern=".+@gmail\\.com" placeholder="yourname@gmail.com"></label>
    <button>Get Access</button> <button type="button" id="x">বন্ধ করুন</button><p id="e"></p></form>`;
  $("x").onclick = () => dlg.close();
  $("f").onsubmit = async ev => {
    ev.preventDefault();
    const r: Req = { id: crypto.randomUUID(), name: $("n").value.trim(), gmail: $("m").value.trim().toLowerCase(),
      book_id: b.id, status: "pending", created_at: new Date().toISOString() };
    try { await store.addReq(r); localStorage.setItem("req:" + b.id, r.id); wait(b); }
    catch { $("e").textContent = "অনুরোধ পাঠানো যায়নি। আবার চেষ্টা করুন।"; }
  };
  dlg.showModal();
}

async function wait(b: Book): Promise<void> {
  clearInterval(timer);
  const id = localStorage.getItem("req:" + b.id)!;
  let s = await store.status(id);
  if (!s) { localStorage.removeItem("req:" + b.id); return buy(b); }
  dlg.innerHTML = `<div id="w"></div><button id="x">বন্ধ করুন</button>`;
  $("x").onclick = () => dlg.close();
  let ticks = 0;
  const draw = () => {
    if (s!.status === "done") {
      clearInterval(timer);
      $("w").innerHTML = `<h2>Check Your Email</h2><p>আপনার Gmail-এ অ্যাক্সেস পাঠানো হয়েছে। Inbox ও Spam দেখুন।</p>`;
      return;
    }
    const left = Math.max(0, Math.floor((Date.parse(s!.created_at) + 432e5 - Date.now()) / 1000));
    const t = [left / 3600, left / 60 % 60, left % 60].map(n => String(Math.floor(n)).padStart(2, "0")).join(":");
    $("w").innerHTML = left ? `<div class="spin"></div><p class="time">${t}</p><p>১২ ঘণ্টার মধ্যে আপনার ইমেইলে অ্যাক্সেস পাঠানো হবে।</p>`
      : `<p>সময় পার হয়ে গেছে। WhatsApp-এ যোগাযোগ করুন: +880 1603-012448</p>`;
  };
  draw();
  if (!dlg.open) dlg.showModal();
  if (s.status !== "done") timer = window.setInterval(async () => {
    if (++ticks % 15 === 0) s = (await store.status(id)) || s;
    draw();
  }, 1000);
}
dlg.onclose = () => clearInterval(timer);

function shrink(file: File): Promise<{ blob: Blob; url: string }> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas"), k = Math.min(1, 450 / img.width);
      c.width = img.width * k; c.height = img.height * k;
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      const url = c.toDataURL("image/jpeg", .8);
      c.toBlob(blob => res({ blob: blob!, url }), "image/jpeg", .8);
    };
    img.onerror = rej; img.src = URL.createObjectURL(file);
  });
}

async function admin() {
  if (db && !(await db.auth.getSession()).data.session) {
    app.innerHTML = `<form id="l"><h1>অ্যাডমিন লগইন</h1><input id="u" type="email" placeholder="ইমেইল" required>
      <input id="pw" type="password" placeholder="পাসওয়ার্ড" required><button>লগইন</button><p id="e"></p></form>`;
    $("l").onsubmit = async ev => {
      ev.preventDefault();
      const r = await db.auth.signInWithPassword({ email: $("u").value, password: $("pw").value });
      r.error ? $("e").textContent = "ইমেইল বা পাসওয়ার্ড মেলেনি।" : admin();
    };
    return;
  }
  const [books, reqs] = await Promise.all([store.books(), store.reqs()]);
  const title = (id: string) => esc(books.find(b => b.id === id)?.name || "মুছে ফেলা বই");
  app.innerHTML = `<h1>কন্ট্রোল প্যানেল</h1>${db ? "" : "<p><b>ডেমো মোড:</b> তথ্য শুধু এই ব্রাউজারে থাকছে।</p>"}
    <form id="a"><h2>বই যোগ করুন</h2><label>সেকশন<select id="sec">${Object.entries(SECTIONS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></label>
    <label>প্রচ্ছদের ছবি<input id="img" type="file" accept="image/*" required></label><label>বইয়ের নাম<input id="bn" required></label>
    <p><label><input id="ok" type="checkbox">বইটি পাবলিক ডোমেইন, অথবা PDF দেওয়ার অনুমতি আমার আছে (Buy PDF দেখাবে)</label></p>
    <button id="add">বই যোগ করুন</button></form>
    <h2>অনুরোধ</h2>${reqs.map(r => `<div class="row"><span>${esc(r.name)}<br>${esc(r.gmail)}<br>${title(r.book_id)}, ${new Date(r.created_at).toLocaleString("bn-BD")}</span>
      ${r.status === "done" ? "<b>সম্পন্ন</b>" : `<button data-done="${r.id}">Done</button>`}</div>`).join("") || "<p>কোনো অনুরোধ নেই।</p>"}
    <h2>সব বই</h2>${books.map(b => `<div class="row"><span>${esc(b.name)} (${SECTIONS[b.section]})</span><button data-del="${b.id}">মুছুন</button></div>`).join("")}`;
  $("a").onsubmit = async ev => {
    ev.preventDefault(); $<HTMLButtonElement>("add").disabled = true;
    try {
      const i = await shrink($("img").files![0]);
      await store.addBook({ id: crypto.randomUUID(), section: $("sec").value, name: $("bn").value.trim(), cover: "", can_sell: $("ok").checked }, i.blob, i.url);
      admin();
    } catch { alert("বই যোগ করা যায়নি।"); $<HTMLButtonElement>("add").disabled = false; }
  };
  app.querySelectorAll<HTMLElement>("[data-done]").forEach(el => el.onclick = async () => {
    if (confirm("Drive অ্যাক্সেস ও মেইল পাঠানো হয়েছে?")) { await store.done(el.dataset.done!); admin(); }
  });
  app.querySelectorAll<HTMLElement>("[data-del]").forEach(el => el.onclick = async () => {
    if (confirm("বইটি মুছবেন?")) { await store.delBook(el.dataset.del!); admin(); }
  });
}

function route() {
  if (dlg.open) dlg.close();
  const h = location.hash.slice(1);
  if (h === "admin") admin(); else if (h.startsWith("s/")) section(h.slice(2)); else home();
}
window.onhashchange = route;
route();
