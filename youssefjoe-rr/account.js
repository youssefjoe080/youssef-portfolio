// ====== حسابي (/account) ======
// كل الإدخال يدوي. مفيش ربط بأي خدمة تانية.
// - الدخول بحساب Google عن طريق Supabase (مجاني).
//   المفاتيح بتيجي من متغيرات البيئة في Vercel عن طريق /api/config:
//     NEXT_PUBLIC_SUPABASE_URL  و  NEXT_PUBLIC_SUPABASE_ANON_KEY
//   لو مش موجودين: زرار جوجل بيبقى مقفول ومكتوب تحته «الدخول بجوجل هيتفعل قريب».
// - بيانات كل مستخدم في جدول rider_data (صف واحد لكل مستخدم) — شوف supabase/rider_data.sql في جذر الريبو
// - صور الفواتير وملفات PDF للصيانة: Supabase Storage (مكان خاص اسمه maintenance-docs) — شوف supabase/maintenance_docs.sql
// - الاشتراك (100 ج/شهر) وعلامة «متراجعة من YJ»: جداول subscriptions و reviewed_logs (قراية بس للعميل) — شوف supabase/subscriptions.sql
// - الحساب التجريبي: /account?demo=1 أو زرار «جرّب حساب تجريبي» — بياناته ثابتة والتعديل عليه مش بيتحفظ.
(function () {
  const root = document.getElementById("acc");
  if (!root) return;
  const L = window.YJLogin; // login.js

  const TYPES = ["تغيير زيت", "فلتر", "فرامل", "تجديد رخصة", "كاوتش", "جنزير", "بطارية", "صيانة عامة"];
  // أيقونات خطية (نفس ستايل الرئيسية)
  const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = {
    oil: svg('<path d="M12 3c3 4 6 7.2 6 10.5a6 6 0 0 1-12 0C6 10.2 9 7 12 3z"/>'),
    filter: svg('<path d="M4 4h16l-6 8v6l-4 2v-8z"/>'),
    brake: svg('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/><path d="M12 4v2M12 18v2M4 12h2M18 12h2"/>'),
    doc: svg('<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/><path d="M10 13h6M10 17h4"/>'),
    tire: svg('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/>'),
    chain: svg('<path d="M9 15l6-6"/><path d="M11 6l1-1a4 4 0 0 1 6 6l-1 1"/><path d="M13 18l-1 1a4 4 0 0 1-6-6l1-1"/>'),
    battery: svg('<rect x="3" y="7" width="16" height="10" rx="2"/><path d="M21 11v2"/><path d="M11 9.5l-2 3h3l-2 3"/>'),
    wrench: svg('<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/>'),
    cal: svg('<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M16 3v4M8 3v4M4 11h16"/>'),
    bike: svg('<circle cx="5" cy="16" r="3"/><circle cx="19" cy="16" r="3"/><path d="M7.5 14h5l4-4H6m1.5 4l4-4"/><path d="M13 6h2l1.5 3l2 4"/>'),
    plus: svg('<path d="M12 5v14M5 12h14"/>'),
    check: svg('<path d="M5 12l5 5L20 7"/>'),
    star: svg('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>'),
    x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
    clip: svg('<path d="M21 11.5l-8.6 8.6a5.5 5.5 0 0 1-7.8-7.8l8.6-8.6a3.7 3.7 0 0 1 5.2 5.2l-8.6 8.6a1.8 1.8 0 0 1-2.6-2.6l7.9-7.9"/>'),
    shield: svg('<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>'),
    pdf: svg('<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/><path d="M9.5 18v-4.5h1.4a1.3 1.3 0 0 1 0 2.6H9.5"/>'),
    download: svg('<path d="M12 4v11"/><path d="M7 10l5 5 5-5"/><path d="M5 20h14"/>'),
    report: svg('<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/><path d="M10 13h6M10 17h6"/>'),
    bell: svg('<path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 7H4c0-1 2-2 2-7z"/><path d="M10 20h4"/>'),
    gear: svg('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'),
    down: svg('<path d="M6 9l6 6 6-6"/>'),
    print: svg('<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>'),
  };
  const ICON = { "تغيير زيت": IC.oil, "فلتر": IC.filter, "فرامل": IC.brake, "تجديد رخصة": IC.doc, "كاوتش": IC.tire, "جنزير": IC.chain, "بطارية": IC.battery, "صيانة عامة": IC.wrench };
  const SOON = ["خريطة ميكانيكية متعاقدين", "تسجيل المشاوير وتحليل الرحلة"];
  // صور الفواتير و PDF
  const BUCKET = "maintenance-docs";
  const MAX_DOCS = 4;                 // لكل صيانة
  const MAX_PDF = 5 * 1024 * 1024;    // 5 ميجا (نفس حد الـ bucket)

  // ---------- helpers ----------
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const digits = (s) => String(s || "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d));
  const num = (s) => { const n = parseInt(digits(s).replace(/[^\d]/g, ""), 10); return isNaN(n) ? null : n; };
  const fmtKm = (n) => (n == null ? "—" : `<span class="ltr">${Number(n).toLocaleString("en-US")}</span> كم`);
  const uid = () => Math.random().toString(36).slice(2, 9);
  const iso = (d) => { const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000); return z.toISOString().slice(0, 10); };
  const today = () => iso(new Date());
  const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
  const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  const fmtDate = (s) => { if (!s) return "—"; const [y, m, d] = s.split("-").map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };
  const daysLeft = (s) => Math.round((new Date(s + "T00:00:00") - new Date(today() + "T00:00:00")) / 86400000);
  const daysTxt = (n) => (n === 0 ? "النهارده" : n === 1 ? "بكرة" : n === 2 ? "بعد يومين" : n <= 10 ? `بعد ${n} أيام` : `بعد ${n} يوم`);
  const lateTxt = (n) => (n === 1 ? "متأخر يوم" : n === 2 ? "متأخر يومين" : n <= 10 ? `متأخر ${n} أيام` : `متأخر ${n} يوم`);
  const DAYS = ["الأحد", "الاتنين", "التلات", "الأربع", "الخميس", "الجمعة", "السبت"];
  const fmtDay = (s) => { const [, m, d] = s.split("-").map(Number); return `${DAYS[new Date(s + "T12:00:00").getDay()]} ${d} ${MONTHS[m - 1]}`; };
  const shift = (s, n) => { const d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + n); return iso(d); };
  const addMonths = (s, n) => { const [y, m, d] = s.split("-").map(Number), last = new Date(y, m + n, 0).getDate(); return iso(new Date(y, m - 1 + n, Math.min(d, last), 12)); };
  const toastMsg = (t) => { if (typeof toast === "function") toast(t); };

  // ---------- state ----------
  let sb = null;          // Supabase client (لو المفاتيح موجودة)
  let loginNote = "";     // رسالة تحت زرار جوجل
  let user = null;        // مستخدم جوجل الحالي
  let mine = null;        // بياناته من rider_data
  let demo = null;        // الحساب التجريبي — في الذاكرة بس
  let sub = null;         // {until} لو مشترك ومفعّل
  let reviews = new Map(); // log_id → تاريخ مراجعة YJ
  let busy = true;        // بنحمّل الإعدادات/بيانات المستخدم
  let loadFail = false;   // بياناته ما جتش: بنعرض «جرّب تاني» مش حساب فاضي
  let curBike = "";       // الموتوسيكل المفتوح (لو عنده أكتر من واحد)
  let logAll = false;     // السجل كله ولا آخر 5
  const openLogs = new Set(); // الصيانات المفتوحة في السجل
  const empty = () => ({ bikes: [], due: [], log: [] });

  async function loadMine() {
    const { data: row, error } = await sb.from("rider_data").select("data").eq("user_id", user.id).maybeSingle();
    loadFail = !!error;
    if (error) { console.warn("[account] load", error.message); mine = null; return; }
    mine = Object.assign(empty(), (row && row.data) || {});
    await loadSub();
  }
  // الاشتراك ومراجعات YJ (لو الجداول لسه مش متعملة → مش مشترك، عادي)
  async function loadSub() {
    sub = null; reviews = new Map();
    try {
      const [{ data: s }, { data: r }] = await Promise.all([
        sb.from("subscriptions").select("active_until").eq("user_id", user.id).maybeSingle(),
        sb.from("reviewed_logs").select("log_id, reviewed_at").eq("user_id", user.id),
      ]);
      if (s && s.active_until && s.active_until >= today()) sub = { until: s.active_until };
      (r || []).forEach((x) => reviews.set(x.log_id, x.reviewed_at));
    } catch (e) { console.warn("[account] sub", e); }
  }
  // «متراجعة من YJ»: YJ راجعها، ومفيش ملف اترفع بعد المراجعة
  const isReviewed = (x) => { if (isDemo()) return false; const at = reviews.get(x.id); return !!at && docsOf(x).length > 0 && docsOf(x).every((f) => !f.at || f.at <= at); };
  async function saveMine() {
    const { error } = await sb.from("rider_data").upsert({ user_id: user.id, data: mine, updated_at: new Date().toISOString() });
    if (error) { console.warn("[account] save", error.message); toastMsg("ما اتحفظش، اتأكد من النت وجرّب تاني"); }
  }

  // إيصال تجريبي (رسمة) للحساب التجريبي بس
  const DEMO_RECEIPT = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400" viewBox="0 0 300 400"><rect width="300" height="400" fill="#fbfaf6"/><g font-family="Arial" fill="#222" text-anchor="middle"><text x="150" y="48" font-size="22" font-weight="700">إيصال صيانة</text><text x="150" y="74" font-size="13" fill="#888">مثال للحساب التجريبي</text></g><g stroke="#ddd"><line x1="24" y1="96" x2="276" y2="96"/><line x1="24" y1="300" x2="276" y2="300"/></g><g font-family="Arial" font-size="15" fill="#333" text-anchor="end"><text x="276" y="130">تغيير زيت</text><text x="276" y="162">فلتر زيت</text><text x="276" y="194">العداد: 29,000 كم</text></g><text x="150" y="340" font-family="Arial" font-size="18" font-weight="700" text-anchor="middle" fill="#111">الإجمالي ✓</text></svg>`);

  function demoData() {
    const bikeId = "demo1";
    return {
      bikes: [{ id: bikeId, model: "Honda Hornet 600", year: "2008", plate: "", km: 29500 }],
      due: [
        { id: uid(), bikeId, type: "تغيير زيت", date: addDays(12), km: 32000 },
        { id: uid(), bikeId, type: "فرامل", date: addDays(40), km: 35000 },
        { id: uid(), bikeId, type: "تجديد رخصة", date: addDays(75), km: null },
      ],
      log: [
        { id: uid(), bikeId, date: addDays(-60), type: "تغيير زيت", km: 29000, notes: "زيت + فلتر زيت", files: [{ url: DEMO_RECEIPT, name: "إيصال-مثال.svg", type: "image/svg+xml" }] },
        { id: uid(), bikeId, date: addDays(-95), type: "كاوتش", km: 27800, notes: "فردة قدام جديدة" },
      ],
    };
  }
  const isDemo = () => !!demo;
  const data = () => demo || (user && mine) || null;
  const commit = () => { if (!isDemo() && user) saveMine(); render(); };

  // ---------- bottom sheet (إضافة) ----------
  let sheet;
  // save = اسم الزرار (أو "" لو الشيت من غير حفظ). onSubmit ترجّع false = افضل مكانك، أو فنكشن = افتح الخطوة اللي بعدها
  function openSheet(title, inner, onSubmit, onOpen, save = "حفظ") {
    if (!sheet) {
      sheet = document.createElement("div");
      sheet.className = "acc-sheet";
      sheet.innerHTML = `<div class="as-panel" role="dialog" aria-modal="true"><div class="as-grab" aria-hidden="true"></div><div class="as-head"><b></b><button type="button" class="as-x" aria-label="قفل">×</button></div><form class="form as-form" novalidate></form></div>`;
      document.body.appendChild(sheet);
      sheet.addEventListener("click", (e) => { if (e.target === sheet) closeSheet(); });
      sheet.querySelector(".as-x").onclick = closeSheet;
      document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeSheet(); });
    }
    sheet.querySelector(".as-head b").textContent = title;
    const f = sheet.querySelector(".as-form");
    f.innerHTML = inner.includes(SAVE_HERE) ? inner.replace(SAVE_HERE, saveBtn(save)) : inner + (save ? saveBtn(save) : "");
    sheet.querySelector(".as-panel").scrollTop = 0;
    f.onsubmit = async (e) => {
      e.preventDefault();
      if (f.dataset.busy || !onSubmit) return;
      const v = Object.fromEntries([...new FormData(f).entries()].filter(([, x]) => typeof x === "string"));
      const btn = f.querySelector(".as-save"), label = btn.textContent;
      f.dataset.busy = "1"; btn.disabled = true;
      let r;
      try { r = await onSubmit(v, f, (t) => { btn.textContent = t; }); }
      catch (err) { console.warn("[account] submit", err); toastMsg("حصلت مشكلة، جرّب تاني"); r = false; }
      finally { delete f.dataset.busy; btn.disabled = false; btn.textContent = label; }
      if (typeof r === "function") { commit(); r(); } else if (r !== false) { closeSheet(); commit(); }
    };
    if (onOpen) onOpen(f);
    document.body.classList.add("sheet-open");
    requestAnimationFrame(() => sheet.classList.add("open"));
    if (sheetTrap) sheetTrap();
    sheetTrap = window.trapFocus ? trapFocus(sheet.querySelector(".as-panel")) : null;
    setTimeout(() => { const first = f.querySelector("input:not([type=date]),select"); if (first && matchMedia("(min-width: 700px)").matches) first.focus(); }, 250);
  }
  const SAVE_HERE = "<!--save-->"; // مكان زرار الحفظ لو فيه حاجة تحته (زي زرار المسح)
  const saveBtn = (t) => `<button class="btn btn-primary as-save" type="submit">${t}</button>`;
  let sheetTrap = null;
  function closeSheet() { if (!sheet) return; sheet.classList.remove("open"); document.body.classList.remove("sheet-open"); if (sheetTrap) { sheetTrap(); sheetTrap = null; } }

  const typeChips = (sel) => `<fieldset class="my-f"><legend>نوع الصيانة</legend><div class="chips-pick">${TYPES.map((t) => `<label class="pick"><input type="radio" name="type" value="${t}"${t === sel ? " checked" : ""} /><span>${t}</span></label>`).join("")}</div></fieldset>`;
  const bikeOf = (id) => { const d = data(); return d.bikes.find((b) => b.id === id) || d.bikes[0]; };
  // الشيت دايمًا على الموتوسيكل المفتوح، وبنكتب اسمه لو عنده أكتر من واحد
  const bikeNote = () => { const d = data(); return d.bikes.length > 1 ? `<p class="as-note">لموتوسيكل <bdi>${esc(bikeOf(curBike).model)}</bdi></p>` : ""; };

  // ---------- صور الفواتير و PDF (سجل الصيانة الموثّق) ----------
  const isPdf = (f) => f.type === "application/pdf" || /\.pdf$/i.test(f.name || "");
  const isImg = (f) => /^image\//.test(f.type || "") || /\.(jpe?g|png|webp|heic|heif)$/i.test(f.name || "");
  const docsOf = (x) => (Array.isArray(x && x.files) ? x.files : []);
  const fmtSize = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} ميجا` : `${Math.max(1, Math.round(n / 1024))} ك.ب`);

  // الصورة بتتصغّر (1600px) وبتتحفظ JPG — ده كمان بيشيل بيانات الموقع (EXIF) من الصورة
  function loadImg(file) {
    return new Promise((ok, no) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { URL.revokeObjectURL(u); ok(im); }; im.onerror = () => { URL.revokeObjectURL(u); no(new Error("img")); }; im.src = u; });
  }
  async function shrinkImage(file) {
    let src;
    try { src = await createImageBitmap(file, { imageOrientation: "from-image" }); } catch (e) { src = await loadImg(file); }
    const w0 = src.width || src.naturalWidth, h0 = src.height || src.naturalHeight;
    const k = Math.min(1, 1600 / Math.max(w0, h0));
    const c = document.createElement("canvas");
    c.width = Math.round(w0 * k); c.height = Math.round(h0 * k);
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(src, 0, 0, c.width, c.height);
    if (src.close) src.close();
    return await new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("blob"))), "image/jpeg", 0.82));
  }

  // بيرفع الملفات ويرجّع {ok: [...], failed: n}
  async function uploadDocs(logId, files, progress) {
    const ok = []; let failed = 0, missing = false;
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      if (progress) progress(files.length > 1 ? `بنرفع ${i + 1} من ${files.length}…` : "بنرفع الملف…");
      try {
        let blob, type, ext;
        if (isPdf(f)) { if (f.size > MAX_PDF) { failed++; toastMsg("ملف الـ PDF أكبر من 5 ميجا"); continue; } blob = f; type = "application/pdf"; ext = "pdf"; }
        else { blob = await shrinkImage(f); type = "image/jpeg"; ext = "jpg"; }
        const name = String(f.name || (ext === "pdf" ? "ملف.pdf" : "صورة.jpg")).slice(0, 80);
        if (isDemo()) { ok.push({ url: URL.createObjectURL(blob), name, type, size: blob.size }); continue; }
        const path = `${user.id}/${logId}/${Date.now().toString(36)}${uid()}.${ext}`;
        const { error } = await sb.storage.from(BUCKET).upload(path, blob, { contentType: type, upsert: false, cacheControl: "3600" });
        if (error) { failed++; if (/bucket/i.test(error.message || "")) missing = true; console.warn("[account] upload", error.message); continue; }
        ok.push({ path, name, type, size: blob.size, at: today() });
      } catch (e) { failed++; console.warn("[account] upload", e); }
    }
    if (failed) toastMsg(missing ? "رفع الفواتير لسه بيتفعّل — جرّب كمان شوية" : `${failed === 1 ? "ملف" : failed + " ملفات"} ما اترفعش — جرّب تاني`);
    return { ok, failed };
  }
  async function removeDocs(docs) {
    const paths = docs.map((x) => x.path).filter(Boolean);
    if (!paths.length || !sb || isDemo()) return;
    const { error } = await sb.storage.from(BUCKET).remove(paths);
    if (error) console.warn("[account] remove docs", error.message);
  }

  // روابط مؤقتة (ساعة) — لصاحب الحساب بس
  const signed = new Map(); // path → {url, exp}
  const fresh = (path) => { const h = signed.get(path); return h && h.exp > Date.now() ? h.url : ""; };
  async function signDocs(docs) {
    const need = docs.filter((x) => x.path && !fresh(x.path));
    if (need.length && sb && !isDemo()) {
      const { data: rows, error } = await sb.storage.from(BUCKET).createSignedUrls(need.map((x) => x.path), 3600);
      if (error) console.warn("[account] sign", error.message);
      (rows || []).forEach((r) => { if (r && r.signedUrl) signed.set(r.path, { url: r.signedUrl, exp: Date.now() + 50 * 60000 }); });
    }
    return docs.map((x) => x.url || fresh(x.path) || "");
  }
  async function docLink(x, download) {
    if (x.url) return x.url;
    if (!sb) throw new Error("no sb");
    const { data: r, error } = await sb.storage.from(BUCKET).createSignedUrl(x.path, 3600, download ? { download: x.name || true } : undefined);
    if (error) throw error;
    return r.signedUrl;
  }

  // اختيار الملفات جوه الشيت (معاينة + شيل)
  function docPickerHtml(max) {
    return `<div class="dpk" data-max="${max}">
        <div class="dpk-head"><span class="dpk-ico">${IC.clip}</span><div><b>صورة الفاتورة أو PDF</b><small>اختياري — بتثبت إن الصيانة اتعملت فعلًا وبترفع سعر بايكك وقت البيع</small></div></div>
        <div class="dpk-list"></div>
        <label class="dpk-add"><input type="file" accept="image/*,application/pdf" multiple /><span>${IC.plus}ضيف صورة أو PDF</span></label>
      </div>`;
  }
  function bindDocPicker(f) {
    const box = f.querySelector(".dpk"); if (!box) return () => [];
    const max = Number(box.dataset.max) || MAX_DOCS;
    const list = box.querySelector(".dpk-list"), input = box.querySelector("input[type=file]"), add = box.querySelector(".dpk-add");
    let picked = [];
    const draw = () => {
      picked.forEach((p) => { if (!p.prev && isImg(p.file) && !isPdf(p.file)) p.prev = URL.createObjectURL(p.file); });
      list.innerHTML = picked.map((p, i) => `<div class="dpk-item">${p.prev ? `<img src="${p.prev}" alt="" />` : `<span class="dpk-pdf">${IC.pdf}</span>`}<span class="dpk-name">${esc(p.file.name || "ملف")}<small>${fmtSize(p.file.size)}</small></span><button type="button" class="dpk-x" data-i="${i}" aria-label="شيل الملف">${IC.x}</button></div>`).join("");
      add.hidden = picked.length >= max;
      list.querySelectorAll(".dpk-x").forEach((b) => b.onclick = () => { const r = picked.splice(Number(b.dataset.i), 1)[0]; if (r && r.prev) URL.revokeObjectURL(r.prev); draw(); });
    };
    input.onchange = () => {
      const files = [...input.files]; input.value = "";
      for (const file of files) {
        if (picked.length >= max) { toastMsg(`أقصى حاجة ${max} ملفات`); break; }
        if (!isPdf(file) && !isImg(file)) { toastMsg("صور أو PDF بس"); continue; }
        if (isPdf(file) && file.size > MAX_PDF) { toastMsg("ملف الـ PDF أكبر من 5 ميجا"); continue; }
        picked.push({ file });
      }
      draw();
    };
    draw();
    return () => picked.map((p) => p.file);
  }

  // موتوسيكل جديد، أو تعديل واحد موجود (bikeId)
  function bikeSheet(bikeId) {
    const d = data(), b = bikeId ? d.bikes.find((x) => x.id === bikeId) : null;
    const val = (v) => (v == null || v === "" ? "" : ` value="${esc(v)}"`);
    openSheet(b ? "بيانات الموتوسيكل" : "ضيف موتوسيكلك", `
      ${b ? `<label>العداد دلوقتي (كم)<input name="km" inputmode="numeric" maxlength="9" placeholder="مثال: 29000" class="ltr"${val(b.km)} /></label>` : ""}
      <label>الموديل<input name="model" required maxlength="60" placeholder="مثال: Honda Hornet 600" autocomplete="off"${b ? val(b.model) : ""} /></label>
      <div class="row">
        <label>السنة<input name="year" inputmode="numeric" maxlength="4" placeholder="2008" class="ltr"${b ? val(b.year) : ""} /></label>
        ${b ? `<label>رقم اللوحة<input name="plate" maxlength="20" placeholder="اختياري"${val(b.plate)} /></label>` : `<label>العداد دلوقتي<input name="km" inputmode="numeric" maxlength="9" placeholder="اختياري" class="ltr" /></label>`}
      </div>
      ${b ? `${SAVE_HERE}<button type="button" class="my-danger" data-x>امسح الموتوسيكل ده</button>` : ""}`, (v, f) => {
      if (!v.model.trim()) { toastMsg("اكتب الموديل"); f.model.focus(); return false; }
      const y = num(v.year), n = { model: v.model.trim(), year: y ? String(y) : "", km: num(v.km) };
      if (b) { Object.assign(b, n, { plate: v.plate.trim() }); toastMsg("اتحفظت البيانات ✓"); return; }
      const id = uid(); d.bikes.push({ id, plate: "", ...n }); curBike = id;
      toastMsg("اتضاف الموتوسيكل ✓");
    }, (f) => {
      const x = f.querySelector("[data-x]");
      if (x) x.onclick = () => {
        if (!confirm(`تمسح ${b.model} ومواعيده وسجله وفواتيره؟ مش هينفع يرجعوا.`)) return;
        removeDocs(d.log.filter((l) => l.bikeId === b.id).flatMap(docsOf));
        d.bikes = d.bikes.filter((y) => y !== b); d.due = d.due.filter((y) => y.bikeId !== b.id); d.log = d.log.filter((y) => y.bikeId !== b.id);
        curBike = ""; closeSheet(); commit(); toastMsg("اتمسح الموتوسيكل ✓");
      };
    }, b ? "احفظ" : "ضيف الموتوسيكل");
  }

  // ---------- المواعيد الجاية ----------
  const SPAN = { 1: "بعد شهر", 2: "بعد شهرين", 3: "بعد 3 شهور", 6: "بعد 6 شهور", 12: "بعد سنة", 24: "بعد سنتين", 36: "بعد 3 سنين" };
  const spansOf = (type) => (type === "تجديد رخصة" ? [12, 24, 36] : type === "تغيير زيت" || type === "فلتر" ? [1, 2, 3, 6] : [3, 6, 12]);
  // اختيارات «المرة الجاية إمتى؟» محسوبة من آخر مرة اتعملت (from). اللي فات منها مش بيظهر
  function spanBtns(type, from) {
    const list = (base) => spansOf(type).map((n) => [n, addMonths(base, n)]).filter(([, x]) => daysLeft(x) >= 1);
    const all = list(from || today()), use = all.length ? all : list(today());
    return `<div class="my-spans">${use.map(([n, x]) => `<button type="button" data-span="${x}" data-type="${type}"><b>${SPAN[n]}</b><small>${fmtDate(x)}</small></button>`).join("")}</div>`;
  }
  function bindSpans(box) {
    box.querySelectorAll("[data-span]").forEach((b) => b.onclick = () => {
      const x = { id: uid(), bikeId: bikeOf(curBike).id, type: b.dataset.type, date: b.dataset.span, km: null };
      data().due.push(x); commit(); openRemind(x.id, true);
    });
  }
  // بعد تسجيل صيانة: سؤال واحد عن المرة الجاية
  function askNext(type, from) {
    openSheet("المرة الجاية إمتى؟", `
      <p class="as-note">${type} اتسجلت ✓ اختار ميعادها الجاي، وموبايلك يفكّرك قبلها.</p>
      ${spanBtns(type, from)}
      <button type="button" class="btn btn-ghost" data-other>اختار يوم تاني</button>
      <button type="button" class="my-quiet" data-no>مش دلوقتي</button>`, null, (f) => {
      bindSpans(f);
      f.querySelector("[data-other]").onclick = () => dueSheet(null, type);
      f.querySelector("[data-no]").onclick = closeSheet;
    }, "");
  }
  // ميعاد جديد، أو تعديل ميعاد موجود (dueId)
  function dueSheet(dueId, type) {
    const d = data(), x = dueId ? d.due.find((y) => y.id === dueId) : null;
    openSheet(x ? "عدّل الميعاد" : "ميعاد صيانة جاي", `${bikeNote()}
      ${x ? `<button type="button" class="btn btn-light" data-did>${IC.check}<span>عملتها، سجّلها</span></button>` : ""}
      ${typeChips(x ? x.type : type || "تغيير زيت")}
      <div class="row">
        <label>يوم إيه؟<input name="date" type="date" required value="${x ? x.date || "" : addMonths(today(), 1)}" /></label>
        <label>أو عند كام كم<input name="km" inputmode="numeric" maxlength="9" placeholder="اختياري" class="ltr"${x && x.km != null ? ` value="${x.km}"` : ""} /></label>
      </div>
      <label class="my-sw"><span class="sw-i">${IC.bell}</span><span class="sw-t"><b>تذكير الصيانة</b><small>موبايلك يفكّرك قبل الميعاد</small></span><input type="checkbox" role="switch" name="rem"${!x || x.remind != null ? " checked" : ""} /></label>
      ${x ? `${SAVE_HERE}<button type="button" class="my-danger" data-x>امسح الميعاد ده</button>` : ""}`, (v) => {
      if (!v.date) { toastMsg("اختار اليوم"); return false; }
      const y = x || { id: uid(), bikeId: bikeOf(curBike).id }, had = remKey(y);
      Object.assign(y, { type: v.type, date: v.date, km: num(v.km) });
      if (!x) d.due.push(y);
      toastMsg("اتحفظ الميعاد ✓");
      if (!v.rem) { delete y.remind; delete y.cal; delete y.remAt; return; }
      if (y.remind == null) y.remind = 3;
      if (daysLeft(y.date) >= 1 && !(y.cal && y.cal === had && had === remKey(y))) return () => openRemind(y.id, true);
    }, (f) => {
      const b = f.querySelector("[data-x]"), did = f.querySelector("[data-did]");
      if (did) did.onclick = () => addLog(x.type, x.id);
      if (b) b.onclick = () => { if (!confirm(`تمسح ميعاد ${x.type}؟`)) return; d.due = d.due.filter((y) => y !== x); closeSheet(); commit(); toastMsg("اتمسح الميعاد ✓"); };
    }, x ? "احفظ التعديل" : "احفظ الميعاد");
  }

  // ---------- تذكير الصيانة: بيتحط في تقويم موبايل صاحب الموتوسيكل ----------
  // على الميعاد: remind = قبلها بكام يوم، cal = الميعاد اللي اتحط في التقويم، remAt = يوم التذكير نفسه
  const REM = [[0, "في نفس اليوم"], [1, "قبلها بيوم"], [3, "قبلها بـ3 أيام"], [7, "قبلها بأسبوع"]];
  const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const APPLE = IOS || /Macintosh/.test(navigator.userAgent);
  const remKey = (x) => `${x.type}|${x.date}|${x.remind}`;
  const remDay = (x, n) => { const r = shift(x.date, -n), t = addDays(1); return r < t ? t : r; }; // أقرب يوم تذكير هو بكرة
  const remOn = (x) => x.remind != null && x.cal === remKey(x);
  function remLink(x, google) {
    const at = remDay(x, x.remind), bike = bikeOf(x.bikeId).model || "";
    if (!google) return `/api/mech?${new URLSearchParams({ op: "ics", t: Math.max(0, TYPES.indexOf(x.type)), d: x.date, r: at, b: bike, u: x.id })}`;
    const day = at.replace(/-/g, "");
    return `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: "TEMPLATE", text: `${x.type}: ${bike}`, dates: `${day}T100000/${day}T103000`, details: `الميعاد ${fmtDate(x.date)}. لما تعملها سجّلها هنا: https://www.yj-motor.space/account` })}`;
  }
  function openRemind(dueId, isNew) {
    const x = data().due.find((y) => y.id === dueId); if (!x) return;
    let n = x.remind == null ? 3 : x.remind;
    const main = APPLE ? "" : "1", other = APPLE ? "1" : ""; // data-cal: "" = ملف تقويم، "1" = تقويم جوجل
    const old = x.remAt && x.remAt >= today() && !remOn(x) ? x.remAt : ""; // ضاف تذكير قبل كده وغيّر الميعاد
    openSheet("تذكير الصيانة", `
      <p class="as-note">${isNew ? "الميعاد اتحفظ ✓ " : ""}${esc(x.type)}، ${fmtDate(x.date)}${old ? `<br />التذكير القديم (${fmtDay(old)}) لسه على موبايلك، امسحه من التقويم.` : ""}</p>
      <fieldset class="my-f my-rem"><legend>أفكّرك إمتى؟</legend><div class="chips-pick">${REM.filter(([k]) => k === 0 || daysLeft(x.date) > k).map(([k, t]) => `<label class="pick"><input type="radio" name="n" value="${k}" /><span>${t}</span></label>`).join("")}</div></fieldset>
      <p class="my-when">${IC.bell}<span></span></p>
      <a class="btn btn-primary as-save" data-cal="${main}">ضيف التذكير لموبايلك</a>
      <p class="my-hint">${IOS ? "هيفتحلك التقويم. دوس «إضافة» وخلاص." : APPLE ? "هينزّل ميعاد لتقويم الماك. افتحه ودوس «إضافة»." : "هيفتحلك تقويم جوجل. دوس «حفظ» وخلاص."}</p>
      ${APPLE ? `<a class="my-quiet" data-cal="${other}">بستخدم تقويم جوجل</a>` : ""}
      <button type="button" class="my-quiet" data-no>مش دلوقتي</button>`, null, (f) => {
      const radios = [...f.querySelectorAll("[name=n]")], links = [...f.querySelectorAll("[data-cal]")];
      if (!radios.some((r) => Number(r.value) === n)) n = Number(radios[radios.length - 1].value);
      const draw = () => {
        const y = { ...x, remind: n };
        f.querySelector(".my-when span").textContent = `التذكير هييجي ${fmtDay(remDay(y, n))}، الساعة 10 الصبح`;
        links.forEach((a) => { a.href = remLink(y, !!a.dataset.cal); if (a.dataset.cal) { a.target = "_blank"; a.rel = "noopener"; } });
      };
      radios.forEach((r) => { r.checked = Number(r.value) === n; r.onchange = () => { n = Number(r.value); draw(); }; });
      draw();
      links.forEach((a) => a.addEventListener("click", async (e) => {
        const go = !a.dataset.cal; if (go) e.preventDefault();
        x.remind = n; x.cal = remKey(x); x.remAt = remDay(x, n);
        render();
        const saved = !isDemo() && user ? saveMine() : null;
        f.querySelector(".my-hint").textContent = IOS && go ? "التقويم ما فتحش؟ دوس تاني، أو افتح الصفحة من سفاري." : "لو ما فتحش، دوس تاني.";
        f.querySelector("[data-no]").textContent = "تمام، ضفته";
        if (go) { await Promise.race([saved, new Promise((r) => setTimeout(r, 1500))]); location.href = a.href; } // الحفظ الأول، وبعدين نفتح التقويم
      }));
      f.querySelector("[data-no]").onclick = closeSheet;
    }, "");
  }

  function addLog(prefType, dueId) {
    const d = data(), b = bikeOf(curBike);
    let getFiles = null;
    openSheet("سجّل صيانة عملتها", `${bikeNote()}
      ${typeChips(prefType || "تغيير زيت")}
      <div class="row">
        <label>عملتها يوم إيه؟<input name="date" type="date" required max="${today()}" value="${today()}" /></label>
        <label>العداد كان كام؟<input name="km" inputmode="numeric" maxlength="9" placeholder="${b.km != null ? b.km : "اختياري"}" class="ltr" /></label>
      </div>
      <details class="my-more"><summary>${IC.clip}<span>ضيف ملاحظات أو صورة الفاتورة</span>${IC.down}</summary><div>
        <label>ملاحظات<textarea name="notes" maxlength="300" placeholder="اتغير إيه؟ عند مين؟ بكام؟"></textarea></label>
        ${docPickerHtml(MAX_DOCS)}
      </div></details>`, async (v, f, progress) => {
      if (!v.date) { toastMsg("اختار اليوم"); return false; }
      if (v.date > today()) { toastMsg("اليوم ده لسه ما جاش. اختار يوم فات أو النهارده"); return false; }
      const km = num(v.km), id = uid();
      const files = getFiles ? getFiles() : [];
      const up = files.length ? await uploadDocs(id, files, progress) : { ok: [] };
      d.log.push({ id, bikeId: b.id, date: v.date, type: v.type, km, notes: v.notes.trim(), files: up.ok });
      if (km != null && (b.km == null || km > b.km)) b.km = km; // آخر عداد معروف
      if (dueId) d.due = d.due.filter((x) => x.id !== dueId);   // الميعاد اتعمل خلاص
      if (!up.failed) toastMsg(up.ok.length ? "اتسجلت الصيانة بالفاتورة ✓" : "اتسجلت الصيانة ✓");
      if (!d.due.some((x) => x.bikeId === b.id && x.type === v.type)) return () => askNext(v.type, v.date);
    }, (f) => { getFiles = bindDocPicker(f); }, "سجّل الصيانة");
  }

  // ضيف فاتورة لصيانة متسجلة قبل كده
  function addDocs(logId) {
    const d = data(), x = d.log.find((y) => y.id === logId);
    if (!x) return;
    const room = MAX_DOCS - docsOf(x).length;
    if (room <= 0) { toastMsg(`أقصى حاجة ${MAX_DOCS} ملفات للصيانة`); return; }
    let getFiles = null;
    openSheet(`فاتورة ${x.type}`, `<p class="as-note">${esc(x.type)} · ${fmtDate(x.date)}${x.km != null ? ` · ${fmtKm(x.km)}` : ""}</p>${docPickerHtml(room)}`, async (v, f, progress) => {
      const files = getFiles ? getFiles() : [];
      if (!files.length) { toastMsg("اختار صورة أو PDF الأول"); return false; }
      const up = await uploadDocs(x.id, files, progress);
      if (!up.ok.length) return false;
      x.files = [...docsOf(x), ...up.ok];
      if (!up.failed) toastMsg("اتضافت الفاتورة ✓");
    }, (f) => { getFiles = bindDocPicker(f); });
  }

  // ---------- views ----------
  const G_ICON = `<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2A11.9 11.9 0 0 1 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3a12 12 0 0 1-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>`;
  const BIKE_SVG = IC.bike;

  function soonSection() {
    return `<section class="acc-soon2" aria-label="شغالين عليها">
      <h3>شغالين عليها</h3>
      <ul>${SOON.map((t) => `<li aria-disabled="true"><span>${t}</span><em>قريبًا</em></li>`).join("")}</ul>
    </section>`;
  }

  function viewLogin() {
    root.innerHTML = `
      <section class="acc-login">
        <div class="al-badge" aria-hidden="true">${BIKE_SVG}</div>
        <h1>حسابك على <span>YJ</span></h1>
        <p class="acc-sub">موتوسيكلاتك، مواعيد الصيانة الجاية، وسجل الصيانة كله في مكان واحد.</p>
        <ul class="al-perks">
          <li><span class="pk-ico">${IC.cal}</span>موبايلك يفكّرك بميعاد الزيت والرخصة</li>
          <li><span class="pk-ico">${IC.clip}</span>سجل صيانة بصور الفواتير و PDF، وتطلّع منه نسخة للمشتري</li>
        </ul>
        ${L.inApp ? `<p class="acc-fine al-note">الدخول بحساب جوجل، وجوجل مش بيفتح من جوه التطبيق ده. دوس <b>•••</b> فوق واختار «افتح في المتصفح»، أو افتح <b dir="ltr" style="white-space:nowrap">yj-motor.space/account</b> في كروم أو سفاري.</p>`
        : `<a class="btn acc-google" id="gLogin">${G_ICON}<span>ادخل بحساب جوجل</span></a>
        <p class="acc-fine al-note" role="status">${loginNote || "بضغطة واحدة، من غير باسورد."}</p>`}
        <div class="acc-or"><span>أو</span></div>
        <button class="btn acc-demo" type="button" id="tryDemo">شوف حساب تجريبي</button>
      </section>
      ${soonSection()}`;
    const g = document.getElementById("gLogin"); if (g) L.button(g, "/account", (t) => { root.querySelector(".al-note").textContent = t; });
    document.getElementById("tryDemo").onclick = startDemo;
  }
  function viewLoading() { root.innerHTML = `<div class="acc-loading"><span class="spin" aria-hidden="true"></span>بنجهّز حسابك…</div>`; }

  function topBar() {
    const meta = (user && user.user_metadata) || {};
    const name = isDemo() ? "" : String(meta.full_name || meta.name || "").split(" ")[0];
    const avatar = !isDemo() && meta.avatar_url ? `<img src="${esc(meta.avatar_url)}" alt="" referrerpolicy="no-referrer" />` : `<span>${esc((name || "Y").slice(0, 1))}</span>`;
    return `<section class="acc-top">
        <div class="at-av" aria-hidden="true">${avatar}</div>
        <div class="at-hi"><b>${isDemo() ? "حساب تجريبي" : name ? `أهلًا يا ${esc(name)}` : "أهلًا بيك"}</b></div>
        <button class="my-set" type="button" id="settings">${IC.gear}<span>الإعدادات</span></button>
      </section>
      ${isDemo() ? `<p class="acc-banner">ده حساب تجريبي للعرض، أي تعديل هنا مش بيتحفظ.</p>` : ""}`;
  }
  // كل اللي مش يومي في مكان واحد: موتوسيكل تاني، البيانات، الخروج، حذف الحساب
  function openSettings() {
    const d = data(), has = d.bikes.length > 0, row = (id, ic, t, cls = "") => `<button type="button" class="my-opt${cls}" data-set="${id}">${ic}<span>${t}</span></button>`;
    openSheet("الإعدادات", `
      ${has ? row("edit", IC.bike, "عدّل بيانات الموتوسيكل") + row("add", IC.plus, "ضيف موتوسيكل تاني") : ""}
      ${row("out", OUT_ICON, isDemo() ? "اخرج من التجربة" : "سجّل خروج")}
      ${isDemo() || !user || !sb ? "" : row("del", IC.x, "احذف حسابي وكل بياناتي", " bad")}`, null, (f) => {
      const on = (k, fn) => { const b = f.querySelector(`[data-set=${k}]`); if (b) b.onclick = fn; };
      on("edit", () => bikeSheet(bikeOf(curBike).id));
      on("add", () => bikeSheet());
      on("out", () => { closeSheet(); logout(); });
      on("del", () => { closeSheet(); openDeleteDialog(); });
    }, "");
  }
  const OUT_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3"/><path d="M14 17l5-5-5-5"/><path d="M19 12H8"/></svg>`;
  const bindTop = () => { document.getElementById("settings").onclick = openSettings; };

  function viewFail() {
    root.innerHTML = `<section class="acc-onboard"><h1>بياناتك ما جتش</h1><p>النت قطع وإحنا بنفتح حسابك. بياناتك محفوظة، جرّب تاني.</p><button class="btn btn-primary ob-btn" type="button" id="again">جرّب تاني</button></section>`;
    document.getElementById("again").onclick = async () => { busy = true; loadFail = false; render(); await loadMine(); busy = false; render(); };
  }

  // حساب حقيقي فاضي: أول حاجة «ضيف موتوسيكلك»
  function viewOnboard() {
    root.innerHTML = `${topBar()}
      <section class="acc-onboard">
        <div class="ob-ico" aria-hidden="true">${BIKE_SVG}</div>
        <h1>ضيف موتوسيكلك</h1>
        <p>اكتب الموديل والسنة، وبعدها تقدر تحط مواعيد الزيت والرخصة وتسجّل كل صيانة بتعملها.</p>
        <button class="btn btn-primary ob-btn" type="button" id="obAdd">${IC.plus}<span>ضيف موتوسيكلك</span></button>
        <small>بياخد أقل من دقيقة</small>
      </section>`;
    document.getElementById("obAdd").onclick = () => bikeSheet();
    bindTop();
  }

  function dueState(x) {
    const b = data().bikes.find((y) => y.id === x.bikeId);
    if (b && x.km != null && b.km != null && b.km >= x.km) return { cls: "late", txt: "العداد وصل" };
    if (!x.date) return { cls: "", txt: "" };
    const n = daysLeft(x.date);
    if (n < 0) return { cls: "late", txt: lateTxt(-n) };
    if (n <= 14) return { cls: "near", txt: daysTxt(n) };
    return { cls: "ok", txt: daysTxt(n) };
  }

  // العداد: خانات زي عداد الموتوسيكل، والأصفار اللي قدام باهتة
  function odo(km) {
    if (km == null) return `<span class="od-none">اكتب العداد</span>`;
    const t = String(km), s = t.padStart(6, "0"), z = s.length - t.length;
    return `<span class="od-w" dir="ltr" style="--n:${s.length}">${[...s].map((c, i) => `<i${i < z ? ' class="z"' : ""}>${c}</i>`).join("")}</span><span class="od-u">كم</span>`;
  }

  // الصفحة كلها عن موتوسيكل واحد، ومتقسمة جزئين: اللي جاي، واللي اتعمل
  function viewDash() {
    const d = data(), known = new Set(d.bikes.map((b) => b.id));
    const mineOf = (list, b) => list.filter((x) => x.bikeId === b.id || (b === d.bikes[0] && !known.has(x.bikeId)));
    const dueOf = (b) => mineOf(d.due, b).map((x) => ({ x, st: dueState(x) })).sort((p, q) => (q.st.txt === "العداد وصل") - (p.st.txt === "العداد وصل") || (p.x.date || "9999").localeCompare(q.x.date || "9999"));
    if (!known.has(curBike)) curBike = (d.bikes.find((b) => dueOf(b).some((y) => y.st.cls === "late")) || d.bikes[0]).id;
    const b = d.bikes.find((x) => x.id === curBike), due = dueOf(b);
    const log = mineOf(d.log, b).sort((p, q) => (q.date || "").localeCompare(p.date || ""));
    const next = due[0], rest = due.slice(1), shown = logAll ? log : log.slice(0, 5);
    const canRem = (x) => x.date && daysLeft(x.date) >= 1 && !remOn(x);
    const when = (x) => `${fmtDate(x.date)}${x.km != null ? `، أو عند ${fmtKm(x.km)}` : ""}`;
    const remLine = (x) => (remOn(x) && x.remAt >= today() ? `<p class="mn-rem">${IC.bell}<span>التذكير ${fmtDay(x.remAt)}</span></p>` : "");
    const lastOil = log.find((x) => x.type === "تغيير زيت");

    root.innerHTML = `${topBar()}
      ${d.bikes.length > 1 ? `<div class="my-bikes" role="group" aria-label="موتوسيكلاتك">${d.bikes.map((y) => `<button type="button" data-bike="${y.id}" aria-pressed="${y === b}"><bdi>${esc(y.model)}</bdi>${y !== b && dueOf(y).some((q) => q.st.cls === "late") ? `<i><span class="sr">فيه ميعاد متأخر</span></i>` : ""}</button>`).join("")}</div>` : ""}

      <section class="my-bike">
        <h1 dir="auto">${esc(b.model)}</h1>
        ${b.year || b.plate ? `<p>${b.year ? `موديل <span class="ltr">${esc(b.year)}</span>` : ""}${b.year && b.plate ? "، " : ""}${b.plate ? `لوحة <bdi>${esc(b.plate)}</bdi>` : ""}</p>` : ""}
        <button type="button" class="my-odo" id="odo" aria-label="${b.km != null ? `العداد ${b.km} كيلومتر. حدّثه` : "اكتب العداد"}">${odo(b.km)}${b.km != null ? `<span class="od-e">حدّث العداد</span>` : ""}</button>
      </section>

      <section class="my-sec" aria-labelledby="hNext">
        <h2 id="hNext">الصيانة الجاية</h2>
        ${next ? `<div class="my-next ${next.st.cls}">
          <button type="button" class="mn-edit" data-edit="${next.x.id}">عدّل</button>
          <p class="mn-when">${next.st.txt}</p>
          <h3>${esc(next.x.type)}</h3>
          <p class="mn-date">${when(next.x)}</p>
          ${remLine(next.x)}
          <div class="mn-act"><button type="button" class="btn btn-light" data-done="${next.x.id}">${IC.check}<span>عملتها</span></button>${canRem(next.x) ? `<button type="button" class="btn btn-ghost" data-rem="${next.x.id}">${IC.bell}<span>فكّرني</span></button>` : ""}</div>
        </div>
        ${rest.length ? `<ul class="my-list">${rest.map(({ x, st }) => `<li><button type="button" class="ml-row" data-edit="${x.id}"><span class="ml-i">${ICON[x.type] || IC.wrench}</span><span class="ml-t"><b>${esc(x.type)}</b><small>${fmtDate(x.date)}</small></span>${remOn(x) && x.remAt >= today() ? `<span class="ml-bell">${IC.bell}<span class="sr">التذكير شغال</span></span>` : ""}<span class="due-tag ${st.cls}">${st.txt}</span></button></li>`).join("")}</ul>` : ""}
        <button type="button" class="my-add" id="addDue">${IC.plus}<span>ضيف ميعاد</span></button>`
      : `<div class="my-ask">
          <h3>الزيت الجاي إمتى؟</h3>
          <p>${lastOil ? `آخر مرة كانت ${fmtDate(lastOil.date)}. ` : ""}اختار ميعاد، وموبايلك يفكّرك قبلها.</p>
          ${spanBtns("تغيير زيت", lastOil && lastOil.date)}
          <button type="button" class="my-add" id="addDue">${IC.plus}<span>رخصة أو صيانة تانية</span></button>
        </div>`}
      </section>

      <section class="my-sec" aria-labelledby="hLog">
        <h2 id="hLog">الصيانة اللي عملتها</h2>
        <button type="button" class="btn btn-primary my-main" id="addLog">${IC.wrench}<span>سجّل صيانة عملتها</span></button>
        ${log.length ? `<ul class="my-list">${shown.map((x) => { const docs = docsOf(x); return `<li><details data-l="${x.id}"${openLogs.has(x.id) ? " open" : ""}>
          <summary class="ml-row"><span class="ml-i">${ICON[x.type] || IC.wrench}</span><span class="ml-t"><b>${esc(x.type)}</b><small>${fmtDate(x.date)}${x.km != null ? `، ${fmtKm(x.km)}` : ""}</small></span>${isReviewed(x) ? `<span class="vf-badge yj">${IC.shield}متراجعة من YJ</span>` : docs.length ? `<span class="vf-badge">${IC.shield}بفاتورة</span>` : ""}<span class="ml-go">${IC.down}</span></summary>
          <div class="ml-more">
            ${x.notes ? `<p>${esc(x.notes)}</p>` : ""}
            ${docs.length ? `<div class="lg-docs">${docs.map((f, i) => `<button type="button" class="lg-doc" data-log="${x.id}" data-i="${i}" aria-label="افتح ${isPdf(f) ? "ملف الـ PDF" : "صورة الفاتورة"}">${isPdf(f) ? `<span class="lg-pdf">${IC.pdf}<small>PDF</small></span>` : `<img alt="" data-doc="${x.id}:${i}" />`}</button>`).join("")}</div>` : `<p class="ml-tip">صورة الفاتورة بتخلّي المشتري يصدّق إن الصيانة اتعملت.</p>`}
            <div class="ml-act">${docs.length < MAX_DOCS ? `<button type="button" class="btn btn-ghost" data-adddoc="${x.id}">${IC.clip}<span>${docs.length ? "ضيف فاتورة تانية" : "ضيف صورة الفاتورة"}</span></button>` : ""}<button type="button" class="my-danger" data-dellog="${x.id}">امسحها</button></div>
          </div></details></li>`; }).join("")}</ul>
        ${log.length > shown.length ? `<button type="button" class="my-add" id="logAll">${IC.down}<span>ورّيني الباقي (${log.length - shown.length})</span></button>` : ""}
        <button type="button" class="my-add" id="report">${IC.report}<span>اطلع السجل PDF للمشتري</span></button>`
      : `<p class="my-empty">لسه مفيش صيانة متسجلة. كل صيانة تسجّلها بتثبت للمشتري إن بايكك متراعي.</p>`}
      </section>

      ${partsSection(d)}
      ${subSection(d, log)}`;

    const on = (sel, fn) => root.querySelectorAll(sel).forEach((el) => { el.onclick = () => fn(el); });
    bindTop(); bindSpans(root); hydrateThumbs(d);
    const tab = root.querySelector(".my-bikes [aria-pressed=true]"), bar = tab && tab.parentNode;
    if (bar) bar.scrollLeft += tab.getBoundingClientRect().left - bar.getBoundingClientRect().left - (bar.clientWidth - tab.offsetWidth) / 2;
    on("#odo", () => bikeSheet(b.id));
    on("#addDue", () => dueSheet());
    on("#addLog", () => addLog());
    on("#logAll", () => { logAll = true; render(); });
    on("#report", () => openReport(b.id));
    on("[data-bike]", (el) => { curBike = el.dataset.bike; logAll = false; render(); });
    on("[data-done]", (el) => { const x = d.due.find((y) => y.id === el.dataset.done); if (x) addLog(x.type, x.id); });
    on("[data-rem]", (el) => openRemind(el.dataset.rem));
    on("[data-edit]", (el) => dueSheet(el.dataset.edit));
    on("[data-adddoc]", (el) => addDocs(el.dataset.adddoc));
    on(".lg-doc", (el) => openDoc(el.dataset.log, Number(el.dataset.i)));
    on("[data-dellog]", (el) => {
      const x = d.log.find((y) => y.id === el.dataset.dellog); if (!x) return;
      if (!confirm(`تمسح ${x.type} ${fmtDate(x.date)}${docsOf(x).length ? " والفواتير اللي عليها" : ""}؟`)) return;
      removeDocs(docsOf(x)); d.log = d.log.filter((y) => y !== x); commit(); toastMsg("اتمسحت الصيانة ✓");
    });
    root.querySelectorAll("details[data-l]").forEach((el) => el.addEventListener("toggle", () => { openLogs[el.open ? "add" : "delete"](el.dataset.l); }));
  }

  // ---------- الاشتراك (متوقف: بيظهر بس للي كان مشترك ولسه مدته ما خلصتش) ----------
  function subSection(d, log) {
    if (!sub || isDemo()) return "";
    const email = (user && user.email) || "";
    const pend = log.filter((x) => docsOf(x).length && !isReviewed(x));
    const lines = pend.slice(0, 15).map((x) => `- ${x.type} · ${fmtDate(x.date)} (${docsOf(x).length} ملف)`).join("\n");
    const waReview = `https://wa.me/${WA_NUM}?text=${encodeURIComponent(`⭐ مشترك YJ — عايز مراجعة فواتير سجل الصيانة.\nإيميل حسابي: ${email}\n${lines}`)}`;
    const waPrio = `https://wa.me/${WA_NUM}?text=${encodeURIComponent(`⭐ مشترك YJ — إيميل حسابي: ${email}\n`)}`;
    return `<section class="sub-on">
        <div class="so-top"><span class="so-ico">${IC.star}</span><div><b>اشتراك YJ مفعّل</b><small>لحد ${fmtDate(sub.until)}</small></div></div>
        <div class="so-actions">
          ${pend.length ? `<a class="btn btn-primary" href="${waReview}" target="_blank" rel="noopener">${IC.shield}<span>اطلب مراجعة الفواتير (${pend.length})</span></a>` : `<span class="so-done">${IC.check}${log.some(isReviewed) ? "كل فواتيرك متراجعة" : "ارفع فاتورة مع أي صيانة وبعدها اطلب مراجعتها"}</span>`}
          <a class="btn btn-ghost" href="${waPrio}" target="_blank" rel="noopener">كلّم YJ (أولوية)</a>
        </div>
      </section>`;
  }

  // ---------- قطع غيار لموتوسيكلك (من داتا المتجر parts.js) ----------
  const WA_NUM = "201041322971";
  const fmtEGP = (n) => Number(n).toLocaleString("en-US");
  const UNI_PICKS = [283, 297, 345, 281, 300, 308];
  function partsSection(d) {
    if (typeof PARTS === "undefined" || typeof PART_BIKES === "undefined" || !d.bikes.length) return "";
    const avail = PARTS.filter((p) => p && p.name && p.status !== "out" && partDept(p) === "parts");
    let bike = d.bikes[0], fitKey = "";
    for (const b of d.bikes) { const m = PART_BIKES.find((x) => x.model && x.model.test(b.model || "")); if (m) { bike = b; fitKey = m.key; break; } }
    const fit = fitKey ? avail.filter((p) => partBikeOf(p) === fitKey) : [];
    const uni = avail.filter((p) => partBikeOf(p) === "uni");
    const pool = [...fit, ...UNI_PICKS.map((c) => uni.find((p) => p.code === c)), ...[...uni].sort((a, b) => b.code - a.code)];
    const show = pool.filter((p, i) => p && p.photos > 0 && pool.indexOf(p) === i).slice(0, 6);
    if (!show.length) return "";
    const model = `<span class="ltr">${esc(bike.model)}</span>`;
    const price = (p) => (p.price ? `${p.priceMax ? "من " : ""}${fmtEGP(p.price)} <small>ج.م</small>` : "اسأل على السعر");
    const wa = `https://wa.me/${WA_NUM}?text=${encodeURIComponent(`السلام عليكم، عايز قطعة لموتوسيكلي ${bike.model}${bike.year ? " " + bike.year : ""}: `)}`;
    return `<section class="sec2 p4u" aria-label="قطع غيار لموتوسيكلك">
        <div class="sec2-head"><h2>قطع غيار لموتوسيكلك</h2><a class="p4-all" href="/parts?d=parts">المتجر ←</a></div>
        <div class="p4-card">
          <div class="p4-top"><span class="p4-ico">${IC.wrench}</span><div><b>${fit.length ? `${fit.length} ${fit.length === 1 ? "قطعة" : "قطع"} على مقاس ${model}` : `قطع تركب على ${model}`}</b><small>${fit.length ? `+ ${uni.length} قطعة يونيفرسال تركب على أي بايك` : `${uni.length} قطعة يونيفرسال · ولو مش لاقي اللي محتاجه نجيبهولك`}</small></div></div>
          <div class="p4-rail">${show.map((p) => `<a class="p4-item" href="/parts?d=parts&q=${p.code}"><span class="p4-img"><img src="images/parts/${p.code}-1.jpg" alt="" loading="lazy" decoding="async" />${fit.includes(p) ? `<i>على مقاسك</i>` : ""}</span><b>${esc(p.name)}</b><span class="p4-price">${price(p)}</span></a>`).join("")}</div>
          <div class="p4-actions">
            <a class="btn btn-primary" href="/parts?d=parts">${IC.wrench}<span>كل قطع الغيار</span></a>
            <a class="btn btn-ghost" href="${wa}" target="_blank" rel="noopener">مش لاقيها؟ اطلبها</a>
          </div>
        </div>
      </section>`;
  }

  // صور الفواتير الصغيرة في السجل
  async function hydrateThumbs(d) {
    const imgs = [...root.querySelectorAll("img[data-doc]")];
    if (!imgs.length) return;
    const refs = imgs.map((im) => { const [id, i] = im.dataset.doc.split(":"); const x = d.log.find((y) => y.id === id); return x ? docsOf(x)[Number(i)] : null; });
    let urls = [];
    try { urls = await signDocs(refs.filter(Boolean)); } catch (e) { return; }
    let k = 0;
    imgs.forEach((im, j) => { if (!refs[j]) return; const u = urls[k++]; if (u) im.src = u; else im.closest(".lg-doc").classList.add("broken"); });
  }

  // ---------- عرض الفاتورة (صورة أو PDF) ----------
  let dv = null, dvTrap = null;
  function closeDoc() { if (!dv) return; dv.classList.remove("open"); document.body.classList.remove("sheet-open"); if (dvTrap) { dvTrap(); dvTrap = null; } }
  async function openDoc(logId, i) {
    const d = data(), x = d && d.log.find((y) => y.id === logId), f = x && docsOf(x)[i];
    if (!f) return;
    if (!dv) {
      dv = document.createElement("div");
      dv.className = "doc-view";
      dv.innerHTML = `<div class="dv-box" role="dialog" aria-modal="true" aria-label="الفاتورة"><div class="dv-head"><b class="dv-title"></b><button type="button" class="as-x dv-x" aria-label="قفل">×</button></div><div class="dv-body"></div><div class="dv-actions"></div></div>`;
      document.body.appendChild(dv);
      dv.addEventListener("click", (e) => { if (e.target === dv || e.target.closest(".dv-x")) closeDoc(); });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape" && dv.classList.contains("open")) closeDoc(); });
    }
    const body = dv.querySelector(".dv-body"), act = dv.querySelector(".dv-actions");
    dv.querySelector(".dv-title").textContent = `${x.type} · ${fmtDate(x.date)}`;
    body.innerHTML = `<div class="acc-loading"><span class="spin" aria-hidden="true"></span>بنفتح الملف…</div>`;
    act.innerHTML = "";
    dv.classList.add("open"); document.body.classList.add("sheet-open");
    dvTrap = window.trapFocus ? trapFocus(dv.querySelector(".dv-box")) : null;
    let view = "", dl = "";
    try { view = (await signDocs([f]))[0] || await docLink(f); dl = f.url ? f.url : await docLink(f, true); } catch (e) { console.warn("[account] open doc", e); }
    if (!view) { body.innerHTML = `<p class="dv-err">مقدرناش نفتح الملف دلوقتي. اتأكد من النت وجرّب تاني.</p>`; return; }
    const pdf = isPdf(f);
    body.innerHTML = pdf ? `<div class="dv-pdf">${IC.pdf}<b>${esc(f.name || "ملف PDF")}</b>${f.size ? `<small>${fmtSize(f.size)}</small>` : ""}</div>` : `<img src="${view}" alt="فاتورة ${esc(x.type)}" />`;
    act.innerHTML = `<a class="btn btn-primary" href="${view}" target="_blank" rel="noopener">${pdf ? "افتح الـ PDF" : "افتح بالحجم الكامل"}</a>
      <a class="btn btn-ghost" href="${dl}" download="${esc(f.name || "")}">${IC.download}<span>تحميل</span></a>
      <button type="button" class="btn dv-del">امسح</button>`;
    act.querySelector(".dv-del").onclick = () => {
      if (!confirm("تمسح الفاتورة دي؟")) return;
      removeDocs([f]);
      x.files = docsOf(x).filter((y) => y !== f);
      closeDoc(); commit(); toastMsg("اتمسحت ✓");
    };
  }

  // ---------- نسخة السجل (تتطبع أو تتحفظ PDF من المتصفح) ----------
  let rp = null;
  function closeReport() { if (!rp) return; rp.classList.remove("open"); document.body.classList.remove("sheet-open", "printing"); }
  async function openReport(bikeId) {
    const d = data(); if (!d) return;
    const bikes = bikeId ? d.bikes.filter((b) => b.id === bikeId) : d.bikes;
    const logsOf = (b) => d.log.filter((x) => x.bikeId === b.id).sort((a, c) => (c.date || "").localeCompare(a.date || ""));
    if (!rp) {
      rp = document.createElement("div");
      rp.className = "acc-report";
      document.body.appendChild(rp);
      document.addEventListener("keydown", (e) => { if (e.key === "Escape" && rp.classList.contains("open")) closeReport(); });
      window.addEventListener("afterprint", () => document.body.classList.remove("printing"));
    }
    rp.innerHTML = `<div class="rp-actions"><button type="button" class="btn btn-primary rp-print" disabled>${IC.print}<span>بنجهّز النسخة…</span></button><button type="button" class="btn btn-ghost rp-x">قفل</button><small>من شاشة الطباعة اختار «حفظ كـ PDF» أو «Save as PDF».</small></div><div class="rp-paper"></div>`;
    rp.classList.add("open"); document.body.classList.add("sheet-open"); rp.scrollTop = 0;
    rp.querySelector(".rp-x").onclick = closeReport;
    const docs = bikes.flatMap((b) => logsOf(b).flatMap(docsOf));
    let urls = [];
    try { urls = await signDocs(docs); } catch (e) { urls = []; }
    const urlOf = (f) => urls[docs.indexOf(f)] || "";
    const paper = rp.querySelector(".rp-paper");
    paper.innerHTML = `
      <header class="rp-head">
        <div class="rp-brand"><span class="rp-mark">YJ</span><span>MOTORCYCLES</span></div>
        <div class="rp-title"><h1>سجل صيانة</h1><small>النسخة دي اتعملت ${fmtDate(today())}</small></div>
      </header>
      ${bikes.map((b) => {
        const L = logsOf(b), vf = L.filter((x) => docsOf(x).length).length;
        const lastKm = L.reduce((m, x) => (x.km != null && x.km > m ? x.km : m), b.km != null ? b.km : 0);
        return `<section class="rp-bike">
          <h2><span class="ltr">${esc(b.model)}</span>${b.year ? ` <small>موديل <span class="ltr">${esc(b.year)}</span></small>` : ""}</h2>
          <div class="rp-stats">
            <div><b>${L.length}</b><small>صيانة متسجلة</small></div>
            <div><b>${vf}</b><small>بفاتورة أو PDF</small></div>
            <div><b>${lastKm ? `<span class="ltr">${fmtEGP(lastKm)}</span>` : "—"}</b><small>آخر عداد (كم)</small></div>
            <div><b>${L[0] ? fmtDate(L[0].date) : "—"}</b><small>آخر صيانة</small></div>
          </div>
          ${L.length ? `<table class="rp-table"><thead><tr><th>التاريخ</th><th>الصيانة</th><th>العداد</th><th>ملاحظات</th><th>الإثبات</th></tr></thead><tbody>
            ${L.map((x) => { const n = docsOf(x).length; return `<tr><td>${fmtDate(x.date)}</td><td><b>${esc(x.type)}</b></td><td>${x.km != null ? `<span class="ltr">${fmtEGP(x.km)}</span>` : "—"}</td><td>${esc(x.notes || "—")}</td><td>${isReviewed(x) ? `<span class="rp-ok rp-yj">✓ متراجعة من YJ</span>` : n ? `<span class="rp-ok">✓ ${n === 1 ? "فاتورة" : n + " ملفات"}</span>` : "—"}</td></tr>`; }).join("")}
          </tbody></table>` : `<p class="rp-empty">مفيش صيانات متسجلة للموتوسيكل ده لسه.</p>`}
          ${vf ? `<h3>الفواتير</h3><div class="rp-docs">${L.flatMap((x) => docsOf(x).map((f) => isPdf(f)
              ? `<div class="rp-pdf">${IC.pdf}<div><b>${esc(x.type)} · ${fmtDate(x.date)}</b><small>ملف PDF: ${esc(f.name || "")} — صاحب الموتوسيكل يقدر يفتحه من حسابه</small></div></div>`
              : `<figure>${urlOf(f) ? `<img src="${urlOf(f)}" alt="" />` : `<span class="rp-miss">الصورة مش متاحة دلوقتي</span>`}<figcaption>${esc(x.type)} · ${fmtDate(x.date)}</figcaption></figure>`)).join("")}</div>` : ""}
        </section>`;
      }).join("")}
      <footer class="rp-foot">السجل ده بيكتبه صاحب الموتوسيكل بنفسه على حسابه في موقع YJ، والفواتير مرفوعة منه.${bikes.some((b) => logsOf(b).some(isReviewed)) ? " علامة «متراجعة من YJ» معناها إن YJ شاف الفاتورة واتأكد إنها ماشية مع الصيانة المكتوبة، ومش ضمان على حالة الموتوسيكل." : ""} · yj-motor.space</footer>`;
    // نستنى الصور تحمّل قبل الطباعة (بحد أقصى 8 ثواني)
    const imgs = [...paper.querySelectorAll("img")];
    await Promise.race([Promise.all(imgs.map((im) => (im.complete ? 0 : new Promise((r) => { im.onload = im.onerror = r; })))), new Promise((r) => setTimeout(r, 8000))]);
    const pb = rp.querySelector(".rp-print");
    pb.disabled = false; pb.querySelector("span").textContent = "احفظ PDF أو اطبع";
    pb.onclick = () => { document.body.classList.add("printing"); window.print(); };
  }

  // ---------- حذف الحساب (للمستخدم المسجل بس — مش للحساب التجريبي) ----------
  let delDlg;
  function openDeleteDialog() {
    if (!delDlg) {
      delDlg = document.createElement("div");
      delDlg.className = "del-dlg";
      delDlg.innerHTML = `<div class="dd-box" role="alertdialog" aria-modal="true" aria-labelledby="ddTitle" aria-describedby="ddText">
          <div class="dd-ico" aria-hidden="true">!</div>
          <h3 id="ddTitle">متأكد إنك عايز تحذف حسابك؟</h3>
          <p id="ddText">ده هيشيل حساب جوجل بتاعك وكل موتوسيكلاتك وسجل الصيانة والفواتير. مش هينفع نرجّعها.</p>
          <p class="dd-err" role="alert" hidden>حصلت مشكلة، حسابك مااتحذفش. جرب تاني.</p>
          <div class="dd-actions">
            <button class="dd-cancel" type="button">إلغاء</button>
            <button class="dd-yes" type="button">أيوه، احذف</button>
          </div>
        </div>`;
      document.body.appendChild(delDlg);
      delDlg.addEventListener("click", (e) => { if (e.target === delDlg && !delDlg.classList.contains("busy")) closeDeleteDialog(); });
      delDlg.querySelector(".dd-cancel").onclick = closeDeleteDialog;
      delDlg.querySelector(".dd-yes").onclick = deleteAccount;
      document.addEventListener("keydown", (e) => { if (e.key === "Escape" && delDlg.classList.contains("open") && !delDlg.classList.contains("busy")) closeDeleteDialog(); });
    }
    delDlg.querySelector(".dd-err").hidden = true;
    delDlg.classList.remove("busy");
    delDlg.querySelector(".dd-yes").textContent = "أيوه، احذف";
    delDlg.classList.add("open");
    delTrap = window.trapFocus ? trapFocus(delDlg.querySelector(".dd-box")) : null;
    document.body.classList.add("sheet-open");
    setTimeout(() => delDlg.querySelector(".dd-cancel").focus(), 50);
  }
  let delTrap = null;
  function closeDeleteDialog() { if (!delDlg) return; delDlg.classList.remove("open"); document.body.classList.remove("sheet-open"); if (delTrap) { delTrap(); delTrap = null; } }
  async function deleteAccount() {
    const yes = delDlg.querySelector(".dd-yes"), err = delDlg.querySelector(".dd-err");
    const fail = (where, e) => {
      console.warn("[account] delete failed at", where, e && (e.message || e));
      delDlg.classList.remove("busy"); yes.textContent = "أيوه، احذف"; err.hidden = false;
    };
    err.hidden = true; delDlg.classList.add("busy"); yes.textContent = "بنحذف…";
    // 0) صور الفواتير و PDF من Storage (لو المكان لسه مش متعمل بنكمّل عادي)
    try {
      const st = sb.storage.from(BUCKET), notFound = (e) => /not.?found/i.test((e && e.message) || "");
      const paths = new Set(((mine && mine.log) || []).flatMap(docsOf).map((x) => x.path).filter(Boolean));
      const { data: top, error: le } = await st.list(user.id, { limit: 1000 });
      if (le && !notFound(le)) return fail("docs list", le);
      for (const it of top || []) {
        if (it.id) { paths.add(`${user.id}/${it.name}`); continue; }
        const { data: sub, error: se } = await st.list(`${user.id}/${it.name}`, { limit: 1000 });
        if (se && !notFound(se)) return fail("docs list", se);
        (sub || []).forEach((f) => { if (f.id) paths.add(`${user.id}/${it.name}/${f.name}`); });
      }
      if (paths.size) { const { error } = await st.remove([...paths]); if (error && !notFound(error)) return fail("docs remove", error); }
    } catch (e) { return fail("docs", e); }
    // 1) بيانات المستخدم من rider_data
    try { const { error } = await sb.from("rider_data").delete().eq("user_id", user.id); if (error) return fail("rider_data", error); }
    catch (e) { return fail("rider_data", e); }
    // 2) الحساب نفسه (الفنكشن موجودة في الداتابيز)
    try { const { error } = await sb.rpc("delete_my_account"); if (error) return fail("rpc", error); }
    catch (e) { return fail("rpc", e); }
    // 3) خروج وتحويل للرئيسية
    try { const { error } = await sb.auth.signOut(); if (error) return fail("signOut", error); }
    catch (e) { return fail("signOut", e); }
    user = null; mine = null;
    location.href = "/";
  }

  async function logout() {
    if (isDemo()) { demo = null; history.replaceState(null, "", location.pathname); }
    else { try { await sb.auth.signOut(); } catch (e) { /* ignore */ } user = null; mine = null; sub = null; reviews = new Map(); }
    curBike = ""; logAll = false; openLogs.clear();
    render(); window.scrollTo(0, 0);
  }

  function startDemo() { demo = demoData(); history.replaceState(null, "", location.pathname + "?demo=1"); render(); window.scrollTo(0, 0); }
  function render() {
    const d = data();
    if (d) return d.bikes.length ? viewDash() : viewOnboard();
    if (busy) return viewLoading();
    if (user && loadFail) return viewFail();
    viewLogin();
  }

  // ---------- start ----------
  if (new URLSearchParams(location.search).get("demo") === "1") demo = demoData();
  render();

  (async () => {
    if (L.failed) { L.clean(); loginNote = "الدخول بجوجل ما كملش. جرّب تاني."; }
    if (!L.back && !L.saved()) { busy = false; if (!data()) render(); return; }
    let session;
    try { sb = await L.late(L.client(), 40000); session = (await L.late(sb.auth.getSession(), 20000)).data.session; }
    catch (e) { console.warn("[account] login", e); loginNote = "النت ضعيف وحسابك ما فتحش. حدّث الصفحة."; busy = false; if (!data()) render(); return; }
    if (!session && L.back) loginNote = "الدخول بجوجل ما كملش. جرّب تاني.";
    const onUser = async (u) => {
      if (u && (!user || user.id !== u.id)) { user = u; busy = true; if (!demo) render(); await loadMine(); }
      else if (!u) { user = null; mine = null; sub = null; reviews = new Map(); }
      busy = false; if (!demo) render();
    };
    await onUser(session && session.user);
    sb.auth.onAuthStateChange((_e, s) => onUser(s && s.user));
  })();
})();
