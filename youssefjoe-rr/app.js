    // ====== الإعدادات ======
    const WHATSAPP = "201041322971";      // رقم الواتساب
    const MAX_PHOTOS = 8;                 // أقصى عدد صور لكل بايك
    const EXTS = ["jpg", "jpeg", "png", "webp"];

    const TYPES = { all: "الكل", sport: "سبورت", naked: "نيكد", scooter: "سكوتر", cruiser: "كروزر", touring: "تورينج" };
    const BRAND_AR = { Honda: "هوندا", Kawasaki: "كاواساكي", Suzuki: "سوزوكي", BMW: "بي إم دبليو" };
    const ALIASES = [
      ["هورنت", "hornet"], ["هوندا", "honda"], ["كاواساكي", "kawasaki"], ["كوزاكي", "kawasaki"],
      ["سوزوكي", "suzuki"], ["هايابوزا", "hayabusa"], ["هيبوزا", "hayabusa"], ["نينجا", "ninja"],
      ["سبورت", "sport"], ["نيكد", "naked"], ["سكوتر", "scooter"], ["برجمان", "burgman"], ["ستيد", "steed"],
      ["اف فور", "f4i"], ["كود", ""]
    ];

    const SELL_WHATSAPP = "201065173490"; // رقم يوسف الشخصي — لفورم "بيع بايكك" بس

    // فتح واتساب برسالة جاهزة — شغال جوه متصفحات فيسبوك/إنستجرام/تيك توك
    // (window.open بيتمنع جوه التطبيقات دي، فبنفتح في نفس الصفحة + نظهر بديل لو ما فتحش)
    window.sendWA = function (phone, text) {
      const clean = String(text).replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, "").replace(/[ \t]+\n/g, "\n").trim();
      const url = `https://api.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(clean)}`;
      let box = document.getElementById("waFallback");
      if (!box) {
        box = document.createElement("div");
        box.id = "waFallback"; box.className = "wa-fallback";
        document.body.appendChild(box);
      }
      const local = "0" + String(phone).replace(/^20/, "");
      box.innerHTML = `<div class="wf-card"><button class="wf-x" aria-label="قفل">×</button>
        <b>لو واتساب ما فتحش لوحده</b>
        <a class="btn btn-wa" href="${url}" target="_top" rel="noopener">افتح واتساب وابعت الرسالة</a>
        <button class="btn btn-ghost wf-copy" type="button">انسخ الرسالة</button>
        <small>أو ابعتها على الرقم <span dir="ltr">${local.replace(/(\d{4})(\d{3})(\d{4})/, "$1 $2 $3")}</span></small></div>`;
      box.querySelector(".wf-x").onclick = () => box.classList.remove("show");
      box.querySelector(".wf-copy").onclick = async () => {
        try { await navigator.clipboard.writeText(clean); box.querySelector(".wf-copy").textContent = "اتنسخت ✓"; }
        catch (e) { prompt("انسخ الرسالة:", clean); }
      };
      box.classList.add("show");
      location.href = url;
    };

    const $ = (s) => document.querySelector(s);
    // دالة الـ escape الوحيدة لأي نص بيتحط في HTML (سواء من المستخدم أو من bikes.js)
    const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const waLink = (msg) => { let t = String(msg); try { t = decodeURIComponent(t); } catch (e) { /* نص فيه % عادي */ } return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(t)}`; };
    const title = (b) => `${b.brand} ${b.model}`;
    const fmt = (n) => n.toLocaleString("en-US");
    const norm = (s) => {
      s = String(s).toLowerCase()
        .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
        .replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");
      ALIASES.forEach(([a, e]) => { s = s.split(a).join(" " + e + " "); });
      return s.replace(/[-_]/g, "").replace(/\s+/g, " ").trim();
    };

    // عروض لفترة محدودة: sale = { off: 5, until: "ISO" } — بتتلغي لوحدها لما الوقت يخلص
    const NOW = Date.now();
    BIKES.forEach((b) => { if (b.sale && NOW < Date.parse(b.sale.until)) { b.was = b.price; b.price = b.price - b.sale.off; b.saleUntil = Date.parse(b.sale.until); } });
    const SALE_END = Math.max(0, ...BIKES.filter((b) => b.was).map((b) => b.saleUntil));
    const bikes = BIKES.map((b) => ({
      ...b,
      _hay: norm([b.code, "code" + b.code, b.brand, b.model, b.model.replace(/\s/g, ""), b.year, b.cc, b.type, TYPES[b.type], BRAND_AR[b.brand], b.location].join(" ")),
    }));
    // YJ Value Picks (valuePicks.js) — اختياري: لو الملف مش محمّل الموقع شغال عادي
    const VP = {};
    if (typeof VALUE_PICKS !== "undefined") VALUE_PICKS.forEach((v) => { if (v && v.code && v.min >= 0 && v.max >= v.min) VP[v.code] = v; });
    const VP_NOTE = typeof VALUE_NOTE !== "undefined" ? VALUE_NOTE : "";
    const vpRange = (v) => `أقل من متوسط السوق بحوالي <span class="vp-pct" dir="ltr">${v.min}%</span> إلى <span class="vp-pct" dir="ltr">${v.max}%</span>`;
    const vpList = () => bikes.filter((b) => VP[b.code] && b.status === "available").sort((a, b) => VP[b.code].max - VP[a.code].max || VP[b.code].min - VP[a.code].min);
    const state = { q: "", type: "all", brand: "", budget: "", sort: "new", sale: false };

    // ---------- photos ----------
    // images/bikes/index.json (from `npm run images`) = { code: عدد الصور } — لو موجود بنعرف عدد الصور من الأول
    // ونطلب webp على طول. لو مش موجود الموقع بيشتغل عادي بالـ jpg.
    let PHOTO_INDEX = null;
    const photoIndexReady = fetch("images/bikes/index.json", { cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : null)).then((j) => { PHOTO_INDEX = j; }).catch(() => {});
    function photoSrc(code, i, ext = 0) { return `images/bikes/${code}-${i}.${EXTS[ext]}`; }
    function photoSrcCard(code) { return `images/bikes/cards/${code}.webp`; }
    // ترتيب المحاولة لصورة رقم i: webp الأول وبعده jpg/jpeg/png
    function photoChain(code, i) {
      const jpg = ["jpg", "jpeg", "png"].map((e) => `images/bikes/${code}-${i}.${e}`);
      if (PHOTO_INDEX && !PHOTO_INDEX[code]) return [...jpg, `images/bikes/${code}-${i}.webp`]; // مفيش webp للبايك ده
      return [`images/bikes/${code}-${i}.webp`, ...jpg];
    }
    function placeholder(b) {
      return `<div class="ph"><div>
        <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="14" cy="42" r="10"/><circle cx="50" cy="42" r="10"/><path d="M14 42h14l8-14h10l4 14"/><path d="M36 28l-6-8h-6"/><path d="M44 20h6"/></svg>
        <b>${esc(title(b))}</b><small>الصور على واتساب — كود ${esc(b.code)}</small></div></div>`;
    }
    // يجرب لينكات بالترتيب لحد ما واحد يشتغل، وبعدها onFail
    function imgChain(urls, alt, onFail, opts = {}) {
      const img = new Image();
      img.alt = alt;
      img.loading = opts.loading || "lazy";
      img.decoding = "async";
      if (opts.width) { img.width = opts.width; img.height = opts.height; }
      let k = 0;
      img.onerror = () => { k++; if (k < urls.length) img.src = urls[k]; else onFail(img); };
      img.src = urls[0];
      return img;
    }
    function imgWithFallback(b, i, onFail) {
      return imgChain(EXTS.map((_, e) => photoSrc(b.code, i, e)), `${title(b)} ${b.year || ""}`, onFail);
    }

    // ---------- render ----------
    // حالة الرخصة من حقل license
    const licenseOk = (lic) => { const t = String(lic || ""); return !/منتهية/.test(t) && /سارية|سنة|سنين|سنتين|شهور|هتتجدد|متجدد|لحد|حتى/.test(t); };
    function licenseChip(lic) {
      const t = String(lic || "").trim();
      if (!t || t === "—") return "";
      if (/منتهية/.test(t)) return `<span class="spec-warn">رخصة منتهية</span>`;
      if (/سارية|سنة|سنين|سنتين|شهور|هتتجدد|لحد|حتى/.test(t)) return `<span class="spec-ok">رخصة سارية</span>`;
      if (/إفراج|افراج/.test(t)) return `<span class="spec-neutral">إفراج</span>`;
      return "";
    }
    function card(b) {
      const el = document.createElement("article");
      el.className = "card";
      el.tabIndex = 0;
      el.innerHTML = `
        <div class="card-media">
          <span class="pill pill-code">#${b.code}</span>
          ${b.status !== "available" ? `<span class="pill pill-status ${b.status}">${b.status === "sold" ? "اتباع" : "محجوز"}</span>` : ""}
          ${b.inspected || (VP[b.code] && VP[b.code].report) ? `<span class="pill pill-checked"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg>مكشوف عليه</span>` : ""}
          ${b.was ? `<span class="pill pill-sale">🔥 خصم ${fmt(b.was - b.price)},000</span>` : ""}
        </div>
        <div class="card-body">
          ${VP[b.code] ? `<div class="vp-badge"><span class="vp-tag">💎 اختيارات YJ</span><span>${vpRange(VP[b.code])}</span></div>` : ""}
          <div class="card-title"><h3>${esc(title(b))}</h3><span class="year">${esc(b.year || "")}</span></div>
          <div class="specs">
            <span>${esc(b.cc)}cc</span>
            ${b.km !== "—" ? `<span>${esc(b.km)} كم</span>` : ""}
            ${b.location !== "—" ? `<span>📍 ${esc(b.location)}</span>` : ""}
            ${licenseChip(b.license)}
            ${b.needs ? `<span class="spec-money" title="${esc(b.needs)}">محتاج مصاريف</span>` : ""}
          </div>
          <div class="card-foot">
            <div class="price">${b.was ? `<s class="was">${fmt(b.was)}</s>` : ""}${fmt(b.price)}<small>ألف ج.م</small></div>
            <a class="btn btn-wa" target="_blank" rel="noopener" href="${waLink(`السلام عليكم، عايز أستفسر عن بايك كود ${b.code} — ${title(b)} ${b.year || ""}`)}">واتساب</a>
          </div>
        </div>`;
      const media = el.querySelector(".card-media");
      const cardUrls = [photoSrcCard(b.code), ...["jpg", "jpeg", "png", "webp"].map((e) => `images/bikes/${b.code}-1.${e}`)];
      media.prepend(imgChain(cardUrls, `${title(b)} ${b.year || ""} — كود ${b.code}`, (img) => img.replaceWith(Object.assign(document.createElement("div"), { innerHTML: placeholder(b) }).firstElementChild), { width: 480, height: 600 }));
      el.addEventListener("click", (e) => { if (!e.target.closest("a")) openBike(b.code); });
      el.addEventListener("keydown", (e) => { if (e.key === "Enter") openBike(b.code); });
      return el;
    }

    function filtered() {
      const tokens = norm(state.q).split(" ").filter(Boolean);
      let list = bikes.filter((b) => {
        if (state.sale && !b.was) return false;
        if (state.type !== "all" && b.type !== state.type) return false;
        if (state.brand && b.brand !== state.brand) return false;
        if (state.budget) { const [lo, hi] = state.budget.split("-").map(Number); if (b.price < lo || b.price > hi) return false; }
        return tokens.every((t) => b._hay.includes(t));
      });
      const s = state.sort;
      list.sort((a, b) =>
        s === "low" ? a.price - b.price :
        s === "high" ? b.price - a.price :
        s === "year" ? (b.year || 0) - (a.year || 0) : b.code - a.code);
      // sold / reserved go last
      const rank = { available: 0, reserved: 1, sold: 2 };
      return list.sort((a, b) => rank[a.status] - rank[b.status]);
    }

    function render() {
      const list = filtered();
      const grid = $("#grid");
      if (!grid) return;
      grid.innerHTML = "";
      $("#count").innerHTML = `<b>${list.length}</b> بايك${state.q ? ` لـ "${esc(state.q)}"` : ""}`;
      if (!list.length) {
        grid.innerHTML = `<div class="empty" style="grid-column:1/-1"><h3>مفيش نتيجة مطابقة دلوقتي</h3>
          <p>بس ممكن يكون عندي اللي بتدور عليه ومش متنزل. ابعتلي وأنا أدوّرلك.</p><br/>
          <a class="btn btn-wa" target="_blank" rel="noopener" href="${waLink(`السلام عليكم، بدور على: ${state.q || "بايك"}`)}">دوّرلي على واتساب</a></div>`;
        return;
      }
      const frag = document.createDocumentFragment();
      list.forEach((b) => frag.appendChild(card(b)));
      grid.appendChild(frag);
    }

    // ---------- modal ----------
    function openBike(code, push = true) {
      const b = bikes.find((x) => x.code === +code);
      if (!b) return;
      const main = $("#mMain"), thumbs = $("#mThumbs");
      thumbs.innerHTML = "";
      main.innerHTML = `<div class="track" dir="ltr"></div><button class="g-nav g-prev" aria-label="الصورة اللي قبلها">‹</button><button class="g-nav g-next" aria-label="الصورة اللي بعدها">›</button><span class="g-count"></span>`;
      const track = main.querySelector(".track"), count = main.querySelector(".g-count");
      const prev = main.querySelector(".g-prev"), next = main.querySelector(".g-next");
      const slides = () => [...track.children];
      const idx = () => Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
      const go = (n) => { const k = Math.max(0, Math.min(slides().length - 1, n)); track.scrollTo({ left: k * track.clientWidth, behavior: "smooth" }); };
      const sync = () => {
        const n = slides().length, k = Math.min(idx(), n - 1);
        count.textContent = n > 1 ? `${k + 1} / ${n}` : "";
        [prev, next, count].forEach((el) => el.style.display = n > 1 ? "" : "none");
        thumbs.style.display = n > 1 ? "" : "none";
        [...thumbs.children].forEach((t, i) => t.classList.toggle("active", i === k));
      };
      prev.onclick = () => go(idx() - 1);
      next.onclick = () => go(idx() + 1);
      let raf; track.addEventListener("scroll", () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(sync); });
      const alt = `${title(b)} ${b.year || ""} — كود ${b.code}`;
      const openCode = b.code;
      // شريحة لصورة رقم i — لو فشلت في كل الصيغ: تتشال فورًا (ومع probe: نوقف اللي بعدها)
      const addSlide = (i, probe) => {
        const slide = document.createElement("div"); slide.className = "slide";
        const thumb = document.createElement("img"); thumb.alt = `${alt} — صورة ${i}`; thumb.decoding = "async";
        thumb.tabIndex = 0; thumb.setAttribute("role", "button");
        thumb.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); thumb.click(); } });
        const urls = photoChain(b.code, i);
        // عدد الصور معروف (index) → المصغرة تاخد نفس اللينك (نفس الطلب، من الكاش). غير كده تستنى الصورة تحمّل
        if (probe) thumb.style.display = "none"; else thumb.src = urls[0];
        const img = imgChain(urls, `${alt} — صورة ${i}`, () => {
          slide.remove(); thumb.remove();
          if (!track.children.length) main.innerHTML = placeholder(b);
          sync();
        }, { loading: i === 1 ? "eager" : "lazy" });
        if (i === 1) img.fetchPriority = "high";
        img.addEventListener("load", () => {
          if (thumb.src !== img.src) thumb.src = img.src;
          thumb.style.display = ""; sync();
          if (probe && i < MAX_PHOTOS && $("#modal").classList.contains("open") && main.dataset.code == openCode) addSlide(i + 1, true);
        });
        thumb.addEventListener("click", () => go([...thumbs.children].indexOf(thumb)));
        slide.appendChild(img); track.appendChild(slide); thumbs.appendChild(thumb);
        sync();
      };
      main.dataset.code = b.code;
      photoIndexReady.then(() => {
        if (main.dataset.code != openCode) return;
        const n = PHOTO_INDEX && PHOTO_INDEX[b.code];
        if (n) { for (let i = 1; i <= Math.min(n, MAX_PHOTOS); i++) addSlide(i, false); }
        else addSlide(1, true); // مفيش index: نجرب 1 وبعدين 2... ونقف عند أول صورة مش موجودة
      });
      sync();

      const msg = `السلام عليكم، عايز أستفسر عن بايك كود ${b.code} — ${title(b)} ${b.year || ""}`;
      $("#mInfo").innerHTML = `
        <button class="close" aria-label="إغلاق">×</button>
        <div><span class="pill pill-code" style="position:static;display:inline-block">#${b.code}</span>
          ${b.status !== "available" ? `<span class="pill pill-status ${b.status}" style="position:static;display:inline-block">${b.status === "sold" ? "اتباع" : "محجوز"}</span>` : ""}</div>
        <h2>${esc(title(b))} ${esc(b.year || "")}</h2>
        <div class="modal-price">${b.was ? `<s class="was">${fmt(b.was)}</s>` : ""}<b>${fmt(b.price)}</b><small>ألف جنيه — قابل للتفاوض</small></div>
        ${b.was ? `<div class="sale-note">🔥 عرض لفترة محدودة — باقي <b data-countdown="${b.saleUntil}">—</b></div>` : ""}
        ${VP[b.code] ? `<div class="vp-box">
          <div class="vp-badge"><span class="vp-tag">💎 اختيارات YJ</span><span>${vpRange(VP[b.code])}</span>${VP[b.code].report ? `<span class="vp-checked">✓ مكشوف عليه</span>` : ""}</div>
          <p class="vp-note">${esc(VP_NOTE)}</p>
          ${VP[b.code].report ? `<a class="vp-report" href="${esc(VP[b.code].report)}" target="_blank" rel="noopener"><img src="${esc(VP[b.code].report)}" alt="تقرير الكشف — كود ${b.code}" loading="lazy" /><span>تقرير الكشف — اضغط للتكبير</span></a>` : ""}
        </div>` : ""}
        ${b.inspected ? `<div class="vp-box trust">
          <div class="tr-row"><span class="tr-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg></span><div><b>مكشوف عليه</b><small>تقرير فحص بتاريخ <span class="vp-pct" dir="ltr">${esc(b.inspected)}</span></small></div></div>
          ${licenseOk(b.license) ? `<div class="tr-row"><span class="tr-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/><path d="M10 14l2 2 3.5-3.5"/></svg></span><div><b>رخصة سارية</b><small>${esc(b.license)}</small></div></div>` : ""}
          ${b.report ? `<a class="vp-report" href="${esc(b.report)}" target="_blank" rel="noopener"><img src="${esc(b.report)}" alt="تقرير الفحص — كود ${b.code}" loading="lazy" /><span>تقرير الفحص — اضغط للتكبير</span></a>` : ""}
        </div>` : ""}
        <div class="kv">
          <div><small>الموديل</small><b>${esc(b.year || "—")}</b></div>
          <div><small>السعة</small><b>${esc(b.cc)}cc</b></div>
          <div><small>العداد</small><b>${esc(b.km)}</b></div>
          <div><small>النوع</small><b>${esc(TYPES[b.type] || "")}</b></div>
          <div style="grid-column:1/-1"><small>مكان المعاينة</small><b>${esc(b.location)}</b></div>
          <div style="grid-column:1/-1"><small>الرخصة</small><b>${esc(b.license)}</b></div>
        </div>
        <ul class="feat">${(b.features || []).map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
        <div class="modal-actions">
          <a class="btn btn-wa" target="_blank" rel="noopener" href="${waLink(msg)}">اسأل عن البايك ده على واتساب</a>
          <button class="btn btn-ghost" id="share" title="مشاركة">مشاركة</button>
        </div>
        <p class="note">اطلب صور وفيديو إضافي على واتساب — ابعت الكود #${b.code}</p>`;
      // شريط ثابت تحت الشاشة على الموبايل: السعر + زرار واتساب (نفس الرسالة)
      let cta = document.getElementById("modalCta");
      if (!cta) { cta = document.createElement("div"); cta.id = "modalCta"; cta.className = "modal-cta"; document.body.appendChild(cta); }
      cta.innerHTML = `<div class="mc-price">${b.was ? `<s>${fmt(b.was)}</s>` : ""}<b>${fmt(b.price)}</b><small>ألف ج.م</small></div>
        <a class="btn btn-wa" target="_blank" rel="noopener" href="${waLink(msg)}">اسأل عن البايك ده على واتساب</a>`;
      $("#mInfo .close").onclick = closeBike;
      $("#share").onclick = () => shareBike(b);
      $("#modal").classList.add("open");
      $("#modal").setAttribute("aria-hidden", "false");
      $("#modal .modal-box").setAttribute("aria-label", `${title(b)} ${b.year || ""} — كود ${b.code}`);
      if (!bikeTrap) bikeTrap = trapFocus($("#modal .modal-box"));
      document.body.style.overflow = "hidden";
      $("#modal").scrollTop = 0;
      if (location.hash !== `#bike-${b.code}`) {
        // push a history entry so the phone's back button closes the bike instead of leaving the site
        if (push) history.pushState({ bike: b.code }, "", `#bike-${b.code}`);
        else history.replaceState(null, "", `#bike-${b.code}`);
      }
    }
    let bikeTrap = null;
    function hideBike() {
      if (bikeTrap) { bikeTrap(); bikeTrap = null; }
      $("#modal").classList.remove("open");
      $("#modal").setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
    }
    function closeBike() {
      if (!$("#modal").classList.contains("open")) return;
      if (history.state && history.state.bike) { history.back(); return; } // popstate hides it
      hideBike();
      if (location.hash.startsWith("#bike-")) history.replaceState(null, "", location.pathname + location.search);
    }
    async function shareBike(b) {
      const url = `${location.origin}/b/${b.code}`;
      const text = `${title(b)} ${b.year || ""} — ${fmt(b.price)} ألف | YJ`;
      try {
        if (navigator.share) { await navigator.share({ title: text, url }); return; }
        await navigator.clipboard.writeText(url);
        toast("اتنسخ لينك البايك ✓");
      } catch (e) { /* user cancelled */ }
    }
    // ---------- accessibility helpers ----------
    // فوكس جوه المودال: Tab بيلف جواه، والفوكس بيرجع للعنصر اللي فتحه لما يتقفل
    window.trapFocus = function (box) {
      const prev = document.activeElement;
      const sel = 'a[href],button:not([disabled]),input:not([type="hidden"]):not([tabindex="-1"]),select,textarea,[tabindex]:not([tabindex="-1"])';
      const items = () => [...box.querySelectorAll(sel)].filter((e) => e.offsetWidth || e.offsetHeight || e.getClientRects().length);
      const onKey = (e) => {
        if (e.key !== "Tab") return;
        const f = items(); if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && (document.activeElement === first || !box.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && (document.activeElement === last || !box.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
      };
      document.addEventListener("keydown", onKey);
      setTimeout(() => { const f = items(); if (f.length && !box.contains(document.activeElement)) f[0].focus(); }, 30);
      return () => { document.removeEventListener("keydown", onKey); if (prev && prev.focus && document.contains(prev)) prev.focus(); };
    };
    // رسالة خطأ تحت الفورم مربوطة بالخانة (aria-describedby) + aria-invalid
    window.fieldError = function (input, msg) {
      const form = input.form || input.closest("form");
      let p = form.querySelector(".form-err");
      if (!p) { p = document.createElement("p"); p.className = "form-err"; p.setAttribute("role", "alert"); p.id = "err-" + Math.random().toString(36).slice(2, 8); form.appendChild(p); }
      p.textContent = msg; p.hidden = false;
      form.querySelectorAll("[aria-invalid]").forEach((x) => { x.removeAttribute("aria-invalid"); x.removeAttribute("aria-describedby"); });
      input.setAttribute("aria-invalid", "true"); input.setAttribute("aria-describedby", p.id);
      input.addEventListener("input", () => { input.removeAttribute("aria-invalid"); input.removeAttribute("aria-describedby"); p.hidden = true; }, { once: true });
      input.focus();
      return false;
    };
    function toast(t) { const el = $("#toast"); el.textContent = t; el.classList.add("show"); setTimeout(() => el.classList.remove("show"), 1800); }

    // ---------- init ----------
    function init() {
      // صفحة من غير مودال البايك (البوابة الرئيسية): لينك #bike-N يروح لصفحة البايكات
      const hasModal = !!$("#modal");
      if (!hasModal) {
        const toBike = () => { const mb = location.hash.match(/^#bike-(\d+)/); if (mb) { location.replace("bikes.html" + location.hash); return true; } };
        if (toBike()) return;
        window.addEventListener("hashchange", toBike);
      }
      // روابط قديمة من الصفحة الواحدة (#bikes / #parts / #sell / #match) → الصفحة الجديدة
      const OLD = { "#bikes": "bikes.html", "#match": "bikes.html#match", "#parts": "parts.html", "#sell": "sell.html" };
      if ($("#home") && OLD[location.hash]) { location.replace(OLD[location.hash]); return; }
      if ($("#home")) window.addEventListener("hashchange", () => { if (OLD[location.hash]) location.replace(OLD[location.hash]); });

      const avail = bikes.filter((b) => b.status === "available");
      const setText = (sel, v) => { const el = $(sel); if (el) el.textContent = v; };
      setText("#liveCount", avail.length);
      setText("#sBikes", avail.length);
      setText("#sBrands", new Set(bikes.map((b) => b.brand)).size);
      setText("#sCities", new Set(bikes.map((b) => b.location).filter((l) => l !== "—")).size + "+");
      setText("#sFrom", Math.min(...avail.map((b) => b.price)));
      setText("#yr", new Date().getFullYear());
      document.querySelectorAll("[data-count]").forEach((el) => el.textContent = avail.length);

      // تمييز الصفحة الحالية في المنيو والشريط اللي تحت
      const page = document.body.dataset.page;
      document.querySelectorAll(`[data-nav="${page}"]`).forEach((a) => a.classList.add("active"));

      // أحدث البايكات (الصفحة الرئيسية)
      const latest = $("#latest");
      if (latest) [...avail].sort((a, b) => b.code - a.code).slice(0, 8).forEach((b) => latest.appendChild(card(b)));
      const offers = $("#offers");
      if (offers) {
        const list = avail.filter((b) => b.was).sort((a, b) => a.saleUntil - b.saleUntil);
        if (list.length) { list.forEach((b) => offers.appendChild(card(b))); $("#offersSec").hidden = false; }
      }
      // YJ Value Picks: شريط في الرئيسية + الصفحة المستقلة value.html
      const vpRail = $("#valuePicks"), vpGrid = $("#vgrid");
      if (vpRail || vpGrid) {
        const list = vpList();
        if (vpRail && list.length) { list.forEach((b) => vpRail.appendChild(card(b))); $("#valueSec").hidden = false; }
        if (vpGrid) {
          setText("#vpCount", list.length);
          if (list.length) list.forEach((b) => vpGrid.appendChild(card(b)));
          else vpGrid.innerHTML = `<div class="empty" style="grid-column:1/-1"><h3>مفيش اختيارات متاحة دلوقتي</h3><p>البايكات بتتضاف أول ما نلاقي فرصة سعرها أقل من السوق.</p></div>`;
        }
      }
      const types = $("#types");
      if (types) {
        const ICON = { sport: "🏁", naked: "🏍️", cruiser: "🛣️", touring: "🧳", scooter: "🛵" };
        Object.keys(ICON).forEach((k) => {
          const list = avail.filter((b) => b.type === k);
          if (!list.length) return;
          const a = document.createElement("a");
          a.className = "type-tile"; a.href = `bikes.html?type=${k}`;
          a.innerHTML = `<span class="tt-icon">${ICON[k]}</span><b>${TYPES[k]}</b><small>${list.length} بايك · من ${Math.min(...list.map((b) => b.price))} ألف</small>`;
          types.appendChild(a);
        });
      }

      // بانر العروض + العداد التنازلي
      const onBikesPage = !!$("#grid");
      const saleCount = bikes.filter((b) => b.was).length;
      if (saleCount && document.body.dataset.page !== "parts") {
        const bar = document.createElement("div");
        bar.className = "sale-bar";
        bar.innerHTML = `<a class="container sale-inner" href="bikes.html?sale=1">
          <span class="sale-text">🔥 <b>عروض الأسبوع</b> · ${saleCount} بايك</span>
          <span class="sale-timer">باقي <b data-countdown="${SALE_END}">—</b></span>
          <span class="sale-go">شوف ←</span></a>`;
        const nav = document.querySelector("header.nav");
        if (nav) nav.after(bar);
        if (onBikesPage) bar.querySelector(".sale-inner").onclick = (e) => { e.preventDefault(); toggleSale(true); $("#bikes").scrollIntoView({ behavior: "smooth" }); };
      }
      const pad = (n) => String(n).padStart(2, "0");
      const tick = () => document.querySelectorAll("[data-countdown]").forEach((el) => {
        const ms = +el.dataset.countdown - Date.now();
        if (ms <= 0) { el.textContent = "انتهى العرض"; return; }
        const d = Math.floor(ms / 86400000), h = Math.floor(ms / 3600000) % 24, m = Math.floor(ms / 60000) % 60, sec = Math.floor(ms / 1000) % 60;
        el.style.direction = d >= 1 ? "rtl" : "ltr";
        el.textContent = d >= 1 ? `${d === 1 ? "يوم" : d === 2 ? "يومين" : d <= 10 ? d + " أيام" : d + " يوم"} و ${h} ساعة` : `${pad(h)}:${pad(m)}:${pad(sec)}`;
      });
      tick(); setInterval(tick, 1000);

      const onBikes = !!$("#grid");
      if (onBikes && !$("#bikesExtras")) {
        // اتنقلوا من الرئيسية: «مش عارف تختار؟» + قسم السيفتي — أعلى صفحة البايكات
        const ex = document.createElement("section");
        ex.id = "bikesExtras"; ex.className = "bikes-extras";
        ex.innerHTML = `<div class="container be-grid">
          <button class="quiz-cta" type="button" data-quiz>
            <span class="qc-icon">🎯</span>
            <span><b>مش عارف تختار؟</b><small>جاوب على 6 أسئلة وأنا أطلعلك الأنسب ليك</small></span>
            <span class="qc-arrow">←</span>
          </button>
          <a class="safety safety-sm" href="parts.html?cat=%D8%B3%D9%8A%D9%81%D8%AA%D9%8A">
            <div class="sf-text">
              <span class="sf-tag">🛡️ قبل ما تركب</span>
              <h2>السيفتي أهم من <em>البايك</em></h2>
              <p>خوذ LS2 بشهادة أمان ECE 22.06، جوانتيات بحماية مفاصل، وماسكات. البايك بيتعوض، إنت لأ.</p>
              <span class="sf-cta">جهّز نفسك ←</span>
            </div>
            <div class="sf-pics" aria-hidden="true">
              <img src="images/parts/335-1.jpg" alt="" loading="lazy" />
              <img src="images/parts/332-1.jpg" alt="" loading="lazy" />
              <img src="images/parts/344-1.jpg" alt="" loading="lazy" />
            </div>
          </a></div>`;
        const ph = document.querySelector(".page-head");
        if (ph) ph.after(ex);
      }
      if (onBikes) {
      const pq = new URLSearchParams(location.search).get("q");
      if (pq) { state.q = pq; $("#q").value = pq; }
      const chips = $("#typeChips");
      if (saleCount) {
        const sc = document.createElement("button");
        sc.className = "chip chip-sale"; sc.textContent = "🔥 العروض";
        sc.onclick = () => toggleSale(!state.sale);
        chips.appendChild(sc);
      }
      window.toggleSale = (on) => { state.sale = on; const sc = chips.querySelector(".chip-sale"); if (sc) sc.classList.toggle("active", on); render(); };
      if (new URLSearchParams(location.search).get("sale") === "1" && saleCount) { state.sale = true; const sc = chips.querySelector(".chip-sale"); if (sc) sc.classList.add("active"); }
      Object.entries(TYPES).forEach(([k, v]) => {
        if (k !== "all" && !bikes.some((b) => b.type === k)) return;
        const c = document.createElement("button");
        c.className = "chip" + (k === "all" ? " active" : "");
        c.textContent = v;
        c.onclick = () => { state.type = k; chips.querySelectorAll(".chip").forEach((x) => x.classList.toggle("active", x === c)); render(); };
        chips.appendChild(c);
      });

      const params = new URLSearchParams(location.search);
      const pt = params.get("type");
      if (pt && TYPES[pt]) { state.type = pt; chips.querySelectorAll(".chip:not(.chip-sale)").forEach((x) => x.classList.toggle("active", x.textContent === TYPES[pt])); }
      const pb = params.get("budget");
      if (pb && /^\d+-\d+$/.test(pb)) {
        state.budget = pb;
        const bs = $("#budget");
        if (![...bs.options].some((o) => o.value === pb)) { const [lo, hi] = pb.split("-"); bs.add(new Option(+hi > 9999 ? `فوق ${lo} ألف` : `${lo} — ${hi} ألف`, pb)); }
        bs.value = pb;
      }
      const brandSel = $("#brand");
      brandSel.innerHTML = `<option value="">كل الماركات</option>` +
        [...new Set(bikes.map((b) => b.brand))].map((b) => `<option value="${esc(b)}">${esc(b)}</option>`).join("");
      brandSel.onchange = (e) => { state.brand = e.target.value; render(); };
      $("#budget").onchange = (e) => { state.budget = e.target.value; render(); };
      $("#sort").onchange = (e) => { state.sort = e.target.value; render(); };

      let t;
      $("#q").addEventListener("input", (e) => { clearTimeout(t); t = setTimeout(() => { state.q = e.target.value; render(); }, 150); });
      $("#heroSearch").addEventListener("submit", (e) => { e.preventDefault(); state.q = $("#q").value; render(); $("#bikes").scrollIntoView({ behavior: "smooth" }); });
      document.querySelectorAll(".quick button").forEach((btn) => btn.onclick = () => {
        $("#q").value = btn.dataset.q; state.q = btn.dataset.q; render(); $("#bikes").scrollIntoView({ behavior: "smooth" });
      });
      } else {
        // الرئيسية: البحث بيودّي على صفحة البايكات
        const go = (q) => { location.href = "bikes.html" + (q ? "?q=" + encodeURIComponent(q) : ""); };
        const hs = $("#heroSearch");
        if (hs) hs.addEventListener("submit", (e) => { e.preventDefault(); go($("#q").value.trim()); });
        document.querySelectorAll(".quick button").forEach((btn) => btn.onclick = () => go(btn.dataset.q));
      }

      document.querySelectorAll("[data-wa]").forEach((a) => a.href = waLink(a.dataset.wa));

      if ($("#matchForm")) $("#matchForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const f = new FormData(e.target);
        const phone = String(f.get("phone") || "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[^\d+]/g, "");
        if (!String(f.get("name") || "").trim()) return fieldError(e.target.name, "اكتب اسمك");
        if (!/^(\+?20)?0?1[0125]\d{8}$/.test(phone)) return fieldError(e.target.phone, "اكتب رقم موبايل صحيح (11 رقم يبدأ بـ 01)");
        const lead = Object.fromEntries(f.entries());
        lead.phone = phone;
        // save to Notion in the background — WhatsApp opens right away either way
        try { fetch("/api/lead", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(lead), keepalive: true }).catch(() => {}); } catch (err) { /* ignore */ }
        const msg = `السلام عليكم، أنا ${f.get("name")}، دوّرلي على بايك:\nالنوع: ${f.get("type")}\nالميزانية: ${f.get("budget")}\nالاستخدام: ${f.get("use")}\nالمحافظة: ${f.get("city") || "—"}\nموديل معيّن: ${f.get("model") || "—"}`;
        sendWA(WHATSAPP, msg);
      });

      if (!hasModal) { document.querySelectorAll("[data-wa]").forEach((a) => a.href = waLink(a.dataset.wa)); return; }
      $("#modal").addEventListener("click", (e) => { if (e.target.id === "modal") closeBike(); });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeBike(); });
      window.addEventListener("popstate", () => {
        const m = location.hash.match(/^#bike-(\d+)/);
        if (m) openBike(m[1], false); else hideBike();
      });
      $("#modalBack").onclick = closeBike;

      render();
      const m = location.hash.match(/^#bike-(\d+)/);
      if (m) openBike(m[1], false);
    }
    init();
