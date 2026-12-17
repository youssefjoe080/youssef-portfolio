// صفحة الاشتراك (/subscribe): فورم «ابعت طلب الاشتراك».
// 1) /api/sub-request step=start  → السيرفر بيتأكد إن الإيميل ليه حساب ويدّينا رابط رفع مؤقت
// 2) صورة التحويل بتترفع مباشرة لـ Supabase (مكان خاص subscription-proofs)
// 3) /api/sub-request step=submit → الطلب بيتسجل pending ويوصل إشعار ليوسف
// التفعيل بيتم من صفحة الأدمن بس.
(function () {
  const WA = "201041322971";
  // رقم التحويل اللي بيظهر في الفورم — لو فاضي بيظهر «اسأل على واتساب»
  const PAY = { instapay: "01065173490", vodafone: "" };
  const SB_LIB = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.58.0/dist/umd/supabase.min.js";
  const MAX_FILE = 5 * 1024 * 1024;

  const $ = (s) => document.querySelector(s);
  const esc = (v) => String(v || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const wa = (t) => `https://wa.me/${WA}?text=${encodeURIComponent(t)}`;
  const WA_ICON = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-3.3-.8-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2.1 1-2.4c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.3.5-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.1 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.2.1.7-.1 1.3z"/></svg>`;
  const fmtSize = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} ميجا` : `${Math.max(1, Math.round(n / 1024))} ك.ب`);

  // إيميل الحساب من جلسة Supabase المحفوظة (من غير ما نحمّل المكتبة)
  let email = "";
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!/^sb-.+-auth-token$/.test(k)) continue;
      const v = JSON.parse(localStorage.getItem(k) || "null");
      const u = v && (v.user || (v.currentSession && v.currentSession.user));
      if (u && u.email) { email = u.email; break; }
    }
  } catch (e) { /* private mode */ }

  // ---------- زرار الهيرو ----------
  const box = $("#spCta");
  if (box) {
    box.innerHTML = email
      ? `<a class="btn btn-primary" href="#join">ابعت طلب الاشتراك</a><span class="sp-who">هيتفعّل على حسابك: <b>${esc(email)}</b></span>`
      : `<a class="btn btn-primary" href="/account">ادخل حسابك بجوجل الأول</a>
         <a class="btn btn-ghost" href="#join">عندي حساب، ابعت الطلب</a>
         <span class="sp-who">الاشتراك بيتربط بإيميل حسابك على الموقع.</span>`;
  }

  const form = $("#subForm");
  if (!form) return;
  const err = $("#spErr"), list = $("#spFile"), add = $("#spAdd"), input = add.querySelector("input");
  const btn = form.querySelector(".sp-send"), done = $("#subDone");
  if (email) form.email.value = email;

  // رقم التحويل
  const pay = $("#spPay");
  const payBits = [PAY.instapay && `إنستاباي: <b>${esc(PAY.instapay)}</b>`, PAY.vodafone && `فودافون كاش: <b>${esc(PAY.vodafone)}</b>`].filter(Boolean);
  pay.innerHTML = payBits.length
    ? `حوّل <b>100</b> جنيه على ${payBits.join(" أو ")}، وبعدها املا الفورم.${PAY.vodafone ? "" : ` لو هتحوّل من محفظة (فودافون كاش أو غيرها) <a href="${wa("السلام عليكم، عايز أحوّل اشتراك YJ (100 ج.م) من محفظة.")}" target="_blank" rel="noopener">كلّمنا على واتساب</a>.`}`
    : `حوّل <b>100</b> جنيه إنستاباي أو فودافون كاش. مش معاك رقم التحويل؟ <a href="${wa("السلام عليكم، عايز رقم التحويل لاشتراك YJ (100 ج.م).")}" target="_blank" rel="noopener">اسأل على واتساب</a>`;
  pay.hidden = false;

  // ---------- اختيار صورة التحويل ----------
  let picked = null, prev = "";
  const isPdf = (f) => f.type === "application/pdf" || /\.pdf$/i.test(f.name || "");
  const isImg = (f) => /^image\//.test(f.type || "") || /\.(jpe?g|png|webp|heic|heif)$/i.test(f.name || "");
  function draw() {
    if (prev) { URL.revokeObjectURL(prev); prev = ""; }
    if (!picked) { list.innerHTML = ""; add.hidden = false; return; }
    if (!isPdf(picked)) prev = URL.createObjectURL(picked);
    list.innerHTML = `<div class="dpk-item">${prev ? `<img src="${prev}" alt="" />` : `<span class="dpk-pdf">PDF</span>`}<span class="dpk-name">${esc(picked.name || "ملف")}<small>${fmtSize(picked.size)}</small></span><button type="button" class="dpk-x" aria-label="شيل الملف">×</button></div>`;
    list.querySelector(".dpk-x").onclick = () => { picked = null; draw(); };
    add.hidden = true;
  }
  input.onchange = () => {
    const f = input.files && input.files[0]; input.value = "";
    if (!f) return;
    if (!isPdf(f) && !isImg(f)) return showErr("صورة التحويل لازم تبقى صورة أو PDF.");
    if (isPdf(f) && f.size > MAX_FILE) return showErr("ملف الـ PDF أكبر من 5 ميجا.");
    if (f.size > 25 * 1024 * 1024) return showErr("الصورة كبيرة أوي — خد سكرين شوت بدلها.");
    hideErr(); picked = f; draw();
  };

  // ---------- مساعدين ----------
  function showErr(t) { err.textContent = t; err.hidden = false; err.scrollIntoView({ block: "center", behavior: "smooth" }); }
  function hideErr() { err.hidden = true; err.textContent = ""; }
  const digits = (s) => String(s || "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d));
  function loadImg(file) {
    return new Promise((ok, no) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { URL.revokeObjectURL(u); ok(im); }; im.onerror = () => { URL.revokeObjectURL(u); no(new Error("img")); }; im.src = u; });
  }
  // الصورة بتتحفظ JPG (بيشيل بيانات المكان من الصورة) ومقاسها بيفضل واضح للقراية
  async function toJpeg(file, max, q) {
    let src;
    try { src = await createImageBitmap(file, { imageOrientation: "from-image" }); } catch (e) { src = await loadImg(file); }
    const w0 = src.width || src.naturalWidth, h0 = src.height || src.naturalHeight;
    const k = Math.min(1, max / Math.max(w0, h0));
    const c = document.createElement("canvas");
    c.width = Math.round(w0 * k); c.height = Math.round(h0 * k);
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(src, 0, 0, c.width, c.height);
    if (src.close) src.close();
    return await new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("blob"))), "image/jpeg", q));
  }
  async function post(body) {
    const r = await fetch("/api/sub-request", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    let d = null; try { d = await r.json(); } catch (e) { d = null; }
    return d || { ok: false, error: "حصلت مشكلة عندنا — جرّب تاني بعد دقيقة." };
  }
  let sb = null;
  async function storage() {
    if (sb) return sb;
    if (!window.supabase) await new Promise((ok, no) => { const s = document.createElement("script"); s.src = SB_LIB; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
    const cfg = await (await fetch("/api/config", { cache: "no-store" })).json();
    if (!cfg.url || !cfg.anonKey) throw new Error("config");
    sb = window.supabase.createClient(cfg.url, cfg.anonKey, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
    return sb;
  }

  // ---------- الإرسال ----------
  let busy = false;
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    hideErr();
    const em = form.email.value.trim().toLowerCase();
    const txn = digits(form.txn_ref.value).replace(/[\s\u200e\u200f]/g, "").toUpperCase();
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(em)) { form.email.focus(); return showErr("اكتب إيميل حسابك صح."); }
    if (!/^[A-Z0-9-]{4,40}$/.test(txn)) { form.txn_ref.focus(); return showErr("اكتب رقم العملية أو آخر 4 أرقام منها (أرقام وحروف إنجليزي بس)."); }
    if (!picked) return showErr("ارفع صورة التحويل.");
    busy = true; btn.disabled = true;
    const label = btn.textContent;
    const step = (t) => { btn.textContent = t; };
    try {
      // تجهيز الملف
      step("بنجهّز الصورة…");
      let blob, kind, type;
      if (isPdf(picked)) { blob = picked; kind = "pdf"; type = "application/pdf"; }
      else {
        try { blob = await toJpeg(picked, 2000, 0.88); if (blob.size > MAX_FILE) blob = await toJpeg(picked, 1600, 0.8); }
        catch (x) { return showErr("مقدرناش نقرا الصورة دي — خد سكرين شوت للتحويل وارفعها."); }
        kind = "jpg"; type = "image/jpeg";
      }
      if (blob.size > MAX_FILE) return showErr("صورة التحويل لازم تبقى أقل من 5 ميجا.");
      const extra = { website: form.website.value };
      // 1) الإيميل + رابط الرفع
      step("بنتأكد من الإيميل…");
      const s1 = await post({ step: "start", email: em, txn_ref: txn, kind, size: blob.size, ...extra });
      if (!s1.ok) {
        if (s1.code === "no_user") form.email.focus();
        if (s1.code === "not_configured") { showErr(s1.error); err.insertAdjacentHTML("beforeend", ` <a href="${wa(`السلام عليكم، عايز أشترك في اشتراك YJ الشهري (100 ج.م).\nإيميل حسابي: ${em}\nرقم العملية: ${txn}`)}" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline">ابعت الطلب على واتساب</a>`); return; }
        return showErr(s1.error);
      }
      // 2) رفع صورة التحويل
      step("بنرفع صورة التحويل…");
      let upErr = null;
      try { const r = await (await storage()).storage.from(s1.bucket).uploadToSignedUrl(s1.path, s1.token, blob, { contentType: type }); upErr = r.error; }
      catch (x) { upErr = x; }
      if (upErr) { console.warn("[subscribe] upload", upErr); return showErr("صورة التحويل ما اترفعتش — اتأكد من النت وجرّب تاني."); }
      // 3) تسجيل الطلب
      step("بنبعت الطلب…");
      const s2 = await post({ step: "submit", email: em, txn_ref: txn, path: s1.path, ...extra });
      if (!s2.ok) return showErr(s2.error);
      try { localStorage.setItem("yj_sub_request", JSON.stringify({ id: s2.id, at: Date.now() })); } catch (x) { /* ignore */ }
      form.hidden = true;
      done.innerHTML = `<div class="sd-ok" aria-hidden="true">✓</div>
        <h3>طلبك وصل</h3>
        <div class="sd-id">رقم الطلب <span class="ltr">#${esc(s2.id)}</span></div>
        <p>هنراجع التحويل ونفعّل اشتراكك. أول ما يتفعّل هيظهر «اشتراك YJ مفعّل» في حسابك. لو عندك سؤال ابعتلنا رقم الطلب على واتساب.</p>
        <a class="btn btn-primary" href="/account">روح لحسابي</a>
        <a class="btn btn-ghost" target="_blank" rel="noopener" href="${wa(`السلام عليكم، بعت طلب اشتراك YJ رقم #${s2.id}`)}">${WA_ICON}<span>واتساب</span></a>`;
      done.hidden = false;
      done.scrollIntoView({ block: "center", behavior: "smooth" });
      done.focus({ preventScroll: true });
    } catch (x) {
      console.warn("[subscribe]", x);
      showErr("حصلت مشكلة — اتأكد من النت وجرّب تاني.");
    } finally {
      busy = false; btn.disabled = false; btn.textContent = label;
    }
  };
})();
