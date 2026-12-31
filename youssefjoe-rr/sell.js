// فورم «بيع بايكك»: تحقق لحظي بالعربي + شيك ليست + ضغط ورفع الصور في الخلفية + إيصال الاستلام.
// السيرفر (/api/sell) بيعمل نفس التحقق تاني — المتصفح مش هو الحَكَم.
(function () {
  const form = document.getElementById("sellForm");
  if (!form) return;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const E = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const latin = (s) => String(s == null ? "" : s).replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d));
  const int = (v) => { const d = latin(v).replace(/[,\s٬،.]/g, ""); return /^\d{1,9}$/.test(d) ? Number(d) : NaN; };
  const priceK = (v) => { const n = int(v); return !Number.isFinite(n) ? NaN : n >= 10000 ? Math.round(n / 1000) : n; };
  const normPhone = (raw) => {
    let d = latin(raw).replace(/\D/g, "");
    if (d.startsWith("0020")) d = d.slice(2);
    if (d.startsWith("20") && d.length === 12 && d[2] === "1") d = "0" + d.slice(2);
    if (d.length === 10 && d.startsWith("1")) d = "0" + d;
    return d;
  };
  const NOW_Y = new Date().getFullYear();
  const CS_WA = typeof SELL_WHATSAPP !== "undefined" ? SELL_WHATSAPP : "201065173490"; // استفسارات البيع بتروح ليوسف
  const MIN_PHOTOS = 3, MAX_PHOTOS = 8;

  // الإعلان نوعين. نفس الأسعار في api/_lib/ad-price.js (السيرفر هو اللي بيحسب)
  const PLANS = {
    web: { price: 100, name: "على الموقع بس (100 جنيه)" },
    video: { price: 200, name: "على الموقع وبفيديو (200 جنيه)" },
  };
  let PLAN = "";
  const adPrice = () => (PLANS[PLAN] || PLANS.web).price;

  // طريقة العرض: commission = YJ يبيعلك (العمولة) / ad = تعرضه بنفسك (إعلان مدفوع)
  let MODE = "";
  const isAd = () => MODE === "ad";
  let proof = { state: "none", id: "", url: "", at: 0 }; // سكرين التحويل (للإعلان المدفوع بس)
  let phoneBlocked = ""; // رسالة لو الرقم عنده بايك بالعمولة عندنا (الإعلان المدفوع للجداد بس)

  const val = (n) => { const el = form.elements[n]; if (!el) return ""; if (el instanceof RadioNodeList) return el.value; if (el.type === "checkbox") return el.checked; return el.value; };
  const txt = (n) => String(val(n) || "").trim();

  // ---------- قواعد التحقق (نفس رسايل السيرفر) ----------
  const RULES = {
    name: () => { const v = txt("name"); return v.length < 2 ? "اكتب اسمك." : v.length > 60 ? "الاسم طويل أوي." : /\d{3,}/.test(latin(v)) ? "اكتب اسمك من غير أرقام." : ""; },
    phone: () => { const v = txt("phone"); if (!v) return "اكتب رقم موبايلك."; if (!/^01[0125]\d{8}$/.test(normPhone(v))) return "الرقم لازم يكون موبايل مصري: 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015."; return isAd() && phoneBlocked ? phoneBlocked : ""; },
    brand: () => { const v = txt("brand"); if (!v) return "اختار الماركة."; if (v === "other") { const o = txt("brand_other"); return o.length < 2 ? "اكتب اسم الماركة." : ""; } return ""; },
    model: () => { const v = txt("model"); return v.length < 2 ? "اكتب الموديل (مثال: Hornet 600)." : v.length > 40 ? "اسم الموديل طويل أوي — اكتبه باختصار." : ""; },
    type: () => (val("type") ? "" : "اختار نوع البايك."),
    year: () => { const y = int(txt("year")); return !Number.isFinite(y) ? "اكتب سنة الموديل (4 أرقام)." : y < 1975 || y > NOW_Y + 1 ? `السنة لازم تكون بين 1975 و ${NOW_Y + 1}.` : ""; },
    cc: () => { const c = int(txt("cc")); return !Number.isFinite(c) || c < 50 || c > 2500 ? "اكتب سعة الموتور بالـ cc (مثال: 600)." : ""; },
    km: () => { const k = int(txt("km")); return !Number.isFinite(k) ? "اكتب العداد بالكيلو (أرقام بس)." : k > 400000 ? "رقم العداد كبير أوي — راجعه." : ""; },
    license: () => (val("license") ? "" : "اختار حالة الرخصة."),
    painted: () => (val("painted") ? "" : "اختار البايك مرشوش ولا لأ."),
    opened: () => (val("opened") ? "" : "اختار البايك حالل حاجة ولا لأ."),
    opened_what: () => (val("opened") === "yes" && txt("opened_what").length < 2 ? "اكتب إيه اللي اتحلّ." : ""),
    needs: () => (val("needs") ? "" : "اختار البايك محتاج مصاريف ولا لأ."),
    needs_what: () => (val("needs") === "yes" && txt("needs_what").length < 2 ? "اكتب محتاج إيه." : ""),
    city: () => { const v = txt("city"); return v.length < 2 ? "اكتب مكان المعاينة (المنطقة)." : v.length > 40 ? "اكتب المنطقة بس، من غير العنوان بالتفصيل." : ""; },
    price: () => { const p = priceK(txt("price")); return !Number.isFinite(p) ? "اكتب السعر النهائي بالأرقام." : p < 10 ? "السعر قليل أوي — اكتبه بالجنيه (مثال: 175000)." : p > 5000 ? "السعر كبير أوي — راجعه." : ""; },
    photos: () => { const ok = photos.filter((p) => p.state !== "err").length; return ok < MIN_PHOTOS ? (ok ? `ضيف ${MIN_PHOTOS - ok} ${MIN_PHOTOS - ok === 1 ? "صورة كمان" : "صور كمان"} — 3 على الأقل.` : "ارفع 3 صور على الأقل.") : ""; },
    agree: () => (val("agree") ? "" : isAd() ? "لازم توافق على شروط الإعلان." : "لازم توافق على شروط النشر والعمولة."),
    txn: () => (!isAd() ? "" : /^[A-Z0-9-]{4,40}$/.test(latin(txt("txn")).replace(/[\s\u200e\u200f]/g, "").toUpperCase()) ? "" : "اكتب رقم العملية من إنستاباي (أو آخر 4 أرقام منه)."),
    proof: () => (!isAd() ? "" : proof.state === "done" || proof.state === "up" ? "" : proof.state === "err" ? "سكرين التحويل ما اترفعش — جرّب تاني." : "ارفع سكرين التحويل."),
    show_phone: () => (!isAd() || val("show_phone") ? "" : "لازم توافق إن رقمك يظهر للمشترين — ده الإعلان نفسه."),
    hide_plate: () => {
      if (!val("hide_plate")) return "اختار تحب نخفي اللوحة ولا لأ.";
      const n = val("hide_plate") === "yes" ? photos.filter((p) => p.state === "plate").length : 0;
      return n ? `حدد مكان اللوحة في ${n === 1 ? "صورة واحدة" : n + " صور"} (أو دوس «مفيش لوحة في الصورة دي»).` : "";
    },
    extras: () => (txt("extras").length > 300 ? "التفاصيل طويلة — اختصرها لـ 300 حرف." : ""),
  };
  // الشيك ليست: كل سطر = مجموعة خانات
  const CHECK_BASE = [
    ["اسمك", ["name"]], ["رقم الموبايل", ["phone"]], ["الماركة والموديل", ["brand", "model"]], ["نوع البايك", ["type"]],
    ["السنة والسعة", ["year", "cc"]], ["العداد", ["km"]], ["الرخصة", ["license"]], ["مرشوش ولا لأ", ["painted"]],
    ["حالل / مصاريف", ["opened", "opened_what", "needs", "needs_what"]], ["مكان المعاينة", ["city"]], ["السعر", ["price"]],
    ["3 صور على الأقل", ["photos"]], ["إخفاء اللوحة", ["hide_plate"]],
  ];
  let CHECK = [];
  const buildCheck = () => { CHECK = isAd() ? [...CHECK_BASE, [`التحويل (${adPrice()} جنيه)`, ["txn", "proof"]], ["الموافقة", ["show_phone", "agree"]]] : [...CHECK_BASE, ["الموافقة", ["agree"]]]; };
  buildCheck();
  const touched = new Set();

  function fieldEl(k) { return $(`.fld[data-k="${k}"]`, form); }
  function showErr(k, force) {
    const box = fieldEl(k);
    if (!box || box.hidden || box.closest("[hidden]")) return "";
    const msg = RULES[k] ? RULES[k]() : "";
    const show = msg && (force || touched.has(k));
    const p = $(`#e-${k}`);
    if (p) { p.textContent = show ? msg : ""; p.hidden = !show; }
    box.classList.toggle("bad", !!show);
    box.classList.toggle("good", !msg && touched.has(k));
    $$("input, select, textarea", box).forEach((el) => {
      if (show) { el.setAttribute("aria-invalid", "true"); if (p) el.setAttribute("aria-describedby", p.id); }
      else { el.removeAttribute("aria-invalid"); if (!el.closest(".ph-add")) el.removeAttribute("aria-describedby"); }
    });
    return msg;
  }

  // ---------- الشيك ليست ----------
  const slList = $("#slList"), slHead = $("#slHead");
  function renderChecklist() {
    let done = 0;
    slList.innerHTML = CHECK.map(([label, keys], i) => {
      const bad = keys.some((k) => { const b = fieldEl(k); return b && !b.hidden && RULES[k] && RULES[k](); });
      if (!bad) done++;
      return `<li class="${bad ? "" : "ok"}"><button type="button" data-i="${i}"><span class="sl-dot" aria-hidden="true">${bad ? "" : "✓"}</span>${E(label)}<span class="vh">${bad ? " — ناقص" : " — تمام"}</span></button></li>`;
    }).join("");
    const left = CHECK.length - done;
    $("#slTitle").textContent = left ? "كمّل البيانات" : "كله جاهز ✓";
    $("#slSub").textContent = left ? `باقي ${left} ${left === 1 ? "حاجة" : left <= 10 ? "حاجات" : "حاجة"} من ${CHECK.length}` : isAd() ? "دوس «ابعت الإعلان»" : "دوس «سجّل البايك وانشره»";
    const bar = $("#slBar"), c = 2 * Math.PI * 15.5;
    bar.style.strokeDasharray = `${c}`;
    bar.style.strokeDashoffset = `${c * (1 - done / CHECK.length)}`;
    $("#sl").classList.toggle("all-ok", !left);
    $$("button", slList).forEach((b) => b.onclick = () => {
      const keys = CHECK[+b.dataset.i][1];
      const k = keys.find((x) => { const bx = fieldEl(x); return bx && !bx.hidden && RULES[x] && RULES[x](); }) || keys[0];
      keys.forEach((x) => touched.add(x));
      keys.forEach((x) => showErr(x, true));
      focusField(k);
      if (window.matchMedia("(max-width: 900px)").matches) toggleList(false);
    });
  }
  function toggleList(open) { $("#sl").classList.toggle("open", open); slHead.setAttribute("aria-expanded", String(open)); }
  slHead.onclick = () => toggleList(!$("#sl").classList.contains("open"));
  function focusField(k) {
    if (k === "hide_plate" && val("hide_plate") === "yes") { const p = photos.find((x) => x.state === "plate"); if (p) return openEditor(p); }
    const box = fieldEl(k);
    if (!box) return;
    const el = $("input:not(.vh), select, textarea", box) || $("input", box);
    const top = box.getBoundingClientRect().top + window.scrollY - (window.innerWidth <= 900 ? 150 : 100);
    window.scrollTo({ top, behavior: "smooth" });
    if (el) setTimeout(() => { try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } }, 350);
  }

  // ---------- تفاعل الخانات ----------
  const conditional = () => {
    fieldEl("brand_other").hidden = val("brand") !== "other";
    fieldEl("opened_what").hidden = val("opened") !== "yes";
    fieldEl("needs_what").hidden = val("needs") !== "yes";
  };
  let ccAuto = true;
  form.addEventListener("input", (e) => {
    const k = e.target.name;
    if (k === "model" && (ccAuto || !txt("cc"))) {
      const m = (latin(e.target.value).match(/(?:^|\D)(\d{2,4})(?:\D|$)/g) || []).map((t) => Number(t.replace(/\D/g, ""))).find((n) => n >= 50 && n <= 2500 && !(n >= 1975 && n <= 2035));
      if (m) { form.elements.cc.value = m; ccAuto = true; if (touched.has("cc")) showErr("cc"); }
    }
    if (k === "cc") ccAuto = false;
    if (k === "price") pricePreview();
    if (k === "brand_other") { touched.add("brand"); showErr("brand"); }
    if (["opened", "needs", "brand"].includes(k)) conditional();
    if (k === "hide_plate") onPlateChoice();
    if (k && RULES[k]) { if (e.target.type === "radio" || e.target.type === "checkbox" || e.target.tagName === "SELECT") touched.add(k); showErr(k); }
    if (k === "opened") showErr("opened_what"); if (k === "needs") showErr("needs_what");
    renderChecklist();
    saveDraft();
  });
  form.addEventListener("change", (e) => { const k = e.target.name; if (k && RULES[k]) { touched.add(k); showErr(k); renderChecklist(); } });
  form.addEventListener("focusout", (e) => { const k = e.target.name; if (k && RULES[k] && String(e.target.value || "").trim()) { touched.add(k); showErr(k); } });

  function pricePreview() {
    const el = $("#pricePrev"), p = priceK(txt("price"));
    if (!txt("price") || !Number.isFinite(p) || p < 10 || p > 5000) { el.textContent = ""; el.hidden = true; return; }
    el.hidden = false;
    el.innerHTML = `هيتعرض على الموقع بـ <b>${(p * 1000).toLocaleString("en-US")} جنيه</b> (${p} ألف)`;
  }

  // ---------- مسودة (لو قفل الصفحة بالغلط) ----------
  const DKEY = "yj_sell_draft_v1";
  const DRAFT = ["name", "phone", "brand", "brand_other", "model", "type", "year", "cc", "km", "license", "painted", "opened", "opened_what", "needs", "needs_what", "city", "price", "extras", "hide_plate"];
  function saveDraft() { try { const d = {}; DRAFT.forEach((k) => { d[k] = val(k); }); localStorage.setItem(DKEY, JSON.stringify(d)); } catch (e) { /* مش مهم */ } }
  function loadDraft() {
    try {
      const d = JSON.parse(localStorage.getItem(DKEY) || "null");
      if (!d) return;
      DRAFT.forEach((k) => {
        const el = form.elements[k];
        if (!el || d[k] == null || d[k] === "") return;
        if (el instanceof RadioNodeList) { const r = [...el].find((x) => x.value === d[k]); if (r) r.checked = true; }
        else el.value = String(d[k]).slice(0, 400);
      });
    } catch (e) { /* مش مهم */ }
  }

  // ---------- الصور: ضغط في المتصفح + إخفاء اللوحة + رفع في الخلفية ----------
  // p = { key, base (blob من غير طمس), blob (اللي هيترفع), url, w, h, boxes:[{x,y,w,h} نسب 0..1],
  //       plate: null|"marked"|"none", state: "prep"|"plate"|"queued"|"up"|"done"|"err", pct, id, at, msg }
  const photos = [];
  const grid = $("#phGrid"), input = $("#phInput");
  let seq = 0;
  const hidePlate = () => val("hide_plate") !== "no";

  async function decode(file) {
    if (window.createImageBitmap) {
      try { return await createImageBitmap(file, { imageOrientation: "from-image" }); } catch (e) { /* نجرب الطريقة التانية */ }
    }
    return await new Promise((res, rej) => {
      const u = URL.createObjectURL(file), im = new Image();
      im.onload = () => { URL.revokeObjectURL(u); res(im); };
      im.onerror = () => { URL.revokeObjectURL(u); rej(new Error("decode")); };
      im.src = u;
    });
  }
  const toJpeg = async (c) => {
    let blob = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.82));
    if (blob && blob.size > 1.8 * 1024 * 1024) blob = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.68));
    if (!blob) throw new Error("encode");
    return blob; // canvas → JPEG جديد: من غير بيانات EXIF (ولا مكان GPS)
  };
  async function compress(file, max = 1400) {
    const src = await decode(file);
    const W = src.width || src.naturalWidth, H = src.height || src.naturalHeight;
    if (!W || !H) throw new Error("decode");
    if (Math.max(W, H) < 500) { const e = new Error("small"); e.small = true; throw e; }
    const s = Math.min(1, max / Math.max(W, H));
    const c = document.createElement("canvas");
    c.width = Math.round(W * s); c.height = Math.round(H * s);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(src, 0, 0, c.width, c.height);
    if (src.close) src.close();
    return { blob: await toJpeg(c), w: c.width, h: c.height };
  }
  // طمس قوي يشتغل على كل المتصفحات (تصغير جامد وبعدين تكبير ناعم) — النمرة ما تتقريش
  function blurRegion(ctx, b) {
    const W = ctx.canvas.width, H = ctx.canvas.height;
    const pad = Math.round(Math.min(b.w * W, b.h * H) * 0.12);
    const x = Math.max(0, Math.round(b.x * W) - pad), y = Math.max(0, Math.round(b.y * H) - pad);
    const w = Math.min(W - x, Math.round(b.w * W) + 2 * pad), h = Math.min(H - y, Math.round(b.h * H) + 2 * pad);
    if (w < 2 || h < 2) return;
    const t = document.createElement("canvas");
    t.width = Math.max(2, Math.round(w / 22)); t.height = Math.max(2, Math.round(h / 22));
    const tc = t.getContext("2d");
    tc.imageSmoothingEnabled = true;
    tc.drawImage(ctx.canvas, x, y, w, h, 0, 0, t.width, t.height);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    if ("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "high";
    ctx.drawImage(t, 0, 0, t.width, t.height, x, y, w, h);
    ctx.restore();
  }
  // الصورة النهائية: الأصل + طمس المربعات (لو فيه)
  async function finalize(p) {
    if (!p.boxes || !p.boxes.length) { p.blob = p.base; }
    else {
      const bmp = await decode(p.base);
      const c = document.createElement("canvas");
      c.width = p.w; c.height = p.h;
      const ctx = c.getContext("2d");
      ctx.drawImage(bmp, 0, 0, c.width, c.height);
      if (bmp.close) bmp.close();
      p.boxes.forEach((b) => blurRegion(ctx, b));
      p.blob = await toJpeg(c);
    }
    if (p.url) URL.revokeObjectURL(p.url);
    p.url = URL.createObjectURL(p.blob);
  }
  const b64 = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1] || ""); r.onerror = rej; r.readAsDataURL(blob); });

  function upload(p) {
    return new Promise(async (resolve) => {
      const tok = (p.tok = (p.tok || 0) + 1); // لو الصورة اتعدّلت وهي بتترفع، الرفع القديم بيتجاهل
      p.state = "up"; p.pct = 0; p.msg = ""; renderPhotos();
      let data;
      try { data = await b64(p.blob); } catch (e) { p.state = "err"; p.msg = "مشكلة في الصورة"; renderPhotos(); return resolve(false); }
      const x = new XMLHttpRequest();
      x.open("POST", "/api/sell?step=photo");
      x.setRequestHeader("Content-Type", "application/json");
      x.timeout = 60000;
      x.upload.onprogress = (ev) => { if (ev.lengthComputable) { p.pct = Math.round((ev.loaded / ev.total) * 95); paintPct(p); } };
      const done = (ok, msg) => {
        if (p.tok !== tok) return resolve(false); // نسخة قديمة — اتلغت
        p.state = ok ? "done" : "err"; p.pct = ok ? 100 : 0; p.msg = msg || ""; if (ok) p.at = Date.now(); renderPhotos(); renderChecklist(); resolve(ok);
      };
      x.onload = () => {
        let j = {}; try { j = JSON.parse(x.responseText || "{}"); } catch (e) { j = {}; }
        if (x.status === 200 && j.ok && j.id) { p.id = j.id; done(true); } else done(false, j.error || "ما اترفعتش");
      };
      x.onerror = () => done(false, "النت فصل");
      x.ontimeout = () => done(false, "النت بطيء");
      x.send(JSON.stringify({ data }));
    });
  }
  // رفع صورتين في نفس الوقت بالكتير
  let active = 0;
  function pump() {
    while (active < 2) {
      const p = photos.find((x) => x.state === "queued");
      if (!p) return;
      active++;
      upload(p).finally(() => { active--; pump(); });
    }
  }
  async function addFiles(files) {
    const room = MAX_PHOTOS - photos.length;
    const list = [...files].slice(0, Math.max(0, room));
    if (files.length > room) toastMsg(room ? `أقصى حاجة ${MAX_PHOTOS} صور — اتضاف ${list.length} بس.` : `وصلت لأقصى عدد (${MAX_PHOTOS} صور).`);
    const added = [];
    for (const f of list) {
      const p = { key: ++seq, state: "prep", pct: 0, boxes: [], plate: null };
      photos.push(p);
      added.push(p);
      renderPhotos();
      if (f.type && !/^image\//.test(f.type)) { p.state = "err"; p.msg = "ده مش صورة"; p.bad = true; renderPhotos(); continue; }
      try {
        const r = await compress(f);
        p.base = r.blob; p.w = r.w; p.h = r.h;
        p.blob = p.base;
        p.url = URL.createObjectURL(p.base);
        p.state = hidePlate() ? "plate" : "queued";
      } catch (e) {
        p.state = "err";
        p.msg = e.small ? "الصورة صغيرة أوي" : "الصيغة مش مدعومة — جرّب JPG";
        p.bad = true;
      }
      renderPhotos();
      pump();
    }
    touched.add("photos"); showErr("photos"); showErr("hide_plate"); renderChecklist();
    // إخفاء اللوحة؟ افتح المحرر على أول صورة محتاجة تحديد
    if (hidePlate() && added.some((p) => p.state === "plate")) openEditor(added.find((p) => p.state === "plate"));
  }
  input.addEventListener("change", () => { if (input.files && input.files.length) addFiles(input.files); input.value = ""; });
  const addBox = $("#phAdd");
  ["dragenter", "dragover"].forEach((ev) => addBox.addEventListener(ev, (e) => { e.preventDefault(); addBox.classList.add("drag"); }));
  ["dragleave", "drop"].forEach((ev) => addBox.addEventListener(ev, (e) => { e.preventDefault(); addBox.classList.remove("drag"); }));
  addBox.addEventListener("drop", (e) => { if (e.dataTransfer && e.dataTransfer.files.length) addFiles(e.dataTransfer.files); });

  // تغيير «تحب نخفي نمرة اللوحة؟»
  function onPlateChoice() {
    if (hidePlate()) {
      // الصور اللي اترفعت من غير طمس: ترجع تتحدد (الرفع القديم بيتلغي لوحده من Notion بعد ساعة ومبيتنشرش)
      photos.forEach((p) => {
        if (!p.base || p.state === "err" && p.bad) return;
        if (p.plate) return;
        p.tok = (p.tok || 0) + 1; p.state = "plate"; p.id = null;
      });
      $("#plateHint").hidden = false;
      const first = photos.find((p) => p.state === "plate");
      if (first) setTimeout(() => openEditor(first), 150);
    } else {
      photos.forEach((p) => { if (p.state === "plate") { p.boxes = []; p.plate = null; finalize(p).then(() => { p.state = "queued"; renderPhotos(); pump(); }); } });
      $("#plateHint").hidden = true;
    }
    renderPhotos(); renderChecklist();
  }

  function paintPct(p) { const el = grid.querySelector(`[data-key="${p.key}"] .ph-pct`); if (el) el.style.setProperty("--p", p.pct); }
  function renderPhotos() {
    grid.innerHTML = photos.map((p, i) => `
      <figure class="ph ph-${p.state}" data-key="${p.key}">
        ${p.url ? `<img src="${E(p.url)}" alt="صورة ${i + 1}" />` : `<div class="ph-ph" aria-hidden="true"></div>`}
        ${i === 0 && p.url ? `<span class="ph-cover">الغلاف</span>` : ""}
        ${p.state === "up" || p.state === "queued" || p.state === "prep" ? `<span class="ph-pct" style="--p:${p.pct || 0}" aria-label="بيترفع"></span>` : ""}
        ${p.state === "plate" ? `<button type="button" class="ph-mark" data-k="${p.key}">حدد اللوحة</button>` : ""}
        ${p.state === "done" ? `<span class="ph-ok" aria-label="اترفعت">✓</span>` : ""}
        ${p.plate === "marked" && p.state !== "plate" ? `<button type="button" class="ph-lock" data-k="${p.key}" aria-label="اللوحة متخفية في صورة ${i + 1} — عدّل" title="اللوحة متخفية — عدّل">🔒</button>` : ""}
        ${p.state === "err" ? `<span class="ph-err">${E(p.msg || "ما اترفعتش")}${p.bad ? "" : `<button type="button" class="ph-retry" data-k="${p.key}">جرّب تاني</button>`}</span>` : ""}
        <button type="button" class="ph-x" data-k="${p.key}" aria-label="شيل صورة ${i + 1}">×</button>
        ${i > 0 && p.url ? `<button type="button" class="ph-star" data-k="${p.key}" aria-label="خلي صورة ${i + 1} الغلاف" title="خليها الغلاف">★</button>` : ""}
      </figure>`).join("");
    const n = photos.filter((p) => p.state !== "err").length;
    const pend = photos.filter((p) => p.state === "plate").length;
    $("#phCount").textContent = n ? `${n} من ${MAX_PHOTOS} — ${n < MIN_PHOTOS ? `محتاج ${MIN_PHOTOS - n} كمان` : pend ? `حدد اللوحة في ${pend}` : "تمام"}` : "3 صور على الأقل، ولحد 8";
    $("#phAddTxt").textContent = photos.length ? "ضيف صور كمان" : "ضيف صور البايك";
    $("#phAdd").hidden = photos.length >= MAX_PHOTOS;
    const byKey = (b) => photos.find((p) => p.key === +b.dataset.k);
    $$(".ph-x", grid).forEach((b) => b.onclick = () => { const i = photos.findIndex((p) => p.key === +b.dataset.k); if (i >= 0) { const [p] = photos.splice(i, 1); if (p.url) URL.revokeObjectURL(p.url); renderPhotos(); touched.add("photos"); showErr("photos"); showErr("hide_plate"); renderChecklist(); } });
    $$(".ph-star", grid).forEach((b) => b.onclick = () => { const i = photos.findIndex((p) => p.key === +b.dataset.k); if (i > 0) { const [p] = photos.splice(i, 1); photos.unshift(p); renderPhotos(); } });
    $$(".ph-retry", grid).forEach((b) => b.onclick = () => { const p = byKey(b); if (p && p.blob) { p.state = "queued"; renderPhotos(); pump(); } });
    $$(".ph-mark, .ph-lock", grid).forEach((b) => b.onclick = () => { const p = byKey(b); if (p && p.base) openEditor(p); });
  }

  // ---------- محرر اللوحة: اسحب مربع على النمرة ----------
  const pe = $("#pe"), peCanvas = $("#peCanvas"), peCtx = peCanvas.getContext("2d");
  let peP = null, peBmp = null, peBoxes = [], peDrag = null, peTrap = null;
  async function openEditor(p) {
    if (!p || !p.base) return;
    peP = p;
    peBoxes = (p.boxes || []).map((b) => ({ ...b }));
    if (peBmp && peBmp.close) peBmp.close();
    peBmp = await decode(p.base);
    pe.hidden = false;
    document.body.style.overflow = "hidden";
    const idx = photos.filter((x) => x.base).indexOf(p) + 1, tot = photos.filter((x) => x.base).length;
    $("#peStep").textContent = `صورة ${idx} من ${tot}`;
    sizeEditor();
    drawEditor();
    if (!peTrap && window.trapFocus) peTrap = trapFocus($(".pe-box"));
  }
  function closeEditor() {
    pe.hidden = true;
    document.body.style.overflow = "";
    if (peTrap) { peTrap(); peTrap = null; }
    peP = null;
    renderPhotos(); renderChecklist(); showErr("hide_plate");
  }
  function sizeEditor() {
    const st = $("#peStage");
    const maxW = st.clientWidth, maxH = Math.max(220, window.innerHeight * 0.58);
    const s = Math.min(maxW / peP.w, maxH / peP.h);
    peCanvas.width = Math.round(peP.w * s); peCanvas.height = Math.round(peP.h * s);
  }
  function drawEditor() {
    if (!peP || !peBmp) return;
    const W = peCanvas.width, H = peCanvas.height;
    peCtx.drawImage(peBmp, 0, 0, W, H);
    peBoxes.forEach((b) => blurRegion(peCtx, b));
    const outline = (b, dash) => { peCtx.save(); peCtx.strokeStyle = "#fff"; peCtx.lineWidth = 2; peCtx.setLineDash(dash ? [6, 4] : []); peCtx.strokeRect(b.x * W, b.y * H, b.w * W, b.h * H); peCtx.restore(); };
    peBoxes.forEach((b) => outline(b, false));
    if (peDrag && peDrag.box) outline(peDrag.box, true);
    $("#peOk").disabled = !peBoxes.length;
    $("#peUndo").disabled = !peBoxes.length;
    $("#peOk").textContent = nextPending(peP) ? "تمام، الصورة اللي بعدها ←" : "تمام ✓";
  }
  const pt = (e) => { const r = peCanvas.getBoundingClientRect(); return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) }; };
  peCanvas.addEventListener("pointerdown", (e) => { e.preventDefault(); peCanvas.setPointerCapture(e.pointerId); peDrag = { a: pt(e), box: null }; });
  peCanvas.addEventListener("pointermove", (e) => {
    if (!peDrag) return;
    const a = peDrag.a, b = pt(e);
    peDrag.box = { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(b.x - a.x), h: Math.abs(b.y - a.y) };
    drawEditor();
  });
  const endDrag = () => {
    if (!peDrag) return;
    const b = peDrag.box;
    peDrag = null;
    if (b && b.w * peCanvas.width > 10 && b.h * peCanvas.height > 6) peBoxes.push(b);
    drawEditor();
  };
  peCanvas.addEventListener("pointerup", endDrag);
  peCanvas.addEventListener("pointercancel", endDrag);
  const nextPending = (cur) => photos.find((x) => x !== cur && x.state === "plate");
  async function commit(mark) {
    const p = peP;
    if (!p) return;
    p.boxes = mark ? peBoxes.map((b) => ({ ...b })) : [];
    p.plate = mark ? "marked" : "none";
    await finalize(p);
    p.tok = (p.tok || 0) + 1; // أي رفع قديم للصورة دي يتلغي
    p.id = null;
    p.state = "queued";
    pump();
    const nx = nextPending(p);
    if (nx) openEditor(nx); else closeEditor();
    renderPhotos(); renderChecklist();
  }
  $("#peOk").onclick = () => commit(true);
  $("#peNone").onclick = () => commit(false);
  $("#peUndo").onclick = () => { peBoxes.pop(); drawEditor(); };
  $("#peClose").onclick = closeEditor;
  pe.addEventListener("keydown", (e) => { if (e.key === "Escape") closeEditor(); });
  window.addEventListener("resize", () => { if (!pe.hidden && peP) { sizeEditor(); drawEditor(); } });

  // ---------- الإرسال ----------
  const sx = $("#sx");
  function overlay(on, title, sub, pct) {
    sx.hidden = !on;
    document.body.style.overflow = on ? "hidden" : "";
    if (!on) return;
    if (title) $("#sxTitle").textContent = title;
    if (sub != null) $("#sxSub").textContent = sub;
    if (pct != null) $("#sxBar").style.width = pct + "%";
  }
  function toastMsg(t) { const el = document.getElementById("toast"); if (!el) return; el.textContent = t; el.classList.add("show"); setTimeout(() => el.classList.remove("show"), 2600); }

  async function waitUploads() {
    const stale = photos.filter((p) => p.state === "done" && Date.now() - p.at > 45 * 60 * 1000);
    stale.forEach((p) => { p.state = "queued"; });
    photos.filter((p) => p.state === "err" && p.blob && !p.bad).forEach((p) => { p.state = "queued"; });
    pump();
    const t0 = Date.now();
    while (photos.some((p) => ["prep", "queued", "up"].includes(p.state))) {
      const tot = photos.length, ok = photos.filter((p) => p.state === "done").length;
      overlay(true, "بنرفع الصور…", `${ok} من ${tot}`, Math.round((ok / Math.max(1, tot)) * 60));
      if (Date.now() - t0 > 180000) break;
      await new Promise((r) => setTimeout(r, 300));
    }
    return photos.filter((p) => p.state === "done").length >= MIN_PHOTOS;
  }

  let sending = false;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (sending) return;
    conditional();
    Object.keys(RULES).forEach((k) => touched.add(k));
    const bad = Object.keys(RULES).filter((k) => showErr(k, true));
    renderChecklist();
    if (bad.length) {
      const order = CHECK.flatMap((c) => c[1]);
      const first = order.find((k) => bad.includes(k)) || bad[0];
      toastMsg(`باقي ${bad.length === 1 ? "حاجة واحدة" : bad.length + " حاجات"} — كمّلها علشان نقدر ننشر`);
      focusField(first);
      return;
    }
    sending = true;
    $("#sSubmit").disabled = true;
    try {
      await submit(false);
    } finally {
      sending = false;
      $("#sSubmit").disabled = false;
    }
  });

  async function submit(retried) {
    overlay(true, "بنجهّز الصور…", "", 5);
    const ready = await waitUploads();
    if (!ready) {
      overlay(false);
      touched.add("photos");
      $("#e-photos").textContent = "في صور ما اترفعتش — دوس «جرّب تاني» على الصورة أو شيلها وضيف غيرها.";
      $("#e-photos").hidden = false;
      fieldEl("photos").classList.add("bad");
      focusField("photos");
      return;
    }
    if (isAd()) {
      if (proof.state === "done" && Date.now() - proof.at > 45 * 60 * 1000) await uploadProof(); // الرفع القديم ممكن يكون انتهى
      const t0 = Date.now();
      while (proof.state === "up" && Date.now() - t0 < 60000) { overlay(true, "بنرفع سكرين التحويل…", "", 65); await new Promise((r) => setTimeout(r, 300)); }
      if (proof.state !== "done") { overlay(false); touched.add("proof"); showErr("proof", true); focusField("proof"); return; }
    }
    overlay(true, isAd() ? "بنبعت الإعلان…" : "بنسجّل بايكك…", "بنراجع البيانات", 75);
    const body = {
      name: txt("name"), phone: normPhone(txt("phone")), brand: txt("brand"), brand_other: txt("brand_other"), model: txt("model"),
      type: val("type"), year: txt("year"), cc: txt("cc"), km: txt("km"), price: txt("price"), license: val("license"), painted: val("painted"),
      opened: val("opened"), opened_what: txt("opened_what"), needs: val("needs"), needs_what: txt("needs_what"), city: txt("city"),
      extras: txt("extras"), photos: photos.filter((p) => p.state === "done").map((p) => p.id), agree: !!val("agree"),
      marketing_consent: !!val("marketing_consent"), website: txt("website"),
      hide_plate: val("hide_plate"), plates_blurred: photos.filter((p) => p.state === "done" && p.plate === "marked").length,
      ...(isAd() ? { mode: "ad", txn: latin(txt("txn")).replace(/[\s\u200e\u200f]/g, "").toUpperCase(), proof: proof.id, plan: PLAN, ad_price: adPrice(), show_phone: !!val("show_phone") } : {}),
    };
    let r, j = {};
    try {
      r = await fetch("/api/sell", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      j = await r.json().catch(() => ({}));
    } catch (err) {
      overlay(false);
      toastMsg("النت فصل — جرّب تاني، البيانات زي ما هي.");
      return;
    }
    if (r.ok && j.ok) {
      overlay(true, "تم ✓", "", 100);
      await new Promise((res) => setTimeout(res, 350));
      overlay(false);
      return success(j, body);
    }
    if (j.code === "photos_expired" && !retried) {
      photos.forEach((p) => { if (p.state === "done") p.state = "queued"; });
      if (isAd() && proof.blob) await uploadProof();
      return submit(true);
    }
    if (j.code === "commission_seller") {
      overlay(false);
      phoneBlocked = j.error; lastChecked = normPhone(txt("phone"));
      touched.add("phone"); showErr("phone", true); renderChecklist(); focusField("phone");
      return;
    }
    overlay(false);
    if (j.errors) {
      Object.entries(j.errors).forEach(([k, msg]) => {
        const p = $(`#e-${k}`);
        if (p) { p.textContent = msg; p.hidden = false; fieldEl(k) && fieldEl(k).classList.add("bad"); }
      });
      const first = CHECK.flatMap((c) => c[1]).find((k) => j.errors[k]) || Object.keys(j.errors)[0];
      toastMsg("راجع الخانات اللي باللون الأحمر");
      focusField(first);
      return;
    }
    toastMsg(j.error || "حصلت مشكلة — جرّب تاني بعد دقيقة.");
  }

  // ---------- إيصال الاستلام ----------
  const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  function stamp(d) {
    const h = d.getHours(), m = String(d.getMinutes()).padStart(2, "0");
    return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()} · ${((h + 11) % 12) + 1}:${m} ${h < 12 ? "ص" : "م"}`;
  }
  function success(j, b) {
    try { localStorage.removeItem(DKEY); } catch (e) { /* مش مهم */ }
    const code = j.code;
    const ad = b.mode === "ad", price = b.ad_price, video = b.plan === "video";
    const live = !ad && j.status === "published";
    const brand = b.brand === "other" ? b.brand_other : b.brand;
    const priceK_ = priceK(b.price);
    const first = b.name.split(/\s+/)[0];
    const ref = `YJ-${code}-${Date.now().toString(36).slice(-4).toUpperCase()}`;
    const waMsg = ad
      ? `السلام عليكم، بعت إعلان بـ${price} جنيه (${video ? "على الموقع وبفيديو" : "على الموقع بس"}) — كود #${code} (${brand} ${b.model} ${b.year}). رقم العملية: ${b.txn}. رقم الإيصال: ${ref}`
      : `السلام عليكم، سجّلت بايك على الموقع — كود #${code} (${brand} ${b.model} ${b.year}). رقم الإيصال: ${ref}`;
    const wa = `https://wa.me/${CS_WA}?text=${encodeURIComponent(waMsg)}`;
    const waSold = `https://wa.me/${CS_WA}?text=${encodeURIComponent(`السلام عليكم، البايك كود #${code} (${brand} ${b.model} ${b.year}) اتباع. شيلوه من الموقع لو سمحت.`)}`;
    const done = $("#sellDone");
    done.innerHTML = `
      <article class="cert" tabindex="-1" aria-labelledby="certH">
        <header class="cert-band">
          <span class="cert-logo" dir="ltr"><span class="logo-mark">YJ</span><span>MOTORCYCLES</span></span>
          <span class="cert-doc">${ad ? `إيصال طلب إعلان (${price} جنيه)` : "إيصال استلام إعلان"}</span>
        </header>
        <div class="cert-body">
          <div class="cert-seal ${live ? "" : "is-review"}" aria-hidden="true">
            <svg viewBox="0 0 120 120">
              <defs><linearGradient id="sg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${live ? "#4ade80" : "#fcd34d"}"/><stop offset="1" stop-color="${live ? "#15803d" : "#b45309"}"/></linearGradient></defs>
              <path fill="url(#sg)" d="${rosette()}"/>
              <circle cx="60" cy="60" r="41" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1.2" stroke-dasharray="2 3"/>
              <circle cx="60" cy="60" r="35" fill="rgba(0,0,0,.18)"/>
              ${live ? `<path d="M44 61l11 11 22-24" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>` : `<circle cx="60" cy="60" r="16" fill="none" stroke="#fff" stroke-width="5"/><path d="M60 51v10l7 5" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`}
            </svg>
          </div>
          <p class="cert-kicker">${ad ? "مستني تأكيد التحويل" : live ? "اتسجّل واتأكد" : "اتسجّل — قيد المراجعة"}</p>
          <h2 id="certH">${ad ? "استلمنا طلب إعلانك" : "استلمنا بايكك"} يا ${E(first)}</h2>
          <p class="cert-sub">${ad ? `هنتأكد إن الـ${price} جنيه وصلت، وبعدها بننشر البايك على الموقع برقمك${video ? "، وبفيديو على تيك توك وإنستجرام،" : ""} خلال 48 ساعة. لو ما اتنشرش خلال 48 ساعة من تأكيد التحويل، الـ${price} بترجعلك كاملة.` : live ? "الإعلان بيظهر على الموقع خلال دقايق، بنفس الكود ده." : "السعر بعيد شوية عن إعلانات نفس الموديل، فهيتراجع من فريق YJ قبل النشر. عادةً في نفس اليوم، وهنكلمك لو محتاجين نعدّل حاجة."}</p>
          <div class="cert-code">
            <small>كود البايك</small>
            <b dir="ltr">#${E(code)}</b>
            <button type="button" class="cert-copy" id="certCopy">نسخ الكود</button>
          </div>
          <dl class="cert-dl">
            <div><dt>البايك</dt><dd dir="auto">${E(brand)} ${E(b.model)} · ${E(b.year)}</dd></div>
            <div><dt>السعر على الموقع</dt><dd>${(priceK_ * 1000).toLocaleString("en-US")} جنيه</dd></div>
            <div><dt>المعاينة</dt><dd>${E(b.city)}</dd></div>
            <div><dt>الصور</dt><dd>${b.photos.length} صور</dd></div>
            <div><dt>التاريخ</dt><dd>${stamp(new Date())}</dd></div>
            ${ad ? `<div><dt>رقم العملية</dt><dd dir="ltr">${E(b.txn)}</dd></div>` : ""}
            <div><dt>الحالة</dt><dd class="${live ? "st-live" : "st-review"}"><i></i>${ad ? "مستني تأكيد التحويل" : live ? "اتنشر" : "قيد المراجعة"}</dd></div>
          </dl>
          <div class="cert-fee">
            <span class="cf-ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg></span>
            ${ad ? `<div><b>إعلان ${video ? "على الموقع وبفيديو" : "على الموقع بس"}: ${price} جنيه، ومفيش عمولة</b><span>المشترين هيكلموك إنت على رقمك، والاتفاق بينك وبينهم. إحنا بنعلن عن البايك ومش بنضمن إنه يتباع.</span></div>`
              : `<div><b>العمولة: 5,000 جنيه بس</b><span>بتتدفع <u>بعد ما البايك يتباع</u>. مفيش أي مبلغ مقدم، ولا رسوم نشر.</span></div>`}
          </div>
          <ol class="cert-steps">
            ${ad ? `<li><b>بنتأكد</b> إن التحويل وصل</li>
            <li>${video ? "<b>بننزّل الفيديو</b> على تيك توك وإنستجرام YJ" : "<b>بننشر الإعلان</b> على الموقع خلال 48 ساعة"}</li>
            <li><b>البايك بيظهر برقمك</b> والمشترين بيكلموك</li>`
              : `<li><b>الإعلان</b> بيظهر بالكود #${E(code)}</li>
            <li><b>المشترين</b> بيكلمونا وإحنا بنفرزهم</li>
            <li><b>بنكلمك</b> نرتّب المعاينة</li>`}
          </ol>
          ${ad && video ? `<p class="cert-tip">عندك فيديو للبايك؟ ابعتهولنا على واتساب بالكود #${E(code)} ونستخدمه في الفيديو.</p>` : ""}
          <div class="cert-actions">
            ${live ? `<a class="btn btn-primary" href="/b/${E(code)}">شوف إعلانك</a>` : ""}
            <a class="btn btn-wa" href="${E(wa)}" target="_blank" rel="noopener">
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.52 3.48A11.9 11.9 0 0 0 12.04 0C5.5 0 .2 5.3.2 11.84c0 2.08.54 4.12 1.58 5.92L0 24l6.4-1.68a11.8 11.8 0 0 0 5.64 1.44h.01c6.53 0 11.84-5.3 11.84-11.84 0-3.16-1.23-6.13-3.37-8.44z"/></svg>
              كلّمنا على واتساب
            </a>
          </div>
          <div class="cert-sold">
            <b>لما البايك يتباع، بلّغنا</b>
            <span>ابعتلنا رسالة برايفت على واتساب بالكود #${E(code)} علشان نشيله من الموقع ومايفضلش معروض للبيع${ad ? "، والناس ماتفضلش تكلمك عليه" : ""}.</span>
            <a href="${E(waSold)}" target="_blank" rel="noopener" dir="ltr">${CS_WA.slice(1).replace(/(\d{4})(\d{3})(\d{4})/, "$1 $2 $3")}</a>
          </div>
          <p class="cert-foot">احتفظ بالكود واذكره في أي تواصل معانا · رقم الإيصال <span dir="ltr">${E(ref)}</span></p>
        </div>
      </article>
      <button type="button" class="sd-edit" id="sellAgain">سجّل بايك تاني</button>`;
    form.hidden = true;
    $("#sl").hidden = true;
    $("#modeSec").hidden = true;
    $("#modeBar").hidden = true;
    const st = $("#sellTabs"); if (st) st.hidden = true;
    done.hidden = false;
    document.querySelector(".sell2").classList.add("is-done");
    window.scrollTo({ top: Math.max(0, done.getBoundingClientRect().top + window.scrollY - 90), behavior: "smooth" });
    setTimeout(() => { const c = $(".cert", done); if (c) c.focus({ preventScroll: true }); }, 400);
    $("#certCopy").onclick = async () => {
      try { await navigator.clipboard.writeText(String(code)); $("#certCopy").textContent = "اتنسخ ✓"; }
      catch (e) { $("#certCopy").textContent = `#${code}`; }
    };
    $("#sellAgain").onclick = () => location.reload();
  }
  // ختم بحواف مسننة (زي ختم الشهادات)
  function rosette() {
    const pts = [], n = 28;
    for (let i = 0; i < n * 2; i++) {
      const a = (Math.PI * i) / n - Math.PI / 2, r = i % 2 ? 52 : 57;
      pts.push(`${(60 + r * Math.cos(a)).toFixed(2)},${(60 + r * Math.sin(a)).toFixed(2)}`);
    }
    return "M" + pts.join("L") + "Z";
  }

  // ---------- شريط «دي بايكات اتنشرت عندنا»: أول 4 بايكات من /live.js ليهم صور ----------
  (function showcase() {
    const box = $("#showcase"), row = $("#scRow");
    if (!box || !row || typeof BIKES === "undefined") return;
    const list = BIKES.filter((b) => b.live && Array.isArray(b.photos) && b.photos.length).slice(0, 4);
    if (!list.length) return;
    const esc = (x) => String(x).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    row.innerHTML = list.map((b) => `<a class="sc-item" href="/b/${encodeURIComponent(b.code)}"><img src="${esc(b.photos[0])}" alt="${esc(`${b.brand || ""} ${b.model || ""} ${b.year || ""}`.trim())}" loading="lazy" decoding="async" width="150" height="150" /><span>كود ${esc(b.code)} — ${esc(b.price)} ألف</span></a>`).join("");
    box.hidden = false;
  })();

  // ---------- طريقة العرض: الاختيارين ----------
  // العمولة متوقفة مؤقتًا (عندنا بايكات كتير شغالين عليها)، فالفورم مش بيفتح غير لما يختار إعلان من الاتنين
  const toEl = (el) => setTimeout(() => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 76, behavior: "smooth" }), 30);
  function setMode(plan, scroll) {
    PLAN = Object.hasOwn(PLANS, plan) ? plan : "";
    MODE = PLAN ? "ad" : "";
    $$(".mode-card").forEach((c) => { const on = !!PLAN && c.dataset.plan === PLAN; c.classList.toggle("on", on); c.setAttribute("aria-checked", String(on)); });
    $$("[data-mode]", document).forEach((el) => { if (el.classList.contains("mode-card")) return; el.hidden = !MODE || el.dataset.mode !== MODE; });
    $("#sellSec").hidden = !MODE;
    $("#modeSec").classList.toggle("picked", !!MODE);
    $$("[data-adp]").forEach((el) => { el.textContent = adPrice(); });
    $$("[data-only]").forEach((el) => { el.hidden = el.dataset.only !== PLAN; });
    if (MODE) $("#modeName").textContent = PLANS[PLAN].name;
    $("#confirmN").textContent = isAd() ? "7" : "6";
    buildCheck();
    try { const u = new URL(location.href); if (MODE) { u.searchParams.set("mode", MODE); u.searchParams.set("plan", PLAN); } else { u.searchParams.delete("mode"); u.searchParams.delete("plan"); } history.replaceState(history.state, "", u.pathname + u.search + u.hash); } catch (e) { /* مش مهم */ }
    if (isAd()) checkPhone();
    $$(".fld", form).forEach((b) => { const k = b.dataset.k; if (k && touched.has(k)) showErr(k); });
    renderChecklist();
    if (scroll) toEl($(MODE ? "#sellSec" : "#modeSec"));
  }
  $$(".mode-card").forEach((c) => (c.onclick = () => (c.dataset.plan ? setMode(c.dataset.plan, true) : toEl($("#modeSec")))));
  $("#modeChange").onclick = () => setMode("", true);

  // الإعلان المدفوع للناس الجديدة بس: بنسأل السيرفر أول ما الرقم يكمل (قبل ما يتعب ويملا كل حاجة)
  let lastChecked = "";
  async function checkPhone() {
    const ph = normPhone(txt("phone"));
    if (!isAd() || !/^01[0125]\d{8}$/.test(ph) || ph === lastChecked) return;
    lastChecked = ph;
    try {
      const r = await fetch("/api/sell?step=check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ phone: ph }) });
      const j = await r.json().catch(() => ({}));
      phoneBlocked = j && j.ok && j.allowed === false ? j.error || "الرقم ده عندنا ببايك بالعمولة — كلّمنا على واتساب." : "";
    } catch (e) { phoneBlocked = ""; }
    if (phoneBlocked) touched.add("phone");
    showErr("phone"); renderChecklist();
  }
  form.elements.phone.addEventListener("input", () => { if (normPhone(txt("phone")) !== lastChecked) phoneBlocked = ""; });
  form.elements.phone.addEventListener("change", checkPhone);
  form.elements.phone.addEventListener("focusout", checkPhone);

  // رقم إنستاباي: نسخ
  $("#payCopy").onclick = async () => {
    try { await navigator.clipboard.writeText($("#payNum").textContent.trim()); $("#payCopy").textContent = "اتنسخ ✓"; }
    catch (e) { $("#payCopy").textContent = "انسخه بإيدك"; }
    setTimeout(() => { $("#payCopy").textContent = "نسخ الرقم"; }, 2000);
  };

  // سكرين التحويل: بيتصغّر ويترفع زي صور البايك (JPEG من غير بيانات مخفية)
  function renderProof() {
    const box = $("#proofBox");
    $$(".proof-thumb", box).forEach((x) => x.remove());
    $("#proofAdd").hidden = proof.state !== "none" && proof.state !== "err";
    if (proof.state === "none") return;
    const t = document.createElement("div");
    t.className = "proof-thumb " + proof.state;
    t.innerHTML = `${proof.url ? `<img src="${E(proof.url)}" alt="سكرين التحويل" />` : ""}<span>${proof.state === "up" ? "بيترفع…" : proof.state === "done" ? "اترفع ✓" : E(proof.msg || "ما اترفعش")}</span>${proof.state !== "up" ? `<button type="button" class="btn btn-ghost" id="proofRedo">${proof.state === "err" ? "جرّب تاني" : "غيّر الصورة"}</button>` : ""}`;
    box.appendChild(t);
    const redo = $("#proofRedo");
    if (redo) redo.onclick = () => { if (proof.state === "err" && proof.blob) return uploadProof(); $("#proofInput").click(); };
  }
  async function uploadProof() {
    proof.state = "up"; proof.msg = ""; renderProof(); showErr("proof"); renderChecklist();
    const tok = (proof.tok = (proof.tok || 0) + 1);
    let ok = false, msg = "";
    try {
      const data = await b64(proof.blob);
      const r = await fetch("/api/sell?step=photo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ data }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok && j.id) { proof.id = j.id; ok = true; } else msg = j.error || "ما اترفعش";
    } catch (e) { msg = "النت فصل"; }
    if (proof.tok !== tok) return false;
    proof.state = ok ? "done" : "err"; proof.msg = msg; if (ok) proof.at = Date.now();
    touched.add("proof"); renderProof(); showErr("proof"); renderChecklist();
    return ok;
  }
  $("#proofInput").addEventListener("change", async (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!f) return;
    try {
      const c = await compress(f, 1600);
      if (proof.url) URL.revokeObjectURL(proof.url);
      proof = { state: "up", id: "", blob: c.blob, url: URL.createObjectURL(c.blob), at: 0 };
    } catch (err) { proof = { state: "err", msg: err && err.small ? "الصورة صغيرة أوي — خد سكرين شوت كامل." : "مقدرناش نقرا الصورة — جرّب سكرين شوت تاني." }; touched.add("proof"); renderProof(); showErr("proof"); return renderChecklist(); }
    uploadProof();
  });

  // من الحاسبة (calc.js): البيانات بتتنقل للفورم، وبيختار الإعلان لو لسه ما اختارش
  window.YJSell = {
    open(d) {
      if (d) {
        Object.keys(d).forEach((k) => {
          const el = form.elements[k];
          if (!el) return;
          if (el instanceof RadioNodeList) { const r = [...el].find((x) => x.value === d[k]); if (r) r.checked = true; }
          else el.value = String(d[k]).slice(0, 40);
        });
        conditional(); saveDraft();
      }
      setMode(PLAN, true);
    },
  };

  // ---------- بداية ----------
  setMode(new URLSearchParams(location.search).get("plan") || "");
  loadDraft();
  conditional();
  $("#plateHint").hidden = !hidePlate();
  pricePreview();
  renderPhotos();
  renderChecklist();
  $$(".fe", form).forEach((p) => { p.hidden = true; p.setAttribute("role", "alert"); });
})();
