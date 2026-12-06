// ====== حسابي (/account) ======
// كل الإدخال يدوي. مفيش ربط بأي خدمة تانية.
// - تسجيل الدخول بكود OTP: الواجهة جاهزة بس الإرسال مقفول لحد ما نختار مزود رسائل (OTP_READY = false).
// - البيانات دلوقتي بتتحفظ على جهاز المستخدم بس (localStorage) لحد ما نربط داتابيز.
// - الحساب التجريبي: account.html?demo=1 أو زرار «جرّب حساب تجريبي» — بياناته ثابتة والتعديل عليه مش بيتحفظ.
(function () {
  const OTP_READY = false;
  const KEY = "yj_account_v1";
  const root = document.getElementById("acc");
  if (!root) return;

  const TYPES = ["تغيير زيت", "فلتر", "فرامل", "تجديد رخصة", "كاوتش", "جنزير", "بطارية", "صيانة عامة"];
  const ICON = { "تغيير زيت": "🛢️", "فلتر": "🧽", "فرامل": "🛑", "تجديد رخصة": "📄", "كاوتش": "🛞", "جنزير": "⛓️", "بطارية": "🔋", "صيانة عامة": "🔧" };
  const SOON = [
    ["🧾", "سجل صيانة موثّق من YJ", "كل صيانة بتتعمل عندنا تتسجل وتتختم — بتفرق في سعر البيع."],
    ["🗺️", "خريطة ميكانيكية متعاقدين", "ميكانيكية موثوقين قريبين منك بأسعار واضحة."],
    ["🔧", "قطع الغيار المتاحة عندنا", "تعرف القطعة اللي محتاجها موجودة عندنا ولا لأ."],
    ["📍", "تسجيل المشاوير وتحليل الرحلة", "سجّل مشاويرك واعرف استهلاكك وطريقة سواقتك."],
  ];

  // ---------- helpers ----------
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const digits = (s) => String(s || "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d));
  const num = (s) => { const n = parseInt(digits(s).replace(/[^\d]/g, ""), 10); return isNaN(n) ? null : n; };
  const fmtKm = (n) => (n == null ? "—" : Number(n).toLocaleString("en-US") + " كم");
  const uid = () => Math.random().toString(36).slice(2, 9);
  const iso = (d) => d.toISOString().slice(0, 10);
  const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
  const fmtDate = (s) => { if (!s) return "—"; const [y, m, d] = s.split("-"); return `<span class="ltr">${+d}/${+m}/${y}</span>`; };
  const daysLeft = (s) => Math.round((new Date(s + "T00:00:00") - new Date(iso(new Date()) + "T00:00:00")) / 86400000);
  const normPhone = (raw) => {
    let d = digits(raw).replace(/\D/g, "");
    if (d.startsWith("0020")) d = d.slice(2);
    if (d.startsWith("20") && d.length === 12) d = "0" + d.slice(2);
    if (d.length === 10 && d.startsWith("1")) d = "0" + d;
    return d;
  };
  const okPhone = (d) => /^01[0125]\d{8}$/.test(d);
  const maskPhone = (d) => `<span class="ltr">${d.slice(0, 3)}••••${d.slice(-4)}</span>`;
  const toastMsg = (t) => { if (typeof toast === "function") toast(t); };

  // ---------- storage ----------
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const save = (st) => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* private mode */ } };
  let store = load();          // { session: { phone }, users: { phone: data } }
  let demo = null;             // demo data lives in memory only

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
        { id: uid(), bikeId, date: addDays(-60), type: "تغيير زيت", km: 29000, notes: "زيت 10W-40 + فلتر زيت" },
        { id: uid(), bikeId, date: addDays(-95), type: "كاوتش", km: 27800, notes: "فردة قدام جديدة" },
      ],
    };
  }
  const isDemo = () => !!demo;
  const data = () => demo || (store.session && store.users && store.users[store.session.phone]) || null;
  const commit = () => { if (!isDemo()) save(store); render(); };

  // ---------- views ----------
  function viewLogin(step, phone, msg) {
    root.innerHTML = `
      <section class="acc-login">
        <span class="acc-kicker">حسابي</span>
        <h1>ادخل بحسابك</h1>
        <p class="acc-sub">تابع موتوسيكلاتك ومواعيد الصيانة وسجل الصيانة في مكان واحد.</p>
        <form class="form acc-form" id="loginForm" novalidate>
          ${step === "code" ? `
            <p class="acc-sent">بعتنا كود على ${maskPhone(phone)}</p>
            <label>كود التأكيد
              <input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="••••••" class="ltr" />
            </label>
            <button class="btn btn-primary" type="submit">تأكيد ودخول</button>
            <button class="acc-link" type="button" id="backPhone">غيّر الرقم</button>` : `
            <label>رقم موبايلك
              <input name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="01xxxxxxxxx" class="ltr" value="${esc(phone || "")}" />
            </label>
            <button class="btn btn-primary" type="submit">ابعتلي كود الدخول</button>`}
          ${msg ? `<p class="acc-msg">${msg}</p>` : ""}
        </form>
        <div class="acc-or"><span>أو</span></div>
        <button class="btn btn-ghost acc-demo" type="button" id="tryDemo">جرّب حساب تجريبي</button>
        <p class="acc-fine">الحساب التجريبي فيه موتوسيكل و3 مواعيد صيانة عشان تشوف الشكل من غير تسجيل.</p>
      </section>
      ${soonSection()}`;
    const f = document.getElementById("loginForm");
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      if (step === "code") return viewLogin("code", phone, "الكود مش صحيح أو انتهى. جرّب تاني.");
      const p = normPhone(f.phone.value);
      if (!okPhone(p)) return viewLogin("phone", f.phone.value, "اكتب رقم موبايل مصري صحيح (11 رقم يبدأ بـ 01).");
      if (!OTP_READY) return viewLogin("phone", f.phone.value, "تسجيل الدخول بالكود لسه بيتجهز وهيتفعّل قريب. لحد ما يتفعّل تقدر تجرّب الحساب التجريبي.");
      viewLogin("code", p);
    });
    const back = document.getElementById("backPhone");
    if (back) back.onclick = () => viewLogin("phone", phone);
    document.getElementById("tryDemo").onclick = startDemo;
  }

  function soonSection() {
    return `<section class="acc-sec acc-soon">
      <h2>شغالين عليها</h2>
      <div class="soon-grid">${SOON.map(([i, t, d]) => `
        <div class="soon-card" aria-disabled="true"><span class="soon-badge">قريبًا</span><span class="soon-ico">${i}</span><b>${t}</b><small>${d}</small></div>`).join("")}
      </div></section>`;
  }

  function bikeName(d, id) { const b = d.bikes.find((x) => x.id === id); return b ? `<span class="ltr">${esc(b.model)}${b.year ? " " + esc(b.year) : ""}</span>` : "—"; }
  function bikeOptions(d) { return d.bikes.map((b) => `<option value="${b.id}">${esc(b.model)} ${esc(b.year || "")}</option>`).join(""); }
  const typeOptions = (sel) => TYPES.map((t) => `<option${t === sel ? " selected" : ""}>${t}</option>`).join("");

  function viewDash() {
    const d = data();
    const who = isDemo() ? `<span class="acc-chip">حساب تجريبي</span>` : maskPhone(store.session.phone);
    const due = [...d.due].sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999"));
    const log = [...d.log].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    const hasBikes = d.bikes.length > 0;

    root.innerHTML = `
      <section class="acc-top">
        <div><span class="acc-kicker">حسابي</span><h1>أهلًا بيك</h1><div class="acc-who">${who}</div></div>
        <button class="btn btn-ghost acc-out" type="button" id="logout">${isDemo() ? "اخرج من التجربة" : "تسجيل خروج"}</button>
      </section>
      ${isDemo() ? `<p class="acc-banner">ده حساب تجريبي للعرض — أي تعديل هنا مش بيتحفظ.</p>` : ""}

      <section class="acc-sub-card">
        <div><small>حالة الاشتراك</small><b>مش مفعل</b></div>
        <span class="sub-dot" aria-hidden="true"></span>
      </section>

      <section class="acc-sec">
        <div class="acc-head"><h2>🏍️ موتوسيكلاتي</h2><button class="acc-add" type="button" data-open="bikeForm">+ ضيف موتوسيكل</button></div>
        ${hasBikes ? `<div class="acc-list">${d.bikes.map((b) => `
          <div class="acc-item bike-item">
            <div class="ai-main"><b class="ltr-name">${esc(b.model)}</b><small>موديل ${esc(b.year || "—")}${b.plate ? ` · لوحة ${esc(b.plate)}` : ""}${b.km != null ? ` · العداد ${fmtKm(b.km)}` : ""}</small></div>
            <button class="ai-del" type="button" data-del="bikes" data-id="${b.id}" aria-label="امسح">×</button>
          </div>`).join("")}</div>` : `<p class="acc-empty">لسه مضفتش موتوسيكل.</p>`}
        <form class="form acc-mini" id="bikeForm" hidden>
          <div class="row">
            <label>الموديل<input name="model" required maxlength="60" placeholder="مثال: Honda Hornet 600" /></label>
            <label>السنة<input name="year" inputmode="numeric" maxlength="4" placeholder="2008" class="ltr" /></label>
          </div>
          <div class="row">
            <label>رقم اللوحة (اختياري)<input name="plate" maxlength="20" placeholder="اختياري" /></label>
            <label>العداد دلوقتي (اختياري)<input name="km" inputmode="numeric" maxlength="9" placeholder="مثال: 29500" class="ltr" /></label>
          </div>
          <div class="acc-actions"><button class="btn btn-primary" type="submit">حفظ</button><button class="acc-link" type="button" data-close="bikeForm">إلغاء</button></div>
        </form>
      </section>

      <section class="acc-sec">
        <div class="acc-head"><h2>🗓️ مواعيد الصيانة الجاية</h2>${hasBikes ? `<button class="acc-add" type="button" data-open="dueForm">+ ضيف ميعاد</button>` : ""}</div>
        ${due.length ? `<div class="acc-list">${due.map((x) => {
          const left = x.date ? daysLeft(x.date) : null;
          const st = left == null ? "" : left < 0 ? `<span class="due-tag late">متأخر ${-left} يوم</span>` : left <= 14 ? `<span class="due-tag near">باقي ${left} يوم</span>` : `<span class="due-tag">باقي ${left} يوم</span>`;
          return `<div class="acc-item">
            <span class="ai-ico">${ICON[x.type] || "🔧"}</span>
            <div class="ai-main"><b>${esc(x.type)}</b><small>${fmtDate(x.date)}${x.km != null ? ` · عند ${fmtKm(x.km)}` : ""} · ${bikeName(d, x.bikeId)}</small></div>
            ${st}
            <button class="ai-del" type="button" data-del="due" data-id="${x.id}" aria-label="امسح">×</button>
          </div>`; }).join("")}</div>` : `<p class="acc-empty">${hasBikes ? "مفيش مواعيد. ضيف ميعاد الزيت أو الرخصة الجاية." : "ضيف موتوسيكل الأول عشان تحط مواعيد الصيانة."}</p>`}
        <form class="form acc-mini" id="dueForm" hidden>
          <div class="row">
            <label>النوع<select name="type">${typeOptions("تغيير زيت")}</select></label>
            <label>الموتوسيكل<select name="bikeId">${bikeOptions(d)}</select></label>
          </div>
          <div class="row">
            <label>التاريخ<input name="date" type="date" required /></label>
            <label>عند عداد (اختياري)<input name="km" inputmode="numeric" maxlength="9" placeholder="مثال: 32000" class="ltr" /></label>
          </div>
          <div class="acc-actions"><button class="btn btn-primary" type="submit">حفظ</button><button class="acc-link" type="button" data-close="dueForm">إلغاء</button></div>
        </form>
      </section>

      <section class="acc-sec">
        <div class="acc-head"><h2>🧾 سجل الصيانة</h2>${hasBikes ? `<button class="acc-add" type="button" data-open="logForm">+ سجّل صيانة</button>` : ""}</div>
        ${log.length ? `<div class="acc-list">${log.map((x) => `
          <div class="acc-item">
            <span class="ai-ico">${ICON[x.type] || "🔧"}</span>
            <div class="ai-main"><b>${esc(x.type)}</b><small>${fmtDate(x.date)}${x.km != null ? ` · ${fmtKm(x.km)}` : ""} · ${bikeName(d, x.bikeId)}</small>${x.notes ? `<p class="ai-notes">${esc(x.notes)}</p>` : ""}</div>
            <button class="ai-del" type="button" data-del="log" data-id="${x.id}" aria-label="امسح">×</button>
          </div>`).join("")}</div>` : `<p class="acc-empty">لسه مفيش صيانة متسجلة.</p>`}
        <form class="form acc-mini" id="logForm" hidden>
          <div class="row">
            <label>التاريخ<input name="date" type="date" required /></label>
            <label>النوع<select name="type">${typeOptions("تغيير زيت")}</select></label>
          </div>
          <div class="row">
            <label>الكيلومترات<input name="km" inputmode="numeric" maxlength="9" placeholder="مثال: 29000" class="ltr" /></label>
            <label>الموتوسيكل<select name="bikeId">${bikeOptions(d)}</select></label>
          </div>
          <label>ملاحظات<textarea name="notes" maxlength="300" placeholder="مثال: زيت 10W-40 + فلتر"></textarea></label>
          <div class="acc-actions"><button class="btn btn-primary" type="submit">حفظ</button><button class="acc-link" type="button" data-close="logForm">إلغاء</button></div>
        </form>
      </section>

      ${soonSection()}`;

    // open/close the add forms
    root.querySelectorAll("[data-open]").forEach((b) => b.onclick = () => {
      const f = document.getElementById(b.dataset.open); f.hidden = false;
      const dt = f.querySelector('input[type="date"]'); if (dt && !dt.value) dt.value = iso(new Date());
      f.querySelector("input,select").focus();
    });
    root.querySelectorAll("[data-close]").forEach((b) => b.onclick = () => { document.getElementById(b.dataset.close).hidden = true; });
    // delete
    root.querySelectorAll("[data-del]").forEach((b) => b.onclick = () => {
      const list = b.dataset.del, id = b.dataset.id;
      if (!confirm(list === "bikes" ? "تمسح الموتوسيكل ده ومواعيده وسجله؟" : "تمسح ده؟")) return;
      d[list] = d[list].filter((x) => x.id !== id);
      if (list === "bikes") { d.due = d.due.filter((x) => x.bikeId !== id); d.log = d.log.filter((x) => x.bikeId !== id); }
      commit();
    });
    // add
    const onAdd = (id, fn) => { const f = document.getElementById(id); f.addEventListener("submit", (e) => { e.preventDefault(); const v = Object.fromEntries(new FormData(f).entries()); if (fn(v) !== false) commit(); }); };
    onAdd("bikeForm", (v) => {
      if (!v.model.trim()) { toastMsg("اكتب الموديل"); return false; }
      const y = num(v.year);
      d.bikes.push({ id: uid(), model: v.model.trim(), year: y ? String(y) : "", plate: v.plate.trim(), km: num(v.km) });
      toastMsg("اتضاف الموتوسيكل ✓");
    });
    onAdd("dueForm", (v) => {
      if (!v.date) { toastMsg("اختار التاريخ"); return false; }
      d.due.push({ id: uid(), bikeId: v.bikeId, type: v.type, date: v.date, km: num(v.km) });
      toastMsg("اتضاف الميعاد ✓");
    });
    onAdd("logForm", (v) => {
      if (!v.date) { toastMsg("اختار التاريخ"); return false; }
      const km = num(v.km);
      d.log.push({ id: uid(), bikeId: v.bikeId, date: v.date, type: v.type, km, notes: v.notes.trim() });
      const b = d.bikes.find((x) => x.id === v.bikeId);
      if (b && km != null && (b.km == null || km > b.km)) b.km = km; // آخر عداد معروف
      toastMsg("اتسجلت الصيانة ✓");
    });
    document.getElementById("logout").onclick = () => {
      if (isDemo()) { demo = null; history.replaceState(null, "", location.pathname); }
      else { delete store.session; save(store); }
      render();
    };
  }

  function startDemo() { demo = demoData(); history.replaceState(null, "", location.pathname + "?demo=1"); render(); window.scrollTo(0, 0); }
  function render() { if (data()) viewDash(); else viewLogin("phone"); }

  if (new URLSearchParams(location.search).get("demo") === "1") demo = demoData();
  render();
})();
