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
  const SB_LIB = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.58.0/dist/umd/supabase.min.js";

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
    print: svg('<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>'),
  };
  const ICON = { "تغيير زيت": IC.oil, "فلتر": IC.filter, "فرامل": IC.brake, "تجديد رخصة": IC.doc, "كاوتش": IC.tire, "جنزير": IC.chain, "بطارية": IC.battery, "صيانة عامة": IC.wrench };
  const SOON = ["خريطة ميكانيكية متعاقدين", "تسجيل المشاوير وتحليل الرحلة"];
  // صور الفواتير و PDF
  const BUCKET = "maintenance-docs";
  const MAX_DOCS = 4;                 // لكل صيانة
  const MAX_PDF = 5 * 1024 * 1024;    // 5 ميجا (نفس حد الـ bucket)
  // ميعاد الصيانة ← قسم في المتجر (بيع إضافي من غير زحمة)
  const DUE_PARTS = { "فرامل": ["عجل وفرامل", "تيل فرامل"], "جنزير": ["عجل وفرامل", "جنزير وتروس"], "بطارية": ["كهربا", "بطاريات"] };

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
  const toastMsg = (t) => { if (typeof toast === "function") toast(t); };
  const loadScript = (src) => new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });

  // ---------- state ----------
  let sb = null;          // Supabase client (لو المفاتيح موجودة)
  let cfgState = "loading"; // loading | ready | off
  let user = null;        // مستخدم جوجل الحالي
  let mine = null;        // بياناته من rider_data
  let demo = null;        // الحساب التجريبي — في الذاكرة بس
  let sub = null;         // {until} لو مشترك ومفعّل
  let reviews = new Map(); // log_id → تاريخ مراجعة YJ
  let busy = true;        // بنحمّل الإعدادات/بيانات المستخدم
  const empty = () => ({ bikes: [], due: [], log: [] });

  async function loadMine() {
    const { data: row, error } = await sb.from("rider_data").select("data").eq("user_id", user.id).maybeSingle();
    if (error) { console.warn("[account] load", error.message); toastMsg("مقدرناش نجيب بياناتك، جرّب تاني"); }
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
  function openSheet(title, inner, onSubmit, onOpen) {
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
    f.innerHTML = inner + `<button class="btn btn-primary as-save" type="submit">حفظ</button>`;
    f.onsubmit = async (e) => {
      e.preventDefault();
      if (f.dataset.busy) return;
      const v = Object.fromEntries([...new FormData(f).entries()].filter(([, x]) => typeof x === "string"));
      const btn = f.querySelector(".as-save"), label = btn.textContent;
      f.dataset.busy = "1"; btn.disabled = true;
      let r;
      try { r = await onSubmit(v, f, (t) => { btn.textContent = t; }); }
      catch (err) { console.warn("[account] submit", err); toastMsg("حصلت مشكلة، جرّب تاني"); r = false; }
      finally { delete f.dataset.busy; btn.disabled = false; btn.textContent = label; }
      if (r !== false) { closeSheet(); commit(); }
    };
    if (onOpen) onOpen(f);
    document.body.classList.add("sheet-open");
    requestAnimationFrame(() => sheet.classList.add("open"));
    if (sheetTrap) sheetTrap();
    sheetTrap = window.trapFocus ? trapFocus(sheet.querySelector(".as-panel")) : null;
    setTimeout(() => { const first = f.querySelector("input:not([type=date]),select"); if (first && matchMedia("(min-width: 700px)").matches) first.focus(); }, 250);
  }
  let sheetTrap = null;
  function closeSheet() { if (!sheet) return; sheet.classList.remove("open"); document.body.classList.remove("sheet-open"); if (sheetTrap) { sheetTrap(); sheetTrap = null; } }

  const typeOptions = (sel) => TYPES.map((t) => `<option${t === sel ? " selected" : ""}>${t}</option>`).join("");
  const bikeOptions = (d) => d.bikes.map((b) => `<option value="${b.id}">${esc(b.model)} ${esc(b.year || "")}</option>`).join("");
  const bikeField = (d) => (d.bikes.length > 1 ? `<label>الموتوسيكل<select name="bikeId">${bikeOptions(d)}</select></label>` : `<input type="hidden" name="bikeId" value="${d.bikes[0] ? d.bikes[0].id : ""}" />`);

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

  function addBike() {
    openSheet("ضيف موتوسيكلك", `
      <label>الموديل<input name="model" required maxlength="60" placeholder="مثال: Honda Hornet 600" autocomplete="off" /></label>
      <div class="row">
        <label>السنة<input name="year" inputmode="numeric" maxlength="4" placeholder="2008" class="ltr" /></label>
        <label>العداد دلوقتي<input name="km" inputmode="numeric" maxlength="9" placeholder="اختياري" class="ltr" /></label>
      </div>
      <label>رقم اللوحة<input name="plate" maxlength="20" placeholder="اختياري" /></label>`, (v, f) => {
      if (!v.model.trim()) { toastMsg("اكتب الموديل"); f.model.focus(); return false; }
      const d = data(), y = num(v.year);
      d.bikes.push({ id: uid(), model: v.model.trim(), year: y ? String(y) : "", plate: v.plate.trim(), km: num(v.km) });
      toastMsg("اتضاف الموتوسيكل ✓");
    });
  }
  function addDue() {
    const d = data();
    openSheet("ميعاد صيانة جاي", `
      <div class="chips-pick" role="radiogroup">${["تغيير زيت", "فلتر", "فرامل", "تجديد رخصة"].map((t, i) => `<label class="pick"><input type="radio" name="type" value="${t}"${i ? "" : " checked"} /><span>${t}</span></label>`).join("")}
        <label class="pick pick-more"><select name="typeMore" aria-label="نوع تاني"><option value="">تاني…</option>${TYPES.slice(4).map((t) => `<option>${t}</option>`).join("")}</select></label></div>
      ${bikeField(d)}
      <div class="row">
        <label>التاريخ<input name="date" type="date" required value="${addDays(30)}" /></label>
        <label>عند عداد<input name="km" inputmode="numeric" maxlength="9" placeholder="اختياري" class="ltr" /></label>
      </div>`, (v) => {
      if (!v.date) { toastMsg("اختار التاريخ"); return false; }
      d.due.push({ id: uid(), bikeId: v.bikeId, type: v.typeMore || v.type, date: v.date, km: num(v.km) });
      toastMsg("اتضاف الميعاد ✓");
    });
  }
  function addLog(prefType, dueId) {
    const d = data();
    let getFiles = null;
    openSheet("سجّل صيانة", `
      <div class="row">
        <label>النوع<select name="type">${typeOptions(prefType || "تغيير زيت")}</select></label>
        <label>التاريخ<input name="date" type="date" required value="${today()}" /></label>
      </div>
      ${bikeField(d)}
      <label>الكيلومترات<input name="km" inputmode="numeric" maxlength="9" placeholder="مثال: 29000" class="ltr" /></label>
      <label>ملاحظات<textarea name="notes" maxlength="300" placeholder="اتغير إيه؟ عند مين؟ بكام؟"></textarea></label>
      ${docPickerHtml(MAX_DOCS)}`, async (v, f, progress) => {
      if (!v.date) { toastMsg("اختار التاريخ"); return false; }
      const km = num(v.km), id = uid();
      const files = getFiles ? getFiles() : [];
      const up = files.length ? await uploadDocs(id, files, progress) : { ok: [] };
      d.log.push({ id, bikeId: v.bikeId, date: v.date, type: v.type, km, notes: v.notes.trim(), files: up.ok });
      const b = d.bikes.find((x) => x.id === v.bikeId);
      if (b && km != null && (b.km == null || km > b.km)) b.km = km; // آخر عداد معروف
      if (dueId) d.due = d.due.filter((x) => x.id !== dueId);       // الميعاد اتعمل خلاص
      if (!up.failed) toastMsg(up.ok.length ? "اتسجلت الصيانة بالفاتورة ✓" : "اتسجلت الصيانة ✓");
    }, (f) => { getFiles = bindDocPicker(f); });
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
    const on = cfgState === "ready";
    root.innerHTML = `
      <section class="acc-login">
        <div class="al-badge" aria-hidden="true">${BIKE_SVG}</div>
        <h1>حسابك على <span>YJ</span></h1>
        <p class="acc-sub">موتوسيكلاتك، مواعيد الصيانة الجاية، وسجل الصيانة كله في مكان واحد.</p>
        <ul class="al-perks">
          <li><span class="pk-ico">${IC.cal}</span>نفكّرك بميعاد الزيت والرخصة</li>
          <li><span class="pk-ico">${IC.clip}</span>سجل صيانة بصور الفواتير و PDF، وتطلّع منه نسخة للمشتري</li>
          <li><span class="pk-ico">${IC.wrench}</span>قطع غيار على مقاس موتوسيكلك</li>
        </ul>
        <button class="btn acc-google" type="button" id="gLogin"${on ? "" : " disabled aria-disabled=\"true\""}>${G_ICON}<span>ادخل بحساب جوجل</span></button>
        <p class="acc-fine al-note">${cfgState === "loading" ? "&nbsp;" : on ? "بضغطة واحدة، من غير باسورد." : "الدخول بجوجل هيتفعل قريب"}</p>
        <div class="acc-or"><span>أو</span></div>
        <button class="btn acc-demo" type="button" id="tryDemo">شوف حساب تجريبي</button>
      </section>
      ${soonSection()}`;
    document.getElementById("gLogin").onclick = async () => {
      if (!on) return;
      const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + "/account" } });
      if (error) toastMsg("حصلت مشكلة في الدخول، جرّب تاني");
    };
    document.getElementById("tryDemo").onclick = startDemo;
  }
  function viewLoading() { root.innerHTML = `<div class="acc-loading"><span class="spin" aria-hidden="true"></span>بنجهّز حسابك…</div>`; }

  function topBar() {
    const meta = (user && user.user_metadata) || {};
    const name = isDemo() ? "زائر" : String(meta.full_name || meta.name || "").split(" ")[0];
    const avatar = !isDemo() && meta.avatar_url ? `<img src="${esc(meta.avatar_url)}" alt="" referrerpolicy="no-referrer" />` : `<span>${esc((name || "Y").slice(0, 1))}</span>`;
    return `<section class="acc-top">
        <div class="at-av" aria-hidden="true">${avatar}</div>
        <div class="at-hi"><small>${isDemo() ? "حساب تجريبي" : "أهلًا بيك"}</small><b>${name ? `أهلًا يا ${esc(name)}` : "أهلًا بيك"}</b></div>
        <button class="at-out" type="button" id="logout" title="${isDemo() ? "اخرج من التجربة" : "تسجيل خروج"}" aria-label="${isDemo() ? "اخرج من التجربة" : "تسجيل خروج"}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 17l-5-5 5-5"/><path d="M5 12h11"/></svg></button>
      </section>
      ${isDemo() ? `<p class="acc-banner">ده حساب تجريبي للعرض، أي تعديل هنا مش بيتحفظ.</p>` : ""}`;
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
      </section>
      ${deleteSection()}`;
    document.getElementById("obAdd").onclick = addBike;
    bindLogout();
    bindDelete();
  }

  function dueState(x) {
    if (!x.date) return { cls: "", txt: "" };
    const n = daysLeft(x.date);
    if (n < 0) return { cls: "late", txt: lateTxt(-n) };
    if (n <= 14) return { cls: "near", txt: daysTxt(n) };
    return { cls: "ok", txt: daysTxt(n) };
  }

  function viewDash() {
    const d = data();
    const bikeName = (id) => { const b = d.bikes.find((x) => x.id === id); return b ? `<span class="ltr">${esc(b.model)}</span>` : "—"; };
    const multi = d.bikes.length > 1;
    const due = [...d.due].sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999"));
    const log = [...d.log].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    const next = due[0], rest = due.slice(1);
    const vfN = log.filter((x) => docsOf(x).length).length;
    const ns = next ? dueState(next) : null;
    const meta = (x, withBike) => `${fmtDate(x.date)}${x.km != null ? ` · ${fmtKm(x.km)}` : ""}${withBike && multi ? ` · ${bikeName(x.bikeId)}` : ""}`;
    const del = (list, id, label) => `<button class="ai-del" type="button" data-del="${list}" data-id="${id}" aria-label="${label}">${IC.x}</button>`;

    root.innerHTML = `${topBar()}

      <section class="garage2" aria-label="موتوسيكلاتي">
        ${d.bikes.map((b) => `
        <article class="bike-hero">
          <span class="bh-ico">${IC.bike}</span>
          <div class="bh-main">
            <small>موتوسيكلي</small>
            <b class="ltr">${esc(b.model)}</b>
            <div class="bh-meta">${b.year ? `<span>موديل <span class="ltr">${esc(b.year)}</span></span>` : ""}${b.km != null ? `<span>${fmtKm(b.km)}</span>` : ""}${b.plate ? `<span>${esc(b.plate)}</span>` : ""}</div>
          </div>
          ${del("bikes", b.id, "امسح الموتوسيكل")}
          ${d.log.some((x) => x.bikeId === b.id) ? `<button type="button" class="bh-rep" data-report="${b.id}">${IC.report}<span>نسخة سجل الصيانة</span></button>` : ""}
        </article>`).join("")}
        <button class="link-add" type="button" id="addBike">${IC.plus}<span>ضيف موتوسيكل تاني</span></button>
      </section>

      ${next ? `<section class="next2 ${ns.cls}">
        <div class="n2-top"><small>الميعاد الجاي</small><span class="n2-when">${ns.txt}</span>${del("due", next.id, "امسح الميعاد ده")}</div>
        <div class="n2-row">
          <span class="n2-ico">${ICON[next.type] || IC.wrench}</span>
          <div class="n2-main"><b>${esc(next.type)}</b><span>${meta(next, true)}</span></div>
        </div>
        <button class="n2-done" type="button" data-done="${next.id}">${IC.check}<span>عملتها، سجّلها</span></button>
        ${DUE_PARTS[next.type] ? `<a class="n2-parts" href="/parts?d=parts&sub=${encodeURIComponent(DUE_PARTS[next.type][0])}">${IC.wrench}<span>محتاج ${DUE_PARTS[next.type][1]}؟ شوف المتاح عندنا</span><span aria-hidden="true">←</span></a>` : ""}
      </section>` : ""}

      <section class="quick2" aria-label="إضافة">
        <button class="q2" type="button" id="addDue"><span class="q2-ico">${IC.cal}</span><b>ميعاد صيانة</b><small>زيت، فلتر، فرامل، رخصة</small></button>
        <button class="q2" type="button" id="addLog"><span class="q2-ico">${IC.wrench}</span><b>سجّل صيانة</b><small>عملت إيه في الموتوسيكل؟</small></button>
      </section>

      ${!due.length && !log.length ? `<p class="tip2">ابدأ بميعاد تغيير الزيت الجاي، وإحنا نفكّرك بيه في الوقت المناسب.</p>` : ""}

      ${rest.length ? `<section class="sec2">
        <h2>المواعيد الجاية</h2>
        <div class="list2">${rest.map((x) => { const st = dueState(x); return `
          <div class="row2">
            <span class="r2-ico">${ICON[x.type] || IC.wrench}</span>
            <div class="r2-main"><b>${esc(x.type)}</b><small>${meta(x, true)}</small></div>
            ${st.txt ? `<span class="due-tag ${st.cls}">${st.txt}</span>` : ""}
            ${del("due", x.id, "امسح الميعاد")}
          </div>`; }).join("")}</div>
      </section>` : ""}

      ${log.length ? `<section class="sec2 logsec">
        <div class="sec2-head"><h2>سجل الصيانة</h2><span class="vf-count${vfN ? " on" : ""}">${IC.shield}${vfN} من ${log.length} بفاتورة</span></div>
        ${vfN < log.length ? `<p class="vf-tip">صوّر الفاتورة وارفعها مع كل صيانة. المشتري بيصدّق الورق، مش الكلام.</p>` : ""}
        ${vfN && !sub ? `<a class="yj-tease" href="/subscribe">${IC.shield}<span>خلّي YJ يراجع فواتيرك وتاخد علامة <b>«متراجعة من YJ»</b></span><span aria-hidden="true">←</span></a>` : ""}
        <div class="list2">${log.map((x) => { const docs = docsOf(x); return `
          <div class="row2 lg-row">
            <span class="r2-ico ${docs.length ? "vf" : "muted"}">${ICON[x.type] || IC.wrench}</span>
            <div class="r2-main">
              <b>${esc(x.type)}${isReviewed(x) ? ` <span class="vf-badge yj">${IC.shield}متراجعة من YJ</span>` : docs.length ? ` <span class="vf-badge">${IC.shield}بفاتورة</span>` : ""}</b>
              <small>${meta(x, true)}</small>${x.notes ? `<p>${esc(x.notes)}</p>` : ""}
              <div class="lg-docs">${docs.map((f, i) => `<button type="button" class="lg-doc" data-log="${x.id}" data-i="${i}" aria-label="افتح ${isPdf(f) ? "ملف الـ PDF" : "صورة الفاتورة"}">${isPdf(f) ? `<span class="lg-pdf">${IC.pdf}<small>PDF</small></span>` : `<img alt="" data-doc="${x.id}:${i}" />`}</button>`).join("")}${docs.length < MAX_DOCS ? `<button type="button" class="lg-add" data-adddoc="${x.id}">${IC.clip}<span>${docs.length ? "ضيف" : "ضيف صورة الفاتورة"}</span></button>` : ""}</div>
            </div>
            ${del("log", x.id, "امسح الصيانة دي")}
          </div>`; }).join("")}</div>
        <button type="button" class="rp-open" data-report="${multi ? "" : d.bikes[0].id}">${IC.report}<span><b>اطلع نسخة السجل PDF</b><small>ورّيها للمشتري، أو احتفظ بيها</small></span><span aria-hidden="true">←</span></button>
      </section>` : ""}

      ${partsSection(d)}

      ${subSection(d, log)}
      ${soonSection()}
      ${deleteSection()}`;

    document.getElementById("addBike").onclick = addBike;
    document.getElementById("addDue").onclick = addDue;
    document.getElementById("addLog").onclick = () => addLog();
    root.querySelectorAll("[data-done]").forEach((b) => b.onclick = () => { const x = d.due.find((y) => y.id === b.dataset.done); if (x) addLog(x.type, x.id); });
    root.querySelectorAll("[data-adddoc]").forEach((b) => b.onclick = () => addDocs(b.dataset.adddoc));
    root.querySelectorAll(".lg-doc").forEach((b) => b.onclick = () => openDoc(b.dataset.log, Number(b.dataset.i)));
    root.querySelectorAll("[data-report]").forEach((b) => b.onclick = () => openReport(b.dataset.report));
    hydrateThumbs(d);
    root.querySelectorAll("[data-del]").forEach((b) => b.onclick = () => {
      const list = b.dataset.del, id = b.dataset.id;
      const lg = list === "log" ? d.log.find((x) => x.id === id) : null;
      const docs = list === "bikes" ? d.log.filter((x) => x.bikeId === id).flatMap(docsOf) : lg ? docsOf(lg) : [];
      if (!confirm(list === "bikes" ? "تمسح الموتوسيكل ده ومواعيده وسجله وفواتيره؟" : docs.length ? "تمسح الصيانة دي والفواتير اللي عليها؟" : "تمسح ده؟")) return;
      removeDocs(docs);
      d[list] = d[list].filter((x) => x.id !== id);
      if (list === "bikes") { d.due = d.due.filter((x) => x.bikeId !== id); d.log = d.log.filter((x) => x.bikeId !== id); }
      commit();
    });
    bindLogout();
    bindDelete();
  }

  // ---------- الاشتراك ----------
  function subSection(d, log) {
    if (!sub || isDemo()) return `<a class="sub2 sub2-link" href="/subscribe"><span class="s2-ico">${IC.star}</span><span>الاشتراك</span><b>مش مفعّل · <span class="ltr">100</span> ج/شهر</b><span class="s2-go" aria-hidden="true">←</span></a>`;
    const email = (user && user.email) || "";
    const pend = log.filter((x) => docsOf(x).length && !isReviewed(x));
    const lines = pend.slice(0, 15).map((x) => `- ${x.type} · ${fmtDate(x.date)} (${docsOf(x).length} ملف)`).join("\n");
    const waReview = `https://wa.me/${WA_NUM}?text=${encodeURIComponent(`⭐ مشترك YJ — عايز مراجعة فواتير سجل الصيانة.\nإيميل حسابي: ${email}\n${lines}`)}`;
    const waPrio = `https://wa.me/${WA_NUM}?text=${encodeURIComponent(`⭐ مشترك YJ — إيميل حسابي: ${email}\n`)}`;
    return `<section class="sub-on">
        <div class="so-top"><span class="so-ico">${IC.star}</span><div><b>اشتراك YJ مفعّل</b><small>لحد ${fmtDate(sub.until)}</small></div><a class="so-more" href="/subscribe">المميزات</a></div>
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
      <footer class="rp-foot">السجل ده بيكتبه صاحب الموتوسيكل بنفسه على حسابه في موقع YJ، والفواتير مرفوعة منه.${bikes.some((b) => logsOf(b).some(isReviewed)) ? " علامة «متراجعة من YJ» معناها إن YJ شاف الفاتورة واتأكد إنها ماشية مع الصيانة المكتوبة، ومش ضمان على حالة الموتوسيكل." : ""} · youssefjoe-rr.vercel.app</footer>`;
    // نستنى الصور تحمّل قبل الطباعة (بحد أقصى 8 ثواني)
    const imgs = [...paper.querySelectorAll("img")];
    await Promise.race([Promise.all(imgs.map((im) => (im.complete ? 0 : new Promise((r) => { im.onload = im.onerror = r; })))), new Promise((r) => setTimeout(r, 8000))]);
    const pb = rp.querySelector(".rp-print");
    pb.disabled = false; pb.querySelector("span").textContent = "احفظ PDF أو اطبع";
    pb.onclick = () => { document.body.classList.add("printing"); window.print(); };
  }

  // ---------- حذف الحساب (للمستخدم المسجل بس — مش للحساب التجريبي) ----------
  function deleteSection() {
    if (isDemo() || !user || !sb) return "";
    return `<section class="acc-delete">
        <button class="del-btn" type="button" id="delAcc">حذف الحساب</button>
        <small>هيتشال حسابك وكل بياناتك نهائياً ومش هينفع نرجّعها.</small>
      </section>`;
  }
  function bindDelete() {
    const btn = document.getElementById("delAcc");
    if (btn) btn.onclick = openDeleteDialog;
  }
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

  function bindLogout() {
    document.getElementById("logout").onclick = async () => {
      if (isDemo()) { demo = null; history.replaceState(null, "", location.pathname); }
      else { try { await sb.auth.signOut(); } catch (e) { /* ignore */ } user = null; mine = null; sub = null; reviews = new Map(); }
      render(); window.scrollTo(0, 0);
    };
  }

  function startDemo() { demo = demoData(); history.replaceState(null, "", location.pathname + "?demo=1"); render(); window.scrollTo(0, 0); }
  function render() {
    const d = data();
    if (d) return d.bikes.length ? viewDash() : viewOnboard();
    if (busy) return viewLoading();
    viewLogin();
  }

  // ---------- start ----------
  if (new URLSearchParams(location.search).get("demo") === "1") demo = demoData();
  render();

  (async () => {
    let cfg = null;
    try { const r = await fetch("/api/config", { cache: "no-store" }); if (r.ok) cfg = await r.json(); } catch (e) { /* offline / local */ }
    if (!cfg || !cfg.url || !cfg.anonKey) { cfgState = "off"; busy = false; if (!data()) render(); return; }
    try { if (!window.supabase) await loadScript(SB_LIB); } catch (e) { cfgState = "off"; busy = false; if (!data()) render(); return; }
    sb = window.supabase.createClient(cfg.url, cfg.anonKey);
    cfgState = "ready";
    const onUser = async (u) => {
      if (u && (!user || user.id !== u.id)) { user = u; busy = true; if (!demo) render(); await loadMine(); }
      else if (!u) { user = null; mine = null; sub = null; reviews = new Map(); }
      busy = false; if (!demo) render();
    };
    const { data: { session } } = await sb.auth.getSession();
    await onUser(session && session.user);
    sb.auth.onAuthStateChange((_e, s) => onUser(s && s.user));
  })();
})();
