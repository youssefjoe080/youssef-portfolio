// «ضيف ورشتك» (/mechanic-join): بيانات الورشة + صورة (اختياري) + رقم العملية + صورة التحويل.
// 1) /api/mech?op=join-start  → السيرفر بيتحقق ويدّينا روابط رفع مؤقتة
// 2) الصور بتترفع مباشرة لـ Supabase
// 3) /api/mech?op=join-submit → الطلب pending + إشعار ليوسف. الموافقة من /admin/mechanics بس.
(function () {
  const form = document.getElementById("mjForm");
  if (!form) return;
  const SB_LIB = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.58.0/dist/umd/supabase.min.js";
  const MAX_PROOF = 5 * 1024 * 1024, MAX_PHOTO = 2 * 1024 * 1024;
  const $ = (s) => document.querySelector(s);
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtSize = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} ميجا` : `${Math.max(1, Math.round(n / 1024))} ك.ب`);
  const isPdf = (f) => f.type === "application/pdf" || /\.pdf$/i.test(f.name || "");
  const isImg = (f) => /^image\//.test(f.type || "") || /\.(jpe?g|png|webp|heic|heif)$/i.test(f.name || "");
  const err = $("#mjErr"), btn = form.querySelector(".sp-send"), done = $("#mjDone");
  function showErr(t) { err.textContent = t; err.hidden = false; err.scrollIntoView({ block: "center", behavior: "smooth" }); }
  function hideErr() { err.hidden = true; err.textContent = ""; }

  // ---------- اختيار ملف واحد مع معاينة ----------
  function picker(listSel, addSel, opts) {
    const list = $(listSel), add = $(addSel), input = add.querySelector("input");
    let file = null, prev = "";
    const draw = () => {
      if (prev) { URL.revokeObjectURL(prev); prev = ""; }
      if (!file) { list.innerHTML = ""; add.hidden = false; return; }
      if (!isPdf(file)) prev = URL.createObjectURL(file);
      list.innerHTML = `<div class="dpk-item">${prev ? `<img src="${prev}" alt="" />` : `<span class="dpk-pdf">PDF</span>`}<span class="dpk-name">${esc(file.name || "ملف")}<small>${fmtSize(file.size)}</small></span><button type="button" class="dpk-x" aria-label="شيل الملف">×</button></div>`;
      list.querySelector(".dpk-x").onclick = () => { file = null; draw(); };
      add.hidden = true;
    };
    input.onchange = () => {
      const f = input.files && input.files[0]; input.value = "";
      if (!f) return;
      const m = opts.check(f); if (m) return showErr(m);
      hideErr(); file = f; draw();
    };
    return () => file;
  }
  const getPhoto = picker("#mjPhotoList", "#mjPhotoAdd", { check: (f) => (!isImg(f) || isPdf(f) ? "صورة الورشة لازم تبقى صورة." : f.size > 25 * 1024 * 1024 ? "الصورة كبيرة أوي — جرّب صورة تانية." : "") });
  const getProof = picker("#mjProofList", "#mjProofAdd", { check: (f) => (!isPdf(f) && !isImg(f) ? "صورة التحويل لازم تبقى صورة أو PDF." : isPdf(f) && f.size > MAX_PROOF ? "ملف الـ PDF أكبر من 5 ميجا." : f.size > 25 * 1024 * 1024 ? "الصورة كبيرة أوي — خد سكرين شوت بدلها." : "") });

  // اللوكيشن إجباري للورشة بس
  const hint = $("#mjMapsHint");
  const syncType = () => { hint.textContent = form.type.value === "mobile" ? "(اختياري)" : "(إجباري للورشة)"; };
  form.querySelectorAll('input[name="type"]').forEach((r) => (r.onchange = syncType)); syncType();
  // أول شهر مجانًا: من غير رقم عملية ولا صورة تحويل. «بجدّد» بس هو اللي بيطلب التحويل.
  const isFree = () => form.plan.value !== "renew";
  const syncPlan = () => { $("#mjPay").hidden = isFree(); $("#mjFreeNote").hidden = !isFree(); };
  form.querySelectorAll('input[name="plan"]').forEach((r) => (r.onchange = syncPlan)); syncPlan();

  // ---------- مساعدين ----------
  function loadImg(file) {
    return new Promise((ok, no) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { URL.revokeObjectURL(u); ok(im); }; im.onerror = () => { URL.revokeObjectURL(u); no(new Error("img")); }; im.src = u; });
  }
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
  async function post(op, body) {
    const r = await fetch("/api/mech?op=" + op, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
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
  async function upload(t, blob, type) {
    const r = await (await storage()).storage.from(t.bucket).uploadToSignedUrl(t.path, t.token, blob, { contentType: type });
    if (r.error) throw r.error;
  }

  // ---------- الإرسال ----------
  let busy = false;
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    hideErr();
    const f = form;
    const data = {
      name: f.name.value.trim(), governorate: f.governorate.value, district: f.district.value.trim(), area: f.area.value.trim(),
      phone: f.phone.value.trim(), specialty: [...f.querySelectorAll('input[name="specialty"]:checked')].map((x) => x.value),
      type: f.type.value, maps_url: f.maps_url.value.trim(), txn_ref: isFree() ? "" : f.txn_ref.value.trim(), free: isFree(), website: f.website.value,
    };
    if (data.name.length < 2) { f.name.focus(); return showErr("اكتب اسم الورشة أو اسمك."); }
    if (!data.governorate) { f.governorate.focus(); return showErr("اختار المحافظة."); }
    if (data.district.length < 2) { f.district.focus(); return showErr("اكتب الحي أو المنطقة."); }
    if (!data.specialty.length) return showErr("اختار تخصص واحد على الأقل.");
    if (data.type === "shop" && !data.maps_url) { f.maps_url.focus(); return showErr("حط لينك لوكيشن الورشة من جوجل ماب."); }
    const free = data.free, proof = free ? null : getProof();
    if (!free && !data.txn_ref) { f.txn_ref.focus(); return showErr("اكتب رقم العملية أو آخر 4 أرقام منها."); }
    if (!free && !proof) return showErr("ارفع صورة التحويل.");
    busy = true; btn.disabled = true;
    const label = btn.textContent, step = (t) => { btn.textContent = t; };
    try {
      step("بنجهّز الصور…");
      let proofBlob = null, proofKind, proofType;
      if (free) { /* مفيش تحويل */ }
      else if (isPdf(proof)) { proofBlob = proof; proofKind = "pdf"; proofType = "application/pdf"; }
      else {
        try { proofBlob = await toJpeg(proof, 2000, 0.88); if (proofBlob.size > MAX_PROOF) proofBlob = await toJpeg(proof, 1600, 0.8); }
        catch (x) { return showErr("مقدرناش نقرا صورة التحويل — خد سكرين شوت وارفعها."); }
        proofKind = "jpg"; proofType = "image/jpeg";
      }
      if (proofBlob && proofBlob.size > MAX_PROOF) return showErr("صورة التحويل لازم تبقى أقل من 5 ميجا.");
      let photoBlob = null;
      const photo = getPhoto();
      if (photo) {
        try { photoBlob = await toJpeg(photo, 1000, 0.85); if (photoBlob.size > MAX_PHOTO) photoBlob = await toJpeg(photo, 800, 0.75); }
        catch (x) { return showErr("مقدرناش نقرا صورة الورشة — جرّب صورة تانية أو شيلها."); }
      }
      step("بنراجع البيانات…");
      const s1 = await post("join-start", { ...data, proof: proofBlob ? { kind: proofKind, size: proofBlob.size } : null, photo: photoBlob ? { size: photoBlob.size } : null });
      if (!s1.ok) {
        if (s1.code === "not_configured") { showErr(s1.error); err.insertAdjacentHTML("beforeend", ` <a href="https://wa.me/201041322971?text=${encodeURIComponent(`السلام عليكم، عايز أضيف ورشتي على YJ: ${data.name} — ${data.district}، ${data.governorate} — ${data.phone}`)}" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline">ابعت الطلب على واتساب</a>`); return; }
        if (s1.code === "free_used") { form.plan.value = "renew"; syncPlan(); }
        return showErr(s1.error);
      }
      step("بنرفع الصور…");
      try { if (s1.proof && proofBlob) await upload(s1.proof, proofBlob, proofType); if (s1.photo && photoBlob) await upload(s1.photo, photoBlob, "image/jpeg"); }
      catch (x) { console.warn("[mechanic-join] upload", x); return showErr("الصور ما اترفعتش — اتأكد من النت وجرّب تاني."); }
      step("بنبعت الطلب…");
      const s2 = await post("join-submit", { ...data, proof_path: s1.proof ? s1.proof.path : null, photo_path: s1.photo && photoBlob ? s1.photo.path : null });
      if (!s2.ok) { if (s2.code === "free_used") { form.plan.value = "renew"; syncPlan(); } return showErr(s2.error); }
      form.hidden = true;
      done.innerHTML = `<div class="sd-ok" aria-hidden="true">✓</div>
        <h3>طلبك وصل</h3>
        <div class="sd-id">رقم الطلب <span class="ltr">#${esc(s2.id)}</span></div>
        <p>${free ? "هنراجع البيانات وننزّل بروفايل ورشتك 30 يوم مجانًا." : "هنراجع التحويل وننزّل بروفايل ورشتك لمدة 30 يوم."} لو عندك سؤال ابعتلنا رقم الطلب على واتساب.</p>
        <a class="btn btn-primary" href="/mechanics">شوف صفحة الميكانيكية</a>
        <a class="btn btn-ghost" target="_blank" rel="noopener" href="https://wa.me/201041322971?text=${encodeURIComponent(`السلام عليكم، بعت طلب إضافة ورشة رقم #${s2.id}`)}">واتساب</a>`;
      done.hidden = false;
      done.scrollIntoView({ block: "center", behavior: "smooth" });
      done.focus({ preventScroll: true });
    } catch (x) {
      console.warn("[mechanic-join]", x);
      showErr("حصلت مشكلة — اتأكد من النت وجرّب تاني.");
    } finally { busy = false; btn.disabled = false; btn.textContent = label; }
  };
})();
