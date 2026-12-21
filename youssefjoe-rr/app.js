    // ====== الإعدادات ======
    const WHATSAPP = "201041322971";      // رقم الواتساب
    const MAX_PHOTOS = 8;                 // أقصى عدد صور لكل بايك
    const EXTS = ["jpg", "jpeg", "png", "webp"];

    const TYPES = { all: "الكل", sport: "سبورت", naked: "نيكد", scooter: "سكوتر", cruiser: "كروزر", touring: "تورينج" };
    const BRAND_AR = { "Honda": "هوندا", "Kawasaki": "كاواساكي", "Suzuki": "سوزوكي", "BMW": "بي إم دبليو", "Yamaha": "ياماها", "KTM": "كي تي إم", "Ducati": "دوكاتي", "Triumph": "ترايمف", "Harley-Davidson": "هارلي", "Aprilia": "أبريليا", "Vespa": "فيسبا", "Piaggio": "بياجيو", "Hojan": "هوجن", "Haojue": "هاوجي", "Dayun": "دايون", "Halawa": "حلاوة", "Benelli": "بينيلي", "Zontes": "زونتس", "Keeway": "كيواي", "Vigorey": "فيجوري", "CFMoto": "سي إف موتو", "QJ Motor": "كيو جي", "Voge": "فوج", "Lifan": "ليفان", "Loncin": "لونسين", "Zongshen": "زونجشن", "Qingqi": "تشينجي", "Jincheng": "جينشنج", "Jialing": "جيالينج", "Bajaj": "بجاج", "TVS": "تي في إس", "Hero": "هيرو", "SYM": "إس واي إم", "Kymco": "كيمكو" };
    // الماركات الصيني بتتجمع تحت فلتر واحد «صيني»
    const CN_BRANDS = ["Hojan", "Haojue", "Dayun", "Halawa", "Benelli", "Zontes", "Keeway", "Vigorey", "CFMoto", "QJ Motor", "Voge", "Lifan", "Loncin", "Zongshen", "Qingqi", "Jincheng", "Jialing", "Haojiang", "QJ", "QJMotor"];
    const brandKey = (brand) => (CN_BRANDS.includes(brand) ? "china" : brand);
    const BRAND_LABEL = (k) => (k === "china" ? "صيني" : BRAND_AR[k] || k);
    // عيلة الموديل: كل الهورنت 600 (ABS / Injection) تحت اسم واحد، وهكذا
    const FAMILIES = [
      [/hornet\s*600/i, "Hornet 600"], [/hornet\s*9\d\d/i, "Hornet 919"],
      [/cbr\s*600\s*rr/i, "CBR600RR"], [/f4i/i, "CBR600 F4i"],
      [/cbr\s*(900|1000)\s*rr|fireblade/i, "Fireblade"],
      [/^z\s*1000(?!\s*sx)/i, "Z1000"],
    ];
    const familyOf = (model) => { const m = String(model); for (const [re, n] of FAMILIES) if (re.test(m)) return n; return m.replace(/\s*\([^)]*\)\s*/g, " ").trim(); };
    const BUDGETS = [["0-150", "لحد 150 ألف"], ["150-250", "150 — 250 ألف"], ["250-400", "250 — 400 ألف"], ["400-600", "400 — 600 ألف"], ["600-99999", "فوق 600 ألف"]];
    const ALIASES = [
      ["هورنت", "hornet"], ["هوندا", "honda"], ["كاواساكي", "kawasaki"], ["كوزاكي", "kawasaki"],
      ["سوزوكي", "suzuki"], ["هايابوزا", "hayabusa"], ["هيبوزا", "hayabusa"], ["نينجا", "ninja"],
      ["سبورت", "sport"], ["نيكد", "naked"], ["اسكوتر", "scooter"], ["سكوتر", "scooter"], ["برجمان", "burgman"], ["ستيد", "steed"],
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
    // البحث: الناس بتكتب الموديل بالعربي أو بالإنجليزي، ومع غلط إملائي — فبنوحّد الاتنين قبل المقارنة
    // (كلمة أو كلمتين بالعربي ← اسم الموديل بالإنجليزي). الترتيب مهم: الأطول الأول.
    const PHRASES = [
      ["سي بي ار", "cbr"], ["سيبيار", "cbr"], ["سي بي اف", "cbf"], ["سي بي", "cb"], ["سيبي", "cb"],
      ["هورنيت", "hornet"], ["هورنتت", "hornet"], ["هورنط", "hornet"],
      ["جي اس اكس ار", "gsxr"], ["جي اس اكس", "gsx"], ["جكسر", "gsxr"], ["جيكسر", "gsxr"], ["جيكسار", "gsxr"], ["جي اس ار", "gsr"],
      ["ار ار", "rr"], ["ار اس", "rs"], ["ار وان", "r1"], ["ار 1", "r1"], ["ار 6", "r6"], ["ار سكس", "r6"],
      ["زد اكس", "zx"], ["زد", "z"], ["في تي اكس", "vtx"], ["في تي ار", "vtr"], ["اكس ار", "xr"],
      ["بي كينج", "bking"], ["بيكينج", "bking"], ["بي كنج", "bking"],
      ["سيلفر وينج", "silver wing"], ["سلفر وينج", "silver wing"], ["سيلفروينج", "silver wing"],
      ["فاراديرو", "varadero"], ["فارديرو", "varadero"], ["فراديرو", "varadero"],
      ["شادو", "shadow"], ["ماجنا", "magna"], ["ام تي", "mt"], ["اف زد", "fz"], ["فيزر", "fazer"], ["فايزر", "fazer"],
      ["ديوك", "duke"], ["كي تي ام", "ktm"], ["بي ام دبليو", "bmw"], ["بي ام", "bmw"], ["بمو", "bmw"],
      ["كواساكي", "kawasaki"], ["كاوازاكي", "kawasaki"], ["كاوا", "kawasaki"], ["سوزكي", "suzuki"], ["سوزوكي", "suzuki"],
      ["ياماها", "yamaha"], ["يماها", "yamaha"], ["بيرجمان", "burgman"], ["هايبوسا", "hayabusa"], ["هايابوسا", "hayabusa"],
      ["اسكوتر", "scooter"], ["سكوتر", "scooter"], ["كروزر", "cruiser"], ["كروز", "cruiser"], ["تورينج", "touring"], ["تورنج", "touring"],
      ["سبور", "sport"], ["ريس", "sport"], ["رياضي", "sport"], ["نيكيد", "naked"], ["عريان", "naked"], ["اوف رود", "offroad"], ["اوفرود", "offroad"],
    ].map(([a, e]) => [a.split(" "), e]).sort((x, y) => y[0].length - x[0].length);
    const phrases = (s) => {
      const w = s.split(" "), out = [];
      for (let i = 0; i < w.length;) {
        const hit = PHRASES.find(([a]) => a.every((x, k) => w[i + k] === x));
        if (hit) { out.push(hit[1]); i += hit[0].length; } else out.push(w[i++]);
      }
      return out.join(" ");
    };
    const norm = (s) => {
      s = String(s).toLowerCase()
        .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
        .replace(/[\u064B-\u0652\u0640]/g, "")
        .replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي");
      ALIASES.forEach(([a, e]) => { s = s.split(a).join(" " + e + " "); });
      s = s.replace(/[-_]/g, "").replace(/[.,،؛;:!?؟'"()\[\]/\\|+*]/g, " ").replace(/\s+/g, " ").trim();
      return phrases(s);
    };
    // كلمات مالهاش لازمة في البحث («عايز بايك هوندا» = «هوندا»)
    const STOP = new Set(["بايك", "بايكات", "موتوسيكل", "موتسيكل", "موتوسيكلات", "مكنه", "عايز", "عاوز", "محتاج", "دورلي", "دور", "ب", "في", "من", "علي", "و", "موديل", "سنه", "حاجه", "جنيه", "ج", "م", "cc", "سي", "الف", "ك", "ابو", "بتاع", "لو", "سمحت"]);
    // «هوندا 150 الف» / «لحد 200» = ميزانية لحد الرقم ده (بالألف)، و«600cc» = 600
    function parseQuery(q) {
      let s = norm(q), max = 0;
      s = s.replace(/(^|\s)ب(?=\d)/g, "$1");
      s = s.replace(/(\d+)\s*(cc|سي سي|سيسي)(?=\s|$)/g, "$1");
      s = s.replace(/(لحد|تحت|اقل من|اقل|حدود|في حدود|بحد اقصي)\s*(\d{2,4})(\s*(الف|k))?(?=\s|$)/g, (_, a, n) => { max = +n; return " "; });
      s = s.replace(/(\d{2,4})\s*(الف|k)(?=\s|$)/g, (_, n) => { max = +n; return " "; });
      return { tokens: s.split(" ").filter((t) => t && !STOP.has(t) && !(t.length === 1 && /[\u0600-\u06FF]/.test(t))), max };
    }
    // غلط إملائي: حرف زيادة/ناقص/غلط/مبدّل = مسافة 1
    function editDist(a, b, k) {
      if (Math.abs(a.length - b.length) > k) return k + 1;
      let p2 = [], p = Array.from({ length: b.length + 1 }, (_, j) => j);
      for (let i = 1; i <= a.length; i++) {
        const c = [i]; let best = i;
        for (let j = 1; j <= b.length; j++) {
          c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
          if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], p2[j - 2] + 1);
          best = Math.min(best, c[j]);
        }
        if (best > k) return k + 1;
        p2 = p; p = c;
      }
      return p[b.length];
    }
    const NUM_RE = new Map();
    function tokHit(b, t) {
      if (/^\d+$/.test(t)) { // رقم: لازم يبقى رقم لوحده (600 تلاقي CBR600RR، بس 150 ما تلاقيش 2015)
        if (!NUM_RE.has(t)) NUM_RE.set(t, new RegExp("(^|\\D)" + t + "(\\D|$)"));
        return NUM_RE.get(t).test(b._hay);
      }
      if (b._hay.includes(t)) return t.length > 2 || b._words.some((w) => w.startsWith(t));
      if (t.length < 5 || /\d/.test(t)) return false; // الكلمات القصيرة (gsxr/gsr) لازم تبقى مظبوطة
      const k = t.length >= 7 ? 2 : 1;
      return b._words.some((w) => w.length >= 3 && (editDist(t, w, k) <= k || (w.length > t.length && editDist(t, w.slice(0, t.length), k) <= k)));
    }

    // عروض لفترة محدودة: sale = { off: 5, until: "ISO" } — بتتلغي لوحدها لما الوقت يخلص
    const NOW = Date.now();
    BIKES.forEach((b) => { if (b.sale && NOW < Date.parse(b.sale.until)) { b.was = b.price; b.price = b.price - b.sale.off; b.saleUntil = Date.parse(b.sale.until); } });
    const SALE_END = Math.max(0, ...BIKES.filter((b) => b.was).map((b) => b.saleUntil));
    const bikes = BIKES.map((b) => ({
      ...b,
      fam: familyOf(b.model),
      bkey: brandKey(b.brand),
      _hay: norm([b.code, "code" + b.code, b.brand, b.model, b.model.replace(/\s/g, ""), b.model.replace(/([a-z])(\d)/gi, "$1 $2").replace(/(\d)([a-z])/gi, "$1 $2"), b.year, b.cc, b.type, TYPES[b.type], BRAND_AR[b.brand], b.location].join(" ")),
    }));
    bikes.forEach((b) => { b._words = [...new Set(b._hay.split(" "))]; });
    // YJ Value Picks (valuePicks.js) — اختياري: لو الملف مش محمّل الموقع شغال عادي
    const VP = {};
    if (typeof VALUE_PICKS !== "undefined") VALUE_PICKS.forEach((v) => { if (v && v.code && v.min >= 0 && v.max >= v.min) VP[v.code] = v; });
    const VP_NOTE = typeof VALUE_NOTE !== "undefined" ? VALUE_NOTE : "";
    const vpRange = (v) => `أقل من متوسط السوق بحوالي <span class="vp-pct" dir="ltr">${v.min}%</span> إلى <span class="vp-pct" dir="ltr">${v.max}%</span>`;
    const vpList = () => bikes.filter((b) => VP[b.code] && b.status === "available").sort((a, b) => VP[b.code].max - VP[a.code].max || VP[b.code].min - VP[a.code].min);
    const state = { q: "", type: "all", brand: "", model: "", budget: "", sort: "new", sale: false, all: false };

    // ---------- photos ----------
    // images/bikes/index.json (from `npm run images`) = { code: عدد الصور } — لو موجود بنعرف عدد الصور من الأول
    // ونطلب webp على طول. لو مش موجود الموقع بيشتغل عادي بالـ jpg.
    let PHOTO_INDEX = null;
    const photoIndexReady = fetch("images/bikes/index.json", { cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : null)).then((j) => { PHOTO_INDEX = j; }).catch(() => {});
    // البايكات اللايف (من فورم «بيع بايكك» عن طريق /live.js) صورها جاية من /api/photo
    const LIVEP = {};
    BIKES.forEach((b) => { if (b && b.live && Array.isArray(b.photos) && b.photos.length) LIVEP[b.code] = b.photos.filter((u) => typeof u === "string" && u.startsWith("/api/photo?")); });
    function photoSrc(code, i, ext = 0) { return `images/bikes/${code}-${i}.${EXTS[ext]}`; }
    function photoSrcCard(code) { return LIVEP[code] && LIVEP[code].length ? LIVEP[code][0] : `images/bikes/cards/${code}.webp`; }
    // ترتيب المحاولة لصورة رقم i: webp الأول وبعده jpg/jpeg/png
    function photoChain(code, i) {
      if (LIVEP[code]) return LIVEP[code][i - 1] ? [LIVEP[code][i - 1]] : [];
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
      // البايكات اللايف صورها من /api/photo (زي /bikes)، والثابتة من images/bikes
      const urls = LIVEP[b.code] ? photoChain(b.code, i) : EXTS.map((_, e) => photoSrc(b.code, i, e));
      if (!urls.length) { const img = new Image(); setTimeout(() => onFail(img), 0); return img; }
      return imgChain(urls, `${title(b)} ${b.year || ""}`, onFail);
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
          ${b.ad ? `<span class="pill pill-ad">كلّم صاحبه مباشرة</span>` : ""}
        </div>
        <div class="card-body">
          ${VP[b.code] ? `<div class="vp-badge"><span class="vp-tag">💎 اختيارات YJ</span><span>${vpRange(VP[b.code])}</span></div>` : ""}
          <div class="card-title"><h3>${esc(title(b))}</h3><span class="year">${esc(b.year || "")}</span></div>
          <div class="specs">
            ${b.cc ? `<span>${esc(b.cc)}cc</span>` : ""}
            ${b.km !== "—" ? `<span>${esc(b.km)} كم</span>` : ""}
            ${b.location !== "—" ? `<span>📍 ${esc(b.location)}</span>` : ""}
            ${licenseChip(b.license)}
            ${b.needs ? `<span class="spec-money" title="${esc(b.needs)}">محتاج مصاريف</span>` : ""}
          </div>
          <div class="card-foot">
            <div class="price">${b.was ? `<s class="was">${fmt(b.was)}</s>` : ""}${fmt(b.price)}<small>ألف ج.م</small></div>
            ${b.ad ? `<button type="button" class="btn btn-wa">رقم صاحبه</button>` : `<a class="btn btn-wa" target="_blank" rel="noopener" href="${waLink(`السلام عليكم، عايز أستفسر عن بايك كود ${b.code} — ${title(b)} ${b.year || ""}`)}">واتساب</a>`}
          </div>
        </div>`;
      const media = el.querySelector(".card-media");
      const cardUrls = LIVEP[b.code] ? [photoSrcCard(b.code)] : [photoSrcCard(b.code), ...["jpg", "jpeg", "png", "webp"].map((e) => `images/bikes/${b.code}-1.${e}`)];
      media.prepend(imgChain(cardUrls, `${title(b)} ${b.year || ""} — كود ${b.code}`, (img) => img.replaceWith(Object.assign(document.createElement("div"), { innerHTML: placeholder(b) }).firstElementChild), { width: 480, height: 600 }));
      el.addEventListener("click", (e) => { if (!e.target.closest("a")) openBike(b.code); });
      el.addEventListener("keydown", (e) => { if (e.key === "Enter") openBike(b.code); });
      return el;
    }

    // فلتر واحد لكل حاجة — skip بيستثني فلاتر معينة عشان نحسب العدد جنب كل اختيار
    function passes(b, skip = "") {
      if (state.sale && !b.was) return false;
      if (!skip.includes("t") && state.type !== "all" && b.type !== state.type) return false;
      if (!skip.includes("b") && state.brand && b.bkey !== state.brand) return false;
      if (!skip.includes("m") && state.model && b.fam !== state.model) return false;
      if (!skip.includes("p") && state.budget && !inBudget(b, state.budget)) return false;
      if (skip.includes("q")) return true;
      const q = query();
      if (q.max && b.price > q.max) return false;
      return q.tokens.every((t) => tokHit(b, t));
    }
    let _qs = null, _qv = null;
    const query = () => { if (_qs !== state.q) { _qs = state.q; _qv = parseQuery(state.q); } return _qv; };
    let relaxed = false; // true = مفيش بايك فيه كل الكلمات، فبنعرض الأقرب
    // «150 — 250» = أكتر من 150 لحد 250 — عشان البايك اللي بـ 150 بالظبط ما يتحسبش في خانتين
    function inBudget(b, v) { const [lo, hi] = v.split("-").map(Number); return b.price <= hi && (lo === 0 || b.price > lo); }
    const sorter = (s) => (a, b) =>
      s === "low" ? a.price - b.price :
      s === "high" ? b.price - a.price :
      s === "year" ? (b.year || 0) - (a.year || 0) || b.code - a.code : b.code - a.code;
    function filtered() {
      const rank = { available: 0, reserved: 1, sold: 2 };
      relaxed = false;
      let list = bikes.filter((b) => passes(b));
      const q = query();
      if (!list.length && q.tokens.length > 1) {
        // مفيش بايك فيه كل الكلمات: نعرض اللي فيه أكتر عدد منها (والميزانية لو اتكتبت)
        const sc = new Map();
        bikes.forEach((b) => { if (!passes(b, "q") || (q.max && b.price > q.max)) return; const n = q.tokens.filter((t) => tokHit(b, t)).length; if (n) sc.set(b, n); });
        if (sc.size) { relaxed = true; return [...sc.keys()].sort(sorter(state.sort)).sort((a, b) => sc.get(b) - sc.get(a)).sort((a, b) => rank[a.status] - rank[b.status]); }
      }
      return list.sort(sorter(state.sort)).sort((a, b) => rank[a.status] - rank[b.status]);
    }
    const isLanding = () => !state.q && state.type === "all" && !state.brand && !state.model && !state.budget && !state.sale && !state.all;
    const minPrice = (list) => Math.min(...list.map((b) => b.price));
    const countBy = (list, key) => list.reduce((m, b) => m.set(b[key], (m.get(b[key]) || 0) + 1), new Map());
    // صورة الغلاف لمجموعة: أحدث بايك فيها (ولو صورته مش موجودة اللي بعده)
    // صور غلاف مختارة بالإيد (أوضح صور) — لو البايك مش في المجموعة بناخد الأحدث
    const COVERS = [427, 160, 465, 152, 441, 9, 165, 408, 63, 467];
    function coverImg(list, alt) {
      const rank = (b) => { const i = COVERS.indexOf(b.code); return i < 0 ? 1e6 - b.code : i; };
      const urls = [...list].sort((a, b) => rank(a) - rank(b)).slice(0, 4).map((b) => photoSrcCard(b.code));
      return imgChain(urls, alt, (img) => img.remove(), { width: 480, height: 600 });
    }

    // ---------- URL: كل اختيار بيتسجل في اللينك (زرار الرجوع في الموبايل بيرجع خطوة) ----------
    let lastSearch = location.search;
    function syncURL(push) {
      const p = new URLSearchParams();
      if (state.type !== "all") p.set("type", state.type);
      if (state.brand) p.set("brand", state.brand);
      if (state.model) p.set("model", state.model);
      if (state.budget) p.set("budget", state.budget);
      if (state.q) p.set("q", state.q);
      if (state.sale) p.set("sale", "1");
      if (state.all && isLanding() === false && p.toString() === "") p.set("all", "1");
      const qs = p.toString(), url = location.pathname + (qs ? "?" + qs : "");
      if (url === location.pathname + location.search) return;
      history[push ? "pushState" : "replaceState"](null, "", url);
      lastSearch = location.search;
    }
    function readParams() {
      const p = new URLSearchParams(location.search);
      const t = p.get("type"); state.type = t && TYPES[t] ? t : "all";
      const br = p.get("brand"); state.brand = br && bikes.some((b) => b.bkey === br) ? br : "";
      const m = p.get("model"); state.model = m && bikes.some((b) => b.fam === m) ? m : "";
      const bu = p.get("budget"); state.budget = bu && /^\d+-\d+$/.test(bu) ? bu : "";
      state.q = (p.get("q") || "").slice(0, 60);
      state.sale = p.get("sale") === "1" && bikes.some((b) => b.was);
      state.all = p.get("all") === "1";
      const qi = $("#q"); if (qi) qi.value = state.q;
      lastSearch = location.search;
    }
    // اختيار من أي مكان: يحدّث الفلتر، يصلّح الاختيارات اللي بقت مستحيلة، ويطلع لأول النتايج
    function pick(changes, push = true) {
      Object.assign(state, changes);
      if (state.model && !bikes.some((b) => b.fam === state.model && passes(b, "m"))) state.model = "";
      if (state.brand && !bikes.some((b) => b.bkey === state.brand && passes(b, "bm"))) state.brand = "";
      if (isLanding() && !changes.all) state.all = false;
      syncURL(push);
      render();
      const top = isLanding() ? $(".page-head") : $("#bikes");
      if (top) window.scrollTo({ top: Math.max(0, top.getBoundingClientRect().top + window.scrollY - (isLanding() ? 0 : 64)), behavior: "smooth" });
    }

    function render() {
      const grid = $("#grid");
      if (!grid) return;
      const landing = isLanding();
      $("#browse").hidden = !landing;
      const ex = $("#bikesExtras"); if (ex) ex.hidden = landing; // في الصفحة الأولى الكويز والسيفتي فوق
      $("#bikes").hidden = landing;
      $("#results").hidden = landing;
      if (landing) { renderBrowse(); return; }
      renderRefine();
      const list = filtered();
      grid.innerHTML = "";
      const parts = [state.type !== "all" && TYPES[state.type], !state.model && state.brand && BRAND_LABEL(state.brand), state.model, state.budget && (BUDGETS.find(([v]) => v === state.budget) || [, "ميزانية مخصوصة"])[1], state.q && `"${state.q}"`, state.sale && "العروض"].filter(Boolean);
      $("#count").innerHTML = `<b>${list.length}</b> بايك${parts.length ? ` <span>· ${parts.map(esc).join(" · ")}</span>` : ""}${relaxed ? ` <span class="relaxed">· مفيش بايك فيه كل الكلام ده، دول الأقرب</span>` : ""}`;
      if (!list.length) {
        grid.className = "grid";
        grid.innerHTML = `<div class="empty" style="grid-column:1/-1"><h3>مفيش نتيجة مطابقة دلوقتي</h3>
          <p>بس ممكن يكون عندي اللي بتدور عليه ومش متنزل. ابعتلي وأنا أدوّرلك.</p><br/>
          <a class="btn btn-wa" target="_blank" rel="noopener" href="${waLink(`السلام عليكم، بدور على: ${parts.join(" — ") || "بايك"}`)}">دوّرلي على واتساب</a></div>`;
        return;
      }
      // مجموعات حسب الموديل — إلا لو اخترت موديل أو بتبحث (ساعتها قايمة واحدة)
      const groups = new Map();
      list.forEach((b) => { if (!groups.has(b.fam)) groups.set(b.fam, []); groups.get(b.fam).push(b); });
      const frag = document.createDocumentFragment();
      if (state.model || state.q || groups.size === 1) {
        grid.className = "grid";
        list.forEach((b) => frag.appendChild(card(b)));
      } else {
        grid.className = "groups";
        const SHOW = 8;
        [...groups.entries()].sort((a, b) => b[1].length - a[1].length || minPrice(a[1]) - minPrice(b[1])).forEach(([fam, g]) => {
          const sec = document.createElement("section");
          sec.className = "grp";
          const brands = [...new Set(g.map((b) => b.brand))].join(" / ");
          sec.innerHTML = `<div class="grp-head"><div><h3 dir="ltr">${esc(fam)}</h3><small>${esc(brands)} · ${g.length} بايك · من ${fmt(minPrice(g))} ألف</small></div>
            ${g.length > 1 ? `<button type="button" class="grp-all">${g.length > SHOW ? `الـ ${g.length} كلهم` : "شوفهم"} ←</button>` : ""}</div><div class="rail"></div>`;
          const rail = sec.querySelector(".rail");
          g.slice(0, SHOW).forEach((b) => rail.appendChild(card(b)));
          if (g.length > SHOW) {
            const more = document.createElement("button");
            more.type = "button"; more.className = "card grp-more";
            more.innerHTML = `<b>+${g.length - SHOW}</b><span>شوف كل الـ ${g.length}<br/><span dir="ltr">${esc(fam)}</span></span>`;
            more.onclick = () => pick({ model: fam });
            rail.appendChild(more);
          }
          const ga = sec.querySelector(".grp-all");
          if (ga) ga.onclick = () => pick({ model: fam });
          frag.appendChild(sec);
        });
      }
      grid.appendChild(frag);
    }

    // صفوف الفلترة فوق النتايج — كل اختيار جنبه عدده
    function renderRefine() {
      const box = $("#refine");
      const row = (label, items, active, onPick, ltr) => {
        const shown = items.filter((it) => it.n > 0 || it.v === active);
        if (shown.length < 2) return ""; // اختيار واحد بس؟ مفيش داعي للصف
        return `<div class="rf-row"><span class="rf-label">${label}</span><div class="chips">
          <button type="button" class="chip${!active ? " active" : ""}" data-v="">الكل</button>
          ${shown.map((it) => `<button type="button" class="chip${it.v === active ? " active" : ""}" data-v="${esc(it.v)}"${ltr ? ' dir="ltr"' : ""}>${esc(it.t)} <i>${it.n}</i></button>`).join("")}
        </div></div>`;
      };
      const typeN = countBy(bikes.filter((b) => passes(b, "t")), "type");
      const brandN = countBy(bikes.filter((b) => passes(b, "b")), "bkey");
      const famN = countBy(bikes.filter((b) => passes(b, "m")), "fam");
      const budN = new Map(BUDGETS.map(([v]) => [v, bikes.filter((b) => passes(b, "p") && inBudget(b, v)).length]));
      const budgets = BUDGETS.map(([v, t]) => ({ v, t, n: budN.get(v) }));
      if (state.budget && !BUDGETS.some(([v]) => v === state.budget)) budgets.push({ v: state.budget, t: "ميزانيتك", n: 1 });
      box.innerHTML =
        row("النوع", Object.keys(TYPES).filter((k) => k !== "all").map((k) => ({ v: k, t: TYPES[k], n: typeN.get(k) || 0 })), state.type === "all" ? "" : state.type, "type") +
        row("الشركة", [...brandN.entries()].sort((a, b) => b[1] - a[1]).map(([k, n]) => ({ v: k, t: BRAND_LABEL(k), n })), state.brand, "brand") +
        row("الموديل", [...famN.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([k, n]) => ({ v: k, t: k, n })), state.model, "model", true) +
        row("الميزانية", budgets, state.budget, "budget") +
        (bikes.some((b) => b.was) ? `<div class="rf-row"><span class="rf-label">عروض</span><div class="chips"><button type="button" class="chip chip-sale${state.sale ? " active" : ""}" data-sale>🔥 العروض بس</button></div></div>` : "");
      const keys = ["type", "brand", "model", "budget"];
      box.querySelectorAll(".rf-row").forEach((r, i) => {
        r.querySelectorAll(".chip[data-v]").forEach((c) => c.onclick = () => {
          const label = r.querySelector(".rf-label").textContent;
          const key = { "النوع": "type", "الشركة": "brand", "الموديل": "model", "الميزانية": "budget" }[label];
          const v = c.dataset.v;
          pick({ [key]: key === "type" ? (v || "all") : v, all: true });
        });
      });
      const sc = box.querySelector("[data-sale]");
      if (sc) sc.onclick = () => pick({ sale: !state.sale, all: true });
    }

    // الصفحة أول ما تدخل: اختار النوع / الشركة / الموديل / الميزانية
    let browseDone = false;
    function renderBrowse() {
      if (browseDone) return;
      browseDone = true;
      const avail = bikes.filter((b) => b.status === "available");
      // 1) النوع
      const tbox = $("#bwTypes");
      Object.keys(TYPES).filter((k) => k !== "all").forEach((k) => {
        const list = avail.filter((b) => b.type === k);
        if (!list.length) return;
        const a = document.createElement("button");
        a.type = "button"; a.className = "bw-type";
        a.innerHTML = `<span class="bt-txt"><b>${TYPES[k]}</b><small>${list.length} بايك · من ${fmt(minPrice(list))} ألف</small></span>`;
        a.prepend(coverImg(list, TYPES[k]));
        a.onclick = () => pick({ type: k });
        tbox.appendChild(a);
      });
      // 2) الشركة
      const bbox = $("#bwBrands");
      [...countBy(avail, "bkey").entries()].sort((a, b) => b[1] - a[1]).forEach(([k, n]) => {
        const a = document.createElement("button");
        a.type = "button"; a.className = "bw-brand";
        const sub = k === "china" ? [...new Set(avail.filter((b) => b.bkey === k).map((b) => b.brand))].join(" · ") : BRAND_AR[k] || "";
        a.innerHTML = `<span class="bb-name" dir="ltr">${k === "china" ? "صيني" : esc(k)}</span><small>${esc(sub)}</small><i>${n}</i>`;
        a.onclick = () => pick({ brand: k });
        bbox.appendChild(a);
      });
      // 3) الموديل
      const mbox = $("#bwModels");
      const fams = [...countBy(avail, "fam").entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
      const TOP = 6;
      fams.forEach(([fam, n], i) => {
        const list = avail.filter((b) => b.fam === fam);
        const a = document.createElement("button");
        a.type = "button"; a.className = "bw-model" + (i >= TOP ? " bw-extra" : "");
        a.innerHTML = `<span class="bm-txt"><b dir="ltr">${esc(fam)}</b><small>${esc(list[0].brand)} · من ${fmt(minPrice(list))} ألف</small></span><i>${n}</i>`;
        const th = document.createElement("span"); th.className = "bm-th"; th.appendChild(coverImg(list, fam));
        a.prepend(th);
        a.onclick = () => pick({ model: fam });
        mbox.appendChild(a);
      });
      const more = $("#bwMoreModels");
      if (fams.length > TOP) {
        more.hidden = false;
        more.textContent = `كل الموديلات (${fams.length}) ↓`;
        more.onclick = () => { mbox.classList.add("open"); more.hidden = true; };
      }
      // 4) الميزانية
      const pbox = $("#bwBudget");
      BUDGETS.forEach(([v, t]) => {
        const n = avail.filter((b) => inBudget(b, v)).length;
        if (!n) return;
        const a = document.createElement("button");
        a.type = "button"; a.className = "bw-bud";
        a.innerHTML = `<b>${t}</b><small>${n} بايك</small>`;
        a.onclick = () => pick({ budget: v });
        pbox.appendChild(a);
      });
      // وصل حديثًا
      const nbox = $("#bwNew");
      [...avail].sort((a, b) => b.code - a.code).slice(0, 8).forEach((b) => nbox.appendChild(card(b)));
      const all = $("#bwAll");
      all.textContent = `اعرض كل البايكات (${avail.length}) ←`;
      all.onclick = $("#bwAllTop").onclick = () => pick({ all: true });
    }

    // ---------- modal ----------
    // «إعلان 200»: رقم صاحب البايك بيظهر لما المشتري يدوس (وبنعدّ كام واحد كلّمه)
    const AD_PHONES = {};
    const adNums = (b, ph, compact) => {
      const wa = `https://wa.me/${ph.wa}?text=${encodeURIComponent(`السلام عليكم، شفت بايكك على موقع YJ — كود #${b.code} (${title(b)} ${b.year || ""}). لسه متاح؟`)}`;
      return compact
        ? `<div class="ad-nums compact"><a class="btn btn-wa" target="_blank" rel="noopener" href="${esc(wa)}">واتساب</a><a class="btn btn-call" href="tel:${esc(ph.phone)}">اتصال</a></div>`
        : `<div class="ad-nums"><a class="ad-num" href="tel:${esc(ph.phone)}" dir="ltr">${esc(ph.phone.replace(/^(\d{4})(\d{3})(\d{4})$/, "$1 $2 $3"))}</a>
            <div class="ad-btns"><a class="btn btn-wa" target="_blank" rel="noopener" href="${esc(wa)}">واتساب</a><a class="btn btn-call" href="tel:${esc(ph.phone)}">اتصال</a></div></div>`;
    };
    function adReveal(b, compact) {
      const ph = AD_PHONES[b.code];
      if (ph) return adNums(b, ph, compact);
      return `<button type="button" class="btn ${compact ? "btn-wa" : "btn-primary"} ad-reveal" data-code="${b.code}">${compact ? "اظهر الرقم" : "اظهر رقم صاحب البايك"}</button>`;
    }
    async function revealAd(b) {
      if (AD_PHONES[b.code]) return AD_PHONES[b.code];
      document.querySelectorAll(`.ad-reveal[data-code="${b.code}"]`).forEach((x) => { x.disabled = true; x.textContent = "ثانية…"; });
      let j = {};
      try { const r = await fetch("/api/ad?op=reveal", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: b.code }) }); j = await r.json().catch(() => ({})); }
      catch (e) { j = { error: "النت فصل — جرّب تاني." }; }
      if (j.ok && j.phone) { AD_PHONES[b.code] = { phone: j.phone, wa: j.wa }; return AD_PHONES[b.code]; }
      document.querySelectorAll(`.ad-reveal[data-code="${b.code}"]`).forEach((x) => { x.disabled = false; x.textContent = x.closest("#modalCta") ? "اظهر الرقم" : "اظهر رقم صاحب البايك"; });
      if (typeof window.toast === "function") window.toast(j.error || "حصلت مشكلة — جرّب تاني.");
      return null;
    }
    function wireReveal(b) {
      document.querySelectorAll(`.ad-reveal[data-code="${b.code}"]`).forEach((btn) => {
        btn.onclick = async () => {
          const ph = await revealAd(b);
          if (!ph) return;
          document.querySelectorAll(`.ad-reveal[data-code="${b.code}"]`).forEach((x) => { x.outerHTML = adNums(b, ph, !!x.closest("#modalCta")); });
        };
      });
    }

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
        const n = LIVEP[b.code] ? LIVEP[b.code].length : PHOTO_INDEX && PHOTO_INDEX[b.code];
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
          <div><small>السعة</small><b>${b.cc ? esc(b.cc) + "cc" : "—"}</b></div>
          <div><small>العداد</small><b>${esc(b.km)}</b></div>
          <div><small>النوع</small><b>${esc(TYPES[b.type] || "")}</b></div>
          <div style="grid-column:1/-1"><small>مكان المعاينة</small><b>${esc(b.location)}</b></div>
          <div style="grid-column:1/-1"><small>الرخصة</small><b>${esc(b.license)}</b></div>
        </div>
        <ul class="feat">${(b.features || []).map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
        ${b.ad ? `<div class="ad-box">
          <div class="ad-h"><b>كلّم صاحب البايك مباشرة</b><small>اتفق معاه على السعر والمعاينة.</small></div>
          ${adReveal(b)}
          ${b.tiktok ? `<a class="btn btn-ghost ad-tt" href="${esc(b.tiktok)}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.6 6.7a4.8 4.8 0 0 1-3.8-4.2V2h-3.4v13.7a2.9 2.9 0 1 1-2-2.8V9.4a6.3 6.3 0 1 0 5.4 6.3V8.7a8.2 8.2 0 0 0 4.8 1.5V6.8z"/></svg>شوف فيديو البايك على تيك توك</a>` : ""}
        </div>
        <div class="modal-actions"><button class="btn btn-ghost" id="share" title="مشاركة">مشاركة</button></div>`
        : `<div class="modal-actions">
          <a class="btn btn-wa" target="_blank" rel="noopener" href="${waLink(msg)}">اسأل عن البايك ده على واتساب</a>
          <button class="btn btn-ghost" id="share" title="مشاركة">مشاركة</button>
        </div>
        <p class="note">اطلب صور وفيديو إضافي على واتساب — ابعت الكود #${b.code}</p>`}`;
      // شريط ثابت تحت الشاشة على الموبايل: السعر + زرار واتساب (نفس الرسالة)
      let cta = document.getElementById("modalCta");
      if (!cta) { cta = document.createElement("div"); cta.id = "modalCta"; cta.className = "modal-cta"; document.body.appendChild(cta); }
      cta.innerHTML = `<div class="mc-price">${b.was ? `<s>${fmt(b.was)}</s>` : ""}<b>${fmt(b.price)}</b><small>ألف ج.م</small></div>
        ${b.ad ? adReveal(b, true) : `<a class="btn btn-wa" target="_blank" rel="noopener" href="${waLink(msg)}">اسأل عن البايك ده على واتساب</a>`}`;
      if (b.ad) wireReveal(b);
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
      // لو البايك اتفتح من نتيجة «اخترلي بايك» → نرجع للنتيجة
      if (window.__afterBike) { const back = window.__afterBike; window.__afterBike = null; setTimeout(back, 0); }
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
    window.toast = toast; // لصفحة «حسابي» (account.js)

    // ---------- init ----------
    function init() {
      // صفحة من غير مودال البايك (البوابة الرئيسية): لينك #bike-N يروح لصفحة البايكات
      const hasModal = !!$("#modal");
      if (!hasModal) {
        const toBike = () => { const mb = location.hash.match(/^#bike-(\d+)/); if (mb) { location.replace("/bikes" + location.hash); return true; } };
        if (toBike()) return;
        window.addEventListener("hashchange", toBike);
      }
      // روابط قديمة من الصفحة الواحدة (#bikes / #parts / #sell / #match) → الصفحة الجديدة
      const OLD = { "#bikes": "/bikes", "#match": "/bikes#match", "#parts": "/parts", "#sell": "/sell" };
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
          a.className = "type-tile"; a.href = `/bikes?type=${k}`;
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
        bar.innerHTML = `<a class="container sale-inner" href="/bikes?sale=1">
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
          <a class="safety safety-sm" href="/parts?d=safety">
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
        // تحت النتايج (قبل «مش لاقي البايك؟») — الاختيار الأول للنوع والشركة
        const anchor = document.querySelector("#match") || document.querySelector(".page-head");
        if (anchor) anchor[anchor.id === "match" ? "before" : "after"](ex);
      }
      if (onBikes) {
      readParams();
      window.toggleSale = (on) => pick({ sale: on, all: true });
      $("#sort").onchange = (e) => { state.sort = e.target.value; render(); };
      $("#rbBack").onclick = () => { $("#q").value = ""; pick({ q: "", type: "all", brand: "", model: "", budget: "", sale: false, all: false }); };
      let t;
      $("#q").addEventListener("input", (e) => { clearTimeout(t); t = setTimeout(() => { Object.assign(state, { q: e.target.value.trim().slice(0, 60) }); syncURL(false); render(); }, 200); });
      $("#heroSearch").addEventListener("submit", (e) => { e.preventDefault(); $("#q").blur(); pick({ q: $("#q").value.trim().slice(0, 60) }); });
      } else {
        // الرئيسية: البحث بيودّي على صفحة البايكات
        const go = (q) => { location.href = "/bikes" + (q ? "?q=" + encodeURIComponent(q) : ""); };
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
        if ($("#grid") && location.search !== lastSearch) { readParams(); render(); }
      });
      $("#modalBack").onclick = closeBike;

      render();
      const m = location.hash.match(/^#bike-(\d+)/);
      if (m) openBike(m[1], false);
    }
    init();
