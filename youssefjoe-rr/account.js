// ====== حسابي (/account) ======
// كل الإدخال يدوي. مفيش ربط بأي خدمة تانية.
// - الدخول بحساب Google عن طريق Supabase (مجاني).
//   المفاتيح بتيجي من متغيرات البيئة في Vercel عن طريق /api/config:
//     NEXT_PUBLIC_SUPABASE_URL  و  NEXT_PUBLIC_SUPABASE_ANON_KEY
//   لو مش موجودين: زرار جوجل بيبقى مقفول ومكتوب تحته «الدخول بجوجل هيتفعل قريب».
// - بيانات كل مستخدم في جدول rider_data (صف واحد لكل مستخدم) — شوف supabase/rider_data.sql في جذر الريبو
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
  };
  const ICON = { "تغيير زيت": IC.oil, "فلتر": IC.filter, "فرامل": IC.brake, "تجديد رخصة": IC.doc, "كاوتش": IC.tire, "جنزير": IC.chain, "بطارية": IC.battery, "صيانة عامة": IC.wrench };
  const SOON = ["سجل صيانة موثّق من YJ", "خريطة ميكانيكية متعاقدين", "قطع الغيار المتاحة عندنا", "تسجيل المشاوير وتحليل الرحلة"];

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
  let busy = true;        // بنحمّل الإعدادات/بيانات المستخدم
  const empty = () => ({ bikes: [], due: [], log: [] });

  async function loadMine() {
    const { data: row, error } = await sb.from("rider_data").select("data").eq("user_id", user.id).maybeSingle();
    if (error) { console.warn("[account] load", error.message); toastMsg("مقدرناش نجيب بياناتك، جرّب تاني"); }
    mine = Object.assign(empty(), (row && row.data) || {});
  }
  async function saveMine() {
    const { error } = await sb.from("rider_data").upsert({ user_id: user.id, data: mine, updated_at: new Date().toISOString() });
    if (error) { console.warn("[account] save", error.message); toastMsg("ما اتحفظش، اتأكد من النت وجرّب تاني"); }
  }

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
        { id: uid(), bikeId, date: addDays(-60), type: "تغيير زيت", km: 29000, notes: "زيت + فلتر زيت" },
        { id: uid(), bikeId, date: addDays(-95), type: "كاوتش", km: 27800, notes: "فردة قدام جديدة" },
      ],
    };
  }
  const isDemo = () => !!demo;
  const data = () => demo || (user && mine) || null;
  const commit = () => { if (!isDemo() && user) saveMine(); render(); };

  // ---------- bottom sheet (إضافة) ----------
  let sheet;
  function openSheet(title, inner, onSubmit) {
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
    f.onsubmit = (e) => { e.preventDefault(); const v = Object.fromEntries(new FormData(f).entries()); if (onSubmit(v, f) !== false) { closeSheet(); commit(); } };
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
    openSheet("سجّل صيانة", `
      <div class="row">
        <label>النوع<select name="type">${typeOptions(prefType || "تغيير زيت")}</select></label>
        <label>التاريخ<input name="date" type="date" required value="${today()}" /></label>
      </div>
      ${bikeField(d)}
      <label>الكيلومترات<input name="km" inputmode="numeric" maxlength="9" placeholder="مثال: 29000" class="ltr" /></label>
      <label>ملاحظات<textarea name="notes" maxlength="300" placeholder="اتغير إيه؟ عند مين؟ بكام؟"></textarea></label>`, (v) => {
      if (!v.date) { toastMsg("اختار التاريخ"); return false; }
      const km = num(v.km);
      d.log.push({ id: uid(), bikeId: v.bikeId, date: v.date, type: v.type, km, notes: v.notes.trim() });
      const b = d.bikes.find((x) => x.id === v.bikeId);
      if (b && km != null && (b.km == null || km > b.km)) b.km = km; // آخر عداد معروف
      if (dueId) d.due = d.due.filter((x) => x.id !== dueId);       // الميعاد اتعمل خلاص
      toastMsg("اتسجلت الصيانة ✓");
    });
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
          <li><span class="pk-ico">${IC.wrench}</span>سجل صيانة يرفع سعر بايكك وقت البيع</li>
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

      ${log.length ? `<section class="sec2">
        <h2>سجل الصيانة</h2>
        <div class="list2">${log.map((x) => `
          <div class="row2">
            <span class="r2-ico muted">${ICON[x.type] || IC.wrench}</span>
            <div class="r2-main"><b>${esc(x.type)}</b><small>${meta(x, true)}</small>${x.notes ? `<p>${esc(x.notes)}</p>` : ""}</div>
            ${del("log", x.id, "امسح الصيانة دي")}
          </div>`).join("")}</div>
      </section>` : ""}

      <section class="sub2"><span class="s2-ico">${IC.star}</span><span>الاشتراك</span><b>مش مفعل</b></section>
      ${soonSection()}
      ${deleteSection()}`;

    document.getElementById("addBike").onclick = addBike;
    document.getElementById("addDue").onclick = addDue;
    document.getElementById("addLog").onclick = () => addLog();
    root.querySelectorAll("[data-done]").forEach((b) => b.onclick = () => { const x = d.due.find((y) => y.id === b.dataset.done); if (x) addLog(x.type, x.id); });
    root.querySelectorAll("[data-del]").forEach((b) => b.onclick = () => {
      const list = b.dataset.del, id = b.dataset.id;
      if (!confirm(list === "bikes" ? "تمسح الموتوسيكل ده ومواعيده وسجله؟" : "تمسح ده؟")) return;
      d[list] = d[list].filter((x) => x.id !== id);
      if (list === "bikes") { d.due = d.due.filter((x) => x.bikeId !== id); d.log = d.log.filter((x) => x.bikeId !== id); }
      commit();
    });
    bindLogout();
    bindDelete();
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
          <p id="ddText">ده هيشيل حساب جوجل بتاعك وكل موتوسيكلاتك وسجل الصيانة. مش هينفع نرجّعها.</p>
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
      else { try { await sb.auth.signOut(); } catch (e) { /* ignore */ } user = null; mine = null; }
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
      else if (!u) { user = null; mine = null; }
      busy = false; if (!demo) render();
    };
    const { data: { session } } = await sb.auth.getSession();
    await onUser(session && session.user);
    sb.auth.onAuthStateChange((_e, s) => onUser(s && s.user));
  })();
})();
