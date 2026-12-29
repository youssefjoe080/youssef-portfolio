    // ====== الإعدادات ======
    const WHATSAPP = "201041322971";      // رقم الواتساب
    const MAX_PHOTOS = 8;                 // أقصى عدد صور لكل بايك
    const EXTS = ["jpg", "jpeg", "png", "webp"];

    const TYPES = { all: "الكل", sport: "سبورت", naked: "نيكد", scooter: "سكوتر", cruiser: "كروزر", touring: "تورينج" };
    const BRAND_AR = { "Honda": "هوندا", "Kawasaki": "كاواساكي", "Suzuki": "سوزوكي", "BMW": "بي إم دبليو", "Yamaha": "ياماها", "KTM": "كي تي إم", "Ducati": "دوكاتي", "Triumph": "ترايمف", "Harley-Davidson": "هارلي", "Aprilia": "أبريليا", "Vespa": "فيسبا", "Piaggio": "بياجيو", "Hojan": "هوجن", "Haojue": "هاوجي", "Dayun": "دايون", "Halawa": "حلاوة", "Benelli": "بينيلي", "Zontes": "زونتس", "Keeway": "كيواي", "Vigorey": "فيجوري", "Jieda": "جيدا", "CFMoto": "سي إف موتو", "QJ Motor": "كيو جي", "Voge": "فوج", "Lifan": "ليفان", "Loncin": "لونسين", "Zongshen": "زونجشن", "Qingqi": "تشينجي", "Jincheng": "جينشنج", "Jialing": "جيالينج", "Bajaj": "بجاج", "TVS": "تي في إس", "Hero": "هيرو", "SYM": "إس واي إم", "Kymco": "كيمكو" };
    // الماركات الصيني بتتجمع تحت فلتر واحد «صيني»
    const CN_BRANDS = ["Hojan", "Haojue", "Dayun", "Halawa", "Benelli", "Zontes", "Keeway", "Vigorey", "Jieda", "CFMoto", "QJ Motor", "Voge", "Lifan", "Loncin", "Zongshen", "Qingqi", "Jincheng", "Jialing", "Haojiang", "QJ", "QJMotor"];
    const same = (a) => (x) => x.toLowerCase() === String(a).trim().toLowerCase();
    // Honda / HONDA / honda = ماركة واحدة
    const brandKey = (brand) => (CN_BRANDS.some(same(brand)) ? "china" : Object.keys(BRAND_AR).find(same(brand)) || brand);
    const BRAND_LABEL = (k) => (k === "china" ? "صيني" : BRAND_AR[k] || k);
    // عيلة الموديل: كل الهورنت 600 (ABS / Injection) تحت اسم واحد، وهكذا
    const FAMILIES = [
      [/hornet\s*600/i, "Hornet 600"], [/hornet\s*9\d\d/i, "Hornet 919"],
      [/cbr\s*600\s*rr/i, "CBR600RR"], [/f4i/i, "CBR600 F4i"],
      [/cbr\s*(900|1000)\s*rr|fireblade/i, "Fireblade"],
      [/^z\s*1000(?!\s*sx)/i, "Z1000"], [/hayabusa/i, "Hayabusa"],
    ];
    const familyOf = (model) => { const m = String(model); for (const [re, n] of FAMILIES) if (re.test(m)) return n; return m.replace(/\s*\([^)]*\)\s*/g, " ").trim(); };
    const BUDGETS = [["0-150", "لحد 150 ألف"], ["150-250", "150 — 250 ألف"], ["250-400", "250 — 400 ألف"], ["400-600", "400 — 600 ألف"], ["600-99999", "فوق 600 ألف"]];
    const ALIASES = [
      ["هورنت", "hornet"], ["هوندا", "honda"], ["كاواساكي", "kawasaki"], ["كوزاكي", "kawasaki"],
      ["سوزوكي", "suzuki"], ["هايابوزا", "hayabusa"], ["هيبوزا", "hayabusa"], ["نينجا", "ninja"],
      ["سبورت", "sport"], ["نيكد", "naked"], ["اسكوتر", "scooter"], ["سكوتر", "scooter"], ["برجمان", "burgman"], ["ستيد", "steed"],
      ["اف فور", "f4i"], ["كود", ""]
    ];

    const SELL_WHATSAPP = "201065173490"; // رقم يوسف الشخصي — لكل اللي بيستفسر من صفحة «بيع بايكك» بس. باقي الموقع على WHATSAPP

    // sendWA (فتح واتساب جوه متصفحات فيسبوك/إنستجرام/تيك توك) في send-wa.js — بيتحمّل قبل الملف ده

    const $ = (s) => document.querySelector(s);
    // دالة الـ escape الوحيدة لأي نص بيتحط في HTML (سواء من المستخدم أو من bikes.js)
    const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const waLink = (msg, num = WHATSAPP) => { let t = String(msg); try { t = decodeURIComponent(t); } catch (e) { /* نص فيه % عادي */ } return `https://wa.me/${num}?text=${encodeURIComponent(t)}`; };
    // اسم الموديل للعرض بس (البيانات زي ما هي): لو البياع كتب الماركة أو السنة تاني جوه الموديل، التكرار بيتشال.
    // «Honda» + «Honda 600rr 2006» + 2006 → «600RR». مفيش كلمة بتتزود. (نفس cleanModel في api/_lib/listing.js)
    const cleanModel = (b) => {
      const raw = String(b.model || "").replace(/\s+/g, " ").trim(), brand = String(b.brand || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      let m = brand ? raw.replace(new RegExp(`^${brand}(?=[\\s-]|$)[\\s-]*`, "i"), "") : raw;
      if (b.year) m = m.replace(new RegExp(`(^|\\s)${b.year}(?=\\s|$)`, "g"), " ").replace(/\s+/g, " ").trim();
      return m === raw ? raw : m.replace(/(\d)rr\b/gi, "$1RR");
    };
    const title = (b) => `${b.brand} ${cleanModel(b)}`.trim();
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
      ["بوليفارد", "boulevard"], ["بولفارد", "boulevard"], ["بوليفار", "boulevard"], ["بلوفارد", "boulevard"],
      ["كي واي", "كيواي"], ["كى واى", "كيواي"], ["ان ماكس", "nmax"], ["انماكس", "nmax"], ["تي ماكس", "tmax"], ["تيماكس", "tmax"], ["اكس ماكس", "xmax"], ["بيبي كينج", "gsr"],
      ["ديوك", "duke"], ["كي تي ام", "ktm"], ["بي ام دبليو", "bmw"], ["بي ام", "bmw"], ["بمو", "bmw"],
      ["كواساكي", "kawasaki"], ["كاوازاكي", "kawasaki"], ["كاوا", "kawasaki"], ["سوزكي", "suzuki"], ["سوزوكي", "suzuki"],
      ["ياماها", "yamaha"], ["يماها", "yamaha"], ["بيرجمان", "burgman"], ["هايبوسا", "hayabusa"], ["هايابوسا", "hayabusa"],
      ["اسكوتر", "scooter"], ["سكوتر", "scooter"], ["كروزر", "cruiser"], ["كروز", "cruiser"], ["تورينج", "touring"], ["تورنج", "touring"],
      ["سبور", "sport"], ["ريس", "sport"], ["رياضي", "sport"], ["نيكيد", "naked"], ["عريان", "naked"], ["اوف رود", "offroad"], ["اوفرود", "offroad"],
    ].map(([a, e]) => [a.split(" "), e]).sort((x, y) => y[0].length - x[0].length);
    // أسماء الحروف بالعربي: «تي اكس» = tx، «ار كي في» = rkv، «اف 250» = f250. حرف لوحده من غير رقم بعده = كلمة عادية («في»، «او»)
    const LETTERS = { "ايه": "a", "بي": "b", "سي": "c", "دي": "d", "اف": "f", "جي": "g", "اتش": "h", "اي": "i", "جيه": "j", "كي": "k", "كيه": "k", "ال": "l", "ام": "m", "ان": "n", "او": "o", "كيو": "q", "ار": "r", "اس": "s", "تي": "t", "يو": "u", "في": "v", "دبليو": "w", "اكس": "x", "واي": "y", "زد": "z", "زي": "z" };
    const JOIN = new Set(["في", "اي", "او", "ان", "دي", "ايه", "ال"]); // حروف بس برضو كلام عادي: «في اي مكان»
    const phrases = (s) => {
      const w = s.split(" "), out = [];
      for (let i = 0; i < w.length;) {
        const hit = PHRASES.find(([a]) => a.every((x, k) => w[i + k] === x));
        if (hit) { out.push(hit[1]); i += hit[0].length; continue; }
        let n = 0; while (LETTERS[w[i + n]]) n++;
        const num = /^\d{1,4}$/.test(w[i + n] || "") && !/^(الف|k|جنيه|سنه)$/.test(w[i + n + 1] || "");
        if (n > 1 && !num && w.slice(i, i + n).every((x) => JOIN.has(x))) { out.push(...w.slice(i, i + n)); i += n; }
        else if (n > 1) { out.push(w.slice(i, i + n).map((x) => LETTERS[x]).join("")); i += n; }
        else if (n === 1 && num) { out.push(LETTERS[w[i]] + w[i + 1]); i += 2; }
        else out.push(w[i++]);
      }
      return out.join(" ");
    };
    // توحيد شكل الحروف بس (أ/ا، ة/ه، ٦/6)، من غير ترجمة
    const plain = (s) => String(s).toLowerCase()
        .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
        .replace(/[\u064B-\u0652\u0640]/g, "")
        .replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي");
    const norm = (s) => {
      s = plain(s);
      ALIASES.forEach(([a, e]) => { s = s.split(a).join(" " + e + " "); });
      s = s.replace(/([\u0600-\u06FF])(?=\d)/g, "$1 ").replace(/(\d)(?=[\u0600-\u06FF])/g, "$1 "); // «هوجن250» = «هوجن 250»
      s = s.replace(/[-_]/g, "").replace(/[.,،؛;:!?؟'"()\[\]/\\|+*]/g, " ").replace(/\s+/g, " ").trim();
      return phrases(s);
    };
    // كلمات مالهاش لازمة في البحث («عايز بايك هوندا» = «هوندا»)
    const STOP = new Set(["بايك", "بايكات", "موتوسيكل", "موتسيكل", "موتوسيكلات", "مكنه", "عايز", "عاوز", "محتاج", "دورلي", "دور", "ب", "في", "من", "علي", "و", "موديل", "سنه", "حاجه", "جنيه", "ج", "م", "cc", "سي", "الف", "ك", "ابو", "بتاع", "لو", "سمحت", "اي", "او", "ال", "شراء", "للبيع", "بيع", "مستعمل", "مكان", "رخيص", "حلو", "كويس", "نضيف"]);
    // «هوندا 150 الف» / «لحد 200» = ميزانية لحد الرقم ده (بالألف)، و«600cc» = 600
    function parseQuery(q) {
      let s = norm(q), max = 0;
      s = s.replace(/(^|\s)ب(?=\d)/g, "$1");
      s = s.replace(/(\d+)\s*(cc|سي سي|سيسي)(?=\s|$)/g, "$1");
      s = s.replace(/(لحد|تحت|اقل من|اقل|حدود|في حدود|بحد اقصي)\s*(\d{2,4})(\s*(الف|k))?(?=\s|$)/g, (_, a, n) => { max = +n; return " "; });
      s = s.replace(/(\d{2,4})\s*(الف|k)(?=\s|$)/g, (_, n) => { max = +n; return " "; });
      return { tokens: s.split(" ").filter((t) => t && !STOP.has(t) && !(t.length === 1 && /[\u0600-\u06FF]/.test(t))), max };
    }
    // ---------- بحث بيفهم الغلط: بنقارن نطق الكلمة مش حروفها ----------
    // «هوجن» و«هوجان» و«hogan» = نفس النطق. الحروف المتحركة (ا و ي) غلطتها رخيصة، والحروف القريبة من بعض (س/ز، ت/د، ج/ك) نص غلطة.
    const PH = { "ا": "a", "ع": "a", "ه": "h", "ح": "h", "خ": "h", "ب": "b", "پ": "b", "ت": "t", "ط": "t", "ث": "s", "ج": "j", "چ": "j", "غ": "j", "د": "d", "ض": "d", "ذ": "z", "ر": "r", "ز": "z", "ظ": "z", "س": "s", "ص": "s", "ش": "s", "ف": "f", "ڤ": "f", "ق": "k", "ك": "k", "ل": "l", "م": "m", "ن": "n", "و": "o", "ي": "i",
      a: "a", e: "i", i: "i", y: "i", o: "o", u: "o", w: "o", b: "b", p: "b", c: "k", k: "k", q: "k", d: "d", f: "f", v: "f", g: "j", j: "j", h: "h", l: "l", m: "m", n: "n", r: "r", s: "s", t: "t", x: "ks", z: "z" };
    const phon = (w) => [...String(w).replace(/^ال(?=.{3})/, "").replace(/تش/g, "ش").replace(/(.)ه$/, "$1ا").replace(/ph/g, "f").replace(/[sc]h/g, "s").replace(/th/g, "t").replace(/ck/g, "k").replace(/c(?=[eiy])/g, "s").replace(/([a-z])\1+/g, "$1")].map((c) => PH[c] || "").join("").replace(/([aio])\1+/g, "$1");
    const isVow = (c) => c === "a" || c === "i" || c === "o";
    const PAIRS = new Set(["sz", "dz", "dt", "jk", "bf", "mn", "hk", "js"]);
    const cDel = (c) => (isVow(c) ? .2 : c === "h" ? .5 : 1);
    const cSub = (a, b) => (a === b ? 0 : isVow(a) && isVow(b) ? .15 : isVow(a) || isVow(b) ? 1.2 : PAIRS.has(a < b ? a + b : b + a) ? .5 : 1);
    const phLen = (p) => [...p].reduce((n, c) => n + cDel(c), 0);
    // المسافة بين كلمتين. t ممكن تكون أول الكلمة بس (لسه بيكتب)، إلا لو whole
    function phDist(t, w, whole) {
      let p2 = null, p = [0]; for (let j = 1; j <= w.length; j++) p[j] = p[j - 1] + cDel(w[j - 1]);
      for (let i = 1; i <= t.length; i++) {
        const c = [p[0] + cDel(t[i - 1])];
        for (let j = 1; j <= w.length; j++) {
          c[j] = Math.min(p[j] + cDel(t[i - 1]), c[j - 1] + cDel(w[j - 1]), p[j - 1] + cSub(t[i - 1], w[j - 1]));
          if (p2 && j > 1 && t[i - 1] === w[j - 2] && t[i - 2] === w[j - 1]) c[j] = Math.min(c[j], p2[j - 2] + .6);
        }
        p2 = p; p = c;
      }
      let best = p[w.length];
      if (!whole && t.length > 1) for (let j = t.length - 1; j < w.length; j++) if (j > 0) best = Math.min(best, p[j] + .12 + .03 * (w.length - j));
      return best;
    }
    const NUM_RE = new Map();
    // الكلمة موجودة بالحرف؟
    function litHit(b, t) {
      if (/^\d+$/.test(t)) { // رقم: لازم يبقى رقم لوحده (600 تلاقي CBR600RR، بس 150 ما تلاقيش 2015)
        if (!NUM_RE.has(t)) NUM_RE.set(t, new RegExp("(^|\\D)" + t + "(\\D|$)"));
        return NUM_RE.get(t).test(b._hay);
      }
      if (/^[a-z]{1,2}\d+$/.test(t)) return b._words.some((w) => w.startsWith(t) && !/\d/.test(w[t.length] || "")); // r1 مش R1200، وv250 مش RKV250
      if (/^[\u0600-\u06FF]{3}$/.test(t)) return b._words.some((w) => w.startsWith(t) || w.startsWith("ال" + t)); // «ركب» مش «بيتركب»
      return b._hay.includes(t) && (t.length > 2 || b._words.some((w) => w.startsWith(t)));
    }
    // finder(items) لأي قايمة فيها _hay: hit = مطابق أو نفس النطق، وhit(…, true) = وكمان أقرب حاجة شبهه
    function finder(items) {
      items.forEach((x) => { if (!x._words) x._words = [...new Set(x._hay.split(" "))]; });
      const vocab = [...new Set(items.flatMap((x) => x._words))].filter((w) => w.length > 2 && !/\d/.test(w)).map((w) => [w, phon(w)]);
      const memo = new Map();
      const look = (t) => {
        if (memo.has(t)) return memo.get(t);
        const pt = phon(t), len = phLen(pt), cons = [...pt].filter((c) => !isVow(c)).length;
        // موجودة بالحرف؟ نزوّد عليها نفس الكلمة بكتابة تانية: «الإسكندرية» = «اسكندريه»، «حلوان» = «Helwan»
        let r = { lit: true, words: new Set(/\d/.test(t) || cons < 3 ? [] : vocab.filter(([, p]) => phDist(pt, p, true) / len <= .1).map((x) => x[0])) };
        if (!items.some((x) => litHit(x, t))) {
          if (/^[a-z]{1,2}\d+$/.test(t)) r = { lit: false, strong: false, words: new Set(items.flatMap((x) => x._words).filter((w) => w.startsWith(t))) };
          else if (!/\d/.test(t) && pt.length > 2 && cons) { // حرفين بس («mt») = مفيش تخمين
            // كلمة قصيرة (حرفين ساكنين) لازم تبقى قريبة أوي، والطويلة نسمحلها بغلطة
            const [strong, near, gap] = cons < 3 ? [.14, .14, .03] : cons < 4 ? [.24, .3, .06] : [.27, .38, .07];
            const all = vocab.map(([w, p]) => [w, phDist(pt, p) / Math.max(1.4, len)]), best = Math.min(...all.map((x) => x[1]));
            r = { lit: false, strong: best <= strong, words: new Set(best <= near ? all.filter((x) => x[1] <= best + gap).map((x) => x[0]) : []) };
          }
        }
        memo.set(t, r); return r;
      };
      const hit = (x, t, near) => { const r = look(t); return r.lit ? litHit(x, t) || x._words.some((w) => r.words.has(w)) : (r.strong || !!near) && x._words.some((w) => r.words.has(w)); };
      return { hit, look };
    }
    // اسم مكان مكتوب بطريقتين: «مدينه نصر» = «مدينة نصر»، «هرم» = «الهرم»
    const noAl = (x) => norm(x).split(" ").map((w) => (w.length > 4 ? w.replace(/^ال/, "") : w)).join(" ");
    const samePlace = (q, text) => { const it = [{ _hay: noAl(text) }], F = finder(it), tk = noAl(q).split(" ").filter(Boolean); return tk.length > 0 && tk.every((t) => F.hit(it[0], t)); };
    let bikeFind = null;
    const tokHit = (b, t, near) => (bikeFind || (bikeFind = finder(bikes))).hit(b, t, near);

    // عروض لفترة محدودة: sale = { off: 5, until: "ISO" } — بتتلغي لوحدها لما الوقت يخلص
    const NOW = Date.now();
    BIKES.forEach((b) => { if (b.sale && NOW < Date.parse(b.sale.until)) { b.was = b.price; b.price = b.price - b.sale.off; b.saleUntil = Date.parse(b.sale.until); } });
    const SALE_END = Math.max(0, ...BIKES.filter((b) => b.was).map((b) => b.saleUntil));
    const bikes = BIKES.map((b) => ({
      ...b,
      old: b.was || (b.drop && b.drop.was > b.price && NOW - Date.parse(b.drop.at) < 30 * 864e5 ? b.drop.was : 0),
      fam: familyOf(cleanModel(b)),
      bkey: brandKey(b.brand),
      _hay: norm([b.code, "code" + b.code, b.brand, b.model, b.model.replace(/\s/g, ""), familyOf(cleanModel(b)).replace(/[\s-]/g, ""), b.model.replace(/([a-z])(\d)/gi, "$1 $2").replace(/(\d)([a-z])/gi, "$1 $2"), b.year, b.cc, b.type, TYPES[b.type], BRAND_AR[b.brand], b.location].join(" ")) + " " + plain(BRAND_AR[b.brand] || ""), // + الماركة بالعربي زي ما بتتكتب («هو» = هوندا وهوجن)
    }));
    bikes.forEach((b) => { b._words = [...new Set(b._hay.split(" "))]; });
    // نفس الموديل مكتوب بكذا شكل (VR 300 / Vr 300) = اسم واحد في الفلتر: الأكتر استخدامًا، وبعده اللي حروفه كابيتال
    const famKey = (f) => String(f).toLowerCase().replace(/[\s-]+/g, "");
    (() => {
      const by = new Map(), caps = (x) => x.replace(/[^A-Z]/g, "").length;
      bikes.forEach((b) => { const k = famKey(b.fam); if (!by.has(k)) by.set(k, new Map()); by.get(k).set(b.fam, (by.get(k).get(b.fam) || 0) + 1); });
      bikes.forEach((b) => { b.fam = [...by.get(famKey(b.fam)).entries()].sort((x, y) => y[1] - x[1] || caps(y[0]) - caps(x[0]))[0][0]; });
    })();
    // YJ Value Picks (valuePicks.js) — اختياري: لو الملف مش محمّل الموقع شغال عادي
    const VP = {};
    if (typeof VALUE_PICKS !== "undefined") VALUE_PICKS.forEach((v) => { if (v && v.code && v.min >= 0 && v.max >= v.min) VP[v.code] = v; });
    const VP_NOTE = typeof VALUE_NOTE !== "undefined" ? VALUE_NOTE : "";
    const vpRange = (v) => `أقل من متوسط السوق بحوالي <span class="vp-pct" dir="ltr">${v.min}%</span> إلى <span class="vp-pct" dir="ltr">${v.max}%</span>`;
    const vpList = () => bikes.filter((b) => VP[b.code] && b.status === "available").sort((a, b) => VP[b.code].max - VP[a.code].max || VP[b.code].min - VP[a.code].min);
    const state = { q: "", type: "all", brand: "", model: "", budget: "", sort: "new", sale: false, vp: false };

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
    function photoSrcCard(code) { return LIVEP[code] && LIVEP[code].length ? LIVEP[code][0] : `/images/bikes/cards/${code}.webp`; }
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
    // صور /api/photo: 4 بس في نفس اللحظة والباقي بيستنى دوره، والصورة اللي تحت الشاشة ماتتطلبش غير لما تقرّب
    const isApi = (u) => String(u).startsWith("/api/photo?");
    const PQ = { max: 4, busy: 0, wait: [], url: new WeakMap() };
    // الأقرب للشاشة الأول (الزبون نزل بسرعة؟ مايستناش الصور اللي عدّاها)
    const farOf = ({ img, now }) => { if (now) return -1; const q = img.getBoundingClientRect(); return q.bottom < 0 ? -q.bottom : Math.max(0, q.top - innerHeight); };
    function pumpPhotos() {
      while (PQ.busy < PQ.max && PQ.wait.length) {
        const far = PQ.wait.map(farOf), { img, now } = PQ.wait.splice(far.indexOf(Math.min(...far)), 1)[0], url = PQ.url.get(img);
        if (!url) continue;
        if (!now && !img.isConnected) { photoEye.observe(img); continue; } // اتشالت من الصفحة وهي مستنية
        PQ.url.delete(img); PQ.busy++;
        const done = () => { if (!t) return; clearTimeout(t); t = 0; img.removeEventListener("load", done); img.removeEventListener("error", done); PQ.busy--; pumpPhotos(); };
        let t = setTimeout(done, 12000); // صورة علّقت؟ ماتوقفش اللي بعدها
        img.addEventListener("load", done); img.addEventListener("error", done);
        img.loading = "eager"; img.src = url;
      }
    }
    const photoEye = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) { photoEye.unobserve(e.target); PQ.wait.push({ img: e.target }); } });
      pumpPhotos();
    }, { rootMargin: "900px 300px" });
    function setPhoto(img, url, now) {
      if (!isApi(url)) { img.src = url; return; }
      PQ.url.set(img, url);
      if (now) { PQ.wait.unshift({ img, now }); pumpPhotos(); } else photoEye.observe(img);
    }
    // يجرب لينكات بالترتيب لحد ما واحد يشتغل، وبعدها onFail
    // الصورة كاملة من غير قص: لو شكلها بعيد عن شكل الإطار، تبان كلها وحواليها خلفية ضبابية منها.
    // في الكروت (card) نعمل كده بس لو الجنب هيتقص، علشان الموتوسيكل بياخد عرض الصورة كله
    function fitPhoto(img, card) {
      const box = img.parentElement, r = img.naturalWidth / img.naturalHeight;
      if (!box || !r) return;
      const k = box.clientWidth / box.clientHeight || .8;
      const crop = card ? r > k * 1.12 : 1 - Math.min(r / k, k / r) > .08;
      box.classList.remove("fit", "fill");
      if (crop) box.style.setProperty("--ph", `url("${img.currentSrc || img.src}")`);
      box.classList.add(crop ? "fit" : "fill");
    }
    function imgChain(urls, alt, onFail, opts = {}) {
      const img = new Image();
      img.alt = alt;
      img.loading = opts.loading || "lazy";
      img.decoding = "async";
      if (opts.width) { img.width = opts.width; img.height = opts.height; }
      if (opts.card) img.addEventListener("load", () => fitPhoto(img, true));
      let k = 0, tries = 0;
      img.onerror = () => {
        // عطل مؤقت في السيرفر: نجرّب نفس الصورة مرتين كمان قبل ما نقول مفيش
        if (isApi(urls[k]) && tries < 2) { tries++; setTimeout(() => setPhoto(img, urls[k], true), 1200 * tries); return; }
        k++; if (k < urls.length) setPhoto(img, urls[k], true); else onFail(img);
      };
      setPhoto(img, urls[0], img.loading === "eager");
      return img;
    }
    function imgWithFallback(b, i, onFail) {
      // البايكات اللايف صورها من /api/photo (زي /bikes)، والثابتة من images/bikes
      const urls = LIVEP[b.code] ? photoChain(b.code, i) : EXTS.map((_, e) => photoSrc(b.code, i, e));
      if (!urls.length) { const img = new Image(); setTimeout(() => onFail(img), 0); return img; }
      return imgChain(urls, `${title(b)} ${b.year || ""}`, onFail, { card: true });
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
    const WA_SVG = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.52 3.48A11.9 11.9 0 0 0 12.04 0C5.5 0 .2 5.3.2 11.84c0 2.08.54 4.12 1.58 5.92L0 24l6.4-1.68a11.8 11.8 0 0 0 5.64 1.44h.01c6.53 0 11.84-5.3 11.84-11.84 0-3.16-1.23-6.13-3.37-8.44zM12.05 21.6h-.01a9.8 9.8 0 0 1-5-1.37l-.36-.21-3.8 1 1.02-3.7-.24-.38a9.78 9.78 0 0 1-1.5-5.2c0-5.42 4.41-9.83 9.84-9.83 2.63 0 5.1 1.03 6.96 2.88a9.77 9.77 0 0 1 2.88 6.96c0 5.43-4.42 9.85-9.8 9.85zm5.39-7.36c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.79-1.47-1.76-1.64-2.05-.17-.3-.02-.46.13-.6.13-.14.3-.35.44-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.6-.91-2.2-.24-.57-.49-.5-.67-.5h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.08.15.2 2.1 3.2 5.08 4.49.71.3 1.27.49 1.7.63.72.23 1.37.2 1.88.12.57-.09 1.75-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35z"/></svg>`;
    const TEL_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>`;
    const GO_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>`;
    // العداد: «61,500 (…)» → «61,500 كم»، ولو مكتوب كلام مش رقم مابيظهرش في الكارت
    const kmText = (b) => { const k = String(b.km || "").replace(/\s*\(.*/, "").trim(); return /\d{3}/.test(k) ? (/كم/.test(k) ? k : `${k} كم`) : ""; };
    // خانات المواصفات: اللي مالهاش قيمة (عداد مش مسجّل، سكوتر كهربا من غير cc) ماتظهرش (زي /b/كود)
    const specCells = (b) => [["الموديل", b.year], ["السعة", b.cc ? `${b.cc}cc` : ""], ["العداد", b.km], ["النوع", TYPES[b.type]]].filter(([, v]) => v && !["", "—", "-"].includes(String(v).trim()));
    const placeText = (b) => (b.location && b.location !== "—" ? String(b.location) : "");
    function card(b, eager) {
      const el = document.createElement("article");
      el.className = "card";
      const full = document.body.dataset.page === "value";
      const name = `${title(b)} ${b.year || ""}`.trim();
      const checked = b.inspected || (VP[b.code] && VP[b.code].report);
      el.innerHTML = `
        <div class="card-media">
          <span class="pill pill-code">#${esc(b.code)}</span>
          ${b.status !== "available" ? `<span class="pill pill-status ${b.status}">${b.status === "sold" ? "اتباع" : "محجوز"}</span>` : ""}
        </div>
        <div class="card-body">
          <h3 class="card-name"><a href="/b/${esc(b.code)}"><bdi dir="ltr">${esc(name)}</bdi></a></h3>
          <div class="price">${fmt(b.price)} <small>ألف جنيه</small>${b.old ? ` <s class="was" aria-label="كان ${fmt(b.old)} ألف">${fmt(b.old)}</s>` : ""}</div>
          <p class="card-meta">${[kmText(b), b.cc ? `${b.cc}cc` : "", placeText(b)].filter(Boolean).map((x) => `<span dir="auto"${/^\d+cc$/.test(x) ? ' class="cc"' : ""}>${esc(x)}</span>`).join("")}</p>
          <div class="specs">
            ${checked ? `<span class="spec-ok">مكشوف عليه</span>` : ""}
            ${b.ad ? `<span class="spec-ad">كلّم صاحبه</span>` : ""}
            ${VP[b.code] ? (full ? `<span class="spec-vp">${vpRange(VP[b.code])}</span>` : `<span class="spec-vp">اختيارات YJ</span>`) : ""}
            ${licenseChip(b.license)}
            ${b.needs ? `<span class="spec-money" title="${esc(b.needs)}">محتاج مصاريف</span>` : ""}
          </div>
          ${b.ad ? `<button type="button" class="btn card-act is-ad" aria-label="رقم صاحب البايك كود ${esc(b.code)}">${TEL_SVG}<span>رقم صاحبه</span></button>`
            : `<a class="btn btn-wa card-act" target="_blank" rel="noopener" aria-label="اسأل عن كود ${esc(b.code)} على واتساب" href="${waLink(`السلام عليكم، عايز أستفسر عن بايك كود ${b.code} — ${title(b)} ${b.year || ""}`)}">${WA_SVG}<span>واتساب</span></a>`}
        </div>`;
      const media = el.querySelector(".card-media");
      const cardUrls = LIVEP[b.code] ? [photoSrcCard(b.code)] : [photoSrcCard(b.code), ...["jpg", "jpeg", "png", "webp"].map((e) => `/images/bikes/${b.code}-1.${e}`)];
      media.prepend(imgChain(cardUrls, `${name} — كود ${b.code}`, (img) => img.replaceWith(Object.assign(document.createElement("div"), { innerHTML: placeholder(b) }).firstElementChild), { card: true, width: 480, height: 600, loading: eager ? "eager" : "lazy" }));
      // الضغط على الكارت بيفتح التفاصيل فوق الليستة. من غير مودال (الرئيسية) بيروح لصفحة البايك
      el.addEventListener("click", (e) => {
        if (e.target.closest("a.btn")) return;
        if (e.ctrlKey || e.metaKey || e.shiftKey) return; // فتح في تاب جديد
        if (!$("#modal")) { if (!e.target.closest("a")) location.href = `/b/${b.code}`; return; }
        e.preventDefault(); openBike(b.code);
      });
      return el;
    }

    // فلتر واحد لكل حاجة — skip بيستثني فلاتر معينة عشان نحسب العدد جنب كل اختيار
    function passes(b, skip = "") {
      if (state.sale && !b.was) return false;
      if (state.vp && !VP[b.code]) return false;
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
    let relaxed = false; // true = مفيش بايك بالكلام ده بالظبط، فبنعرض الأقرب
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
      if (!list.length && q.tokens.length) {
        // مفيش بايك بالكلام ده بالظبط: نعرض أقرب حاجة ليه (والميزانية لو اتكتبت)
        const sc = new Map();
        bikes.forEach((b) => { if (!passes(b, "q") || (q.max && b.price > q.max)) return; const n = q.tokens.filter((t) => !/^\d{1,2}$/.test(t) && tokHit(b, t, true)).length; if (n) sc.set(b, n); });
        if (sc.size) { relaxed = true; return [...sc.keys()].sort(sorter(state.sort)).sort((a, b) => sc.get(b) - sc.get(a)).sort((a, b) => rank[a.status] - rank[b.status]); }
      }
      return list.sort(sorter(state.sort)).sort((a, b) => rank[a.status] - rank[b.status]);
    }
    const anyFilter = () => !!(state.q || state.type !== "all" || state.brand || state.model || state.budget || state.sale || state.vp);
    const countBy = (list, key) => list.reduce((m, b) => m.set(b[key], (m.get(b[key]) || 0) + 1), new Map());
    const budgetLabel = (v) => { const f = BUDGETS.find(([x]) => x === v); if (f) return f[1]; const [lo, hi] = v.split("-").map(Number); return !lo ? `لحد ${fmt(hi)} ألف` : hi >= 9000 ? `فوق ${fmt(lo)} ألف` : `${fmt(lo)} — ${fmt(hi)} ألف`; };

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
      if (state.vp) p.set("pick", "1");
      if (state.sort !== "new") p.set("sort", state.sort);
      const qs = p.toString(), url = location.pathname + (qs ? "?" + qs : "");
      if (url === location.pathname + location.search) return;
      history[push ? "pushState" : "replaceState"](null, "", url);
      lastSearch = location.search;
    }
    function readParams() {
      const p = new URLSearchParams(location.search);
      const t = p.get("type"); state.type = t && TYPES[t] ? t : "all";
      const br = p.get("brand"); state.brand = br && bikes.some((b) => b.bkey === br) ? br : "";
      const m = p.get("model"); const mb = m && bikes.find((b) => famKey(b.fam) === famKey(m) || familyOf(b.model) === m); state.model = mb ? mb.fam : ""; // (واللينكات القديمة بالاسم الخام شغالة)
      const bu = p.get("budget"); state.budget = bu && /^\d+-\d+$/.test(bu) ? bu : "";
      state.q = (p.get("q") || "").slice(0, 60);
      state.sale = p.get("sale") === "1" && bikes.some((b) => b.was);
      state.vp = p.get("pick") === "1" && Object.keys(VP).length > 0;
      const so = p.get("sort"); state.sort = ["low", "high", "year"].includes(so) ? so : "new";
      const qi = $("#q"); if (qi) qi.value = state.q;
      lastSearch = location.search;
    }
    // اختيار من أي مكان: يحدّث الفلتر، يصلّح الاختيارات اللي بقت مستحيلة، ويطلع لأول النتايج
    function pick(changes, push = true) {
      Object.assign(state, changes);
      if (state.model && !bikes.some((b) => b.fam === state.model && passes(b, "m"))) state.model = "";
      if (state.brand && !bikes.some((b) => b.bkey === state.brand && passes(b, "bm"))) state.brand = "";
      syncURL(push);
      render();
      const top = $("#results"), bar = $("#bikes");
      if (top && bar) { const y = top.getBoundingClientRect().top + window.scrollY - bar.offsetHeight; if (window.scrollY > y) window.scrollTo({ top: Math.max(0, y), behavior: "instant" }); }
    }

    // الليستة: كل البايكات من أول شاشة، الأحدث الأول. بنعرض 24 وبعدها «اعرض كمان»
    const PAGE_SIZE = 24;
    let shown = PAGE_SIZE;
    const strip = (href, svg, t, d) => { const a = document.createElement("a"); a.className = "strip"; a.href = href; a.innerHTML = `<span class="st-ico">${svg}</span><span class="st-txt"><b>${t}</b><small>${d}</small></span><span class="st-go">${GO_SVG}</span>`; return a; };
    const QUIZ_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".6" fill="currentColor"/></svg>`.replace("8.500", "8.5");
    const SHIELD_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg>`;
    function render(more) {
      const grid = $("#grid");
      if (!grid) return;
      if (!more) shown = PAGE_SIZE;
      renderFilters();
      const list = filtered(), any = anyFilter();
      const parts = [state.vp && "اختيارات YJ", state.type !== "all" && TYPES[state.type], !state.model && state.brand && BRAND_LABEL(state.brand), state.model, state.budget && budgetLabel(state.budget), state.q && `"${state.q}"`, state.sale && "العروض"].filter(Boolean);
      $("#count").innerHTML = `<b>${list.length}</b> بايك${parts.length ? ` <span>· ${parts.map(esc).join(" · ")}</span>` : ""}${relaxed ? ` <span class="relaxed">· مش لاقيين الكلام ده بالظبط، دول الأقرب</span>` : ""}`;
      document.querySelectorAll("[data-count]").forEach((el) => (el.textContent = list.length)); // السطر اللي تحت العنوان يمشي مع الفلتر
      $("#rbBack").hidden = !any;
      const btn = $("#moreBtn");
      if (!list.length) {
        btn.hidden = true;
        grid.innerHTML = `<div class="empty"><h3>مفيش بايك بالمواصفات دي دلوقتي</h3>
          <p>ممكن يكون عندي اللي بتدوّر عليه ولسه ما نزلش. ابعتلي وأنا أدوّرلك.</p>
          <a class="btn btn-wa" target="_blank" rel="noopener" href="${waLink(`السلام عليكم، بدور على: ${parts.join(" — ") || "بايك"}`)}">${WA_SVG}دوّرلي على واتساب</a></div>`;
        return;
      }
      const from = more ? grid.querySelectorAll(".card").length : 0;
      const frag = document.createDocumentFragment();
      list.slice(from, shown).forEach((b, k) => {
        const i = from + k;
        frag.appendChild(card(b, i < 4));
        if (i === 3 && !state.q && list.length > 4) frag.appendChild(strip("#quiz", QUIZ_SVG, "مش عارف تختار؟", "6 أسئلة ونرشّحلك الأنسب ليك"));
        if (i === 11 && !state.q && list.length > 12) frag.appendChild(strip("/parts?d=safety", SHIELD_SVG, "السيفتي أهم من البايك", "خوذ بشهادة أمان وجوانتيات بحماية"));
      });
      if (!more) grid.innerHTML = "";
      grid.appendChild(frag);
      btn.hidden = list.length <= shown;
      btn.textContent = `اعرض كمان (فاضل ${list.length - shown})`;
    }

    // الفلاتر: النوع شيبس فوق، والشركة والموديل والميزانية قوايم — وكل اختيار جنبه عدده
    function renderFilters() {
      const n = (skip, key) => countBy(bikes.filter((b) => passes(b, skip)), key);
      const brandN = n("b", "bkey"), famN = n("m", "fam");
      const box = $("#fbTypes"), left = box.scrollLeft;
      const vpOn = state.vp, all = state.type === "all" && !vpOn;
      // النوع و«اختيارات YJ» بدايل لبعض، فعدد كل واحد بيتحسب من غير التاني
      state.vp = false;
      const typeN = n("t", "type"), vpN = bikes.filter((b) => VP[b.code] && passes(b, "t")).length;
      state.vp = vpOn;
      const chip = (v, t, on) => `<button type="button" class="chip${on ? " active" : ""}" data-t="${v}" aria-pressed="${on}">${t}</button>`;
      box.innerHTML = chip("all", "الكل", all) + (vpN || vpOn ? chip("vp", "اختيارات YJ", vpOn) : "") +
        Object.keys(TYPES).filter((k) => k !== "all" && (typeN.get(k) || state.type === k)).map((k) => chip(k, TYPES[k], state.type === k)).join("") +
        (bikes.some((b) => b.was) ? chip("sale", "العروض", state.sale) : "");
      box.scrollLeft = left;
      box.querySelectorAll(".chip").forEach((c) => c.onclick = () => {
        const v = c.dataset.t;
        if (v === "sale") return pick({ sale: !state.sale });
        if (v === "vp") return pick({ vp: !state.vp, type: "all" });
        pick({ type: v === state.type ? "all" : v, vp: false });
      });
      const fill = (id, label, items, cur) => {
        const el = $(id);
        el.innerHTML = `<option value="">${label}</option>` + items.map(([v, t, c]) => `<option value="${esc(v)}"${v === cur ? " selected" : ""}>${esc(t)} (${c})</option>`).join("");
        el.classList.toggle("on", !!cur);
      };
      fill("#fBrand", "كل الشركات", [...brandN.entries()].sort((a, b) => b[1] - a[1]).map(([k, c]) => [k, BRAND_LABEL(k), c]), state.brand);
      // موديل ليه بايك واحد مابيظهرش في القايمة (بيظهر في البحث والنتايج عادي)
      const models = [...famN.entries()].filter(([k, c]) => k && (c > 1 || k === state.model)).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
      fill("#fModel", "كل الموديلات", models.map(([k, c]) => [k, k, c]), state.model);
      $("#fModel").disabled = !models.length;
      const buds = BUDGETS.map(([v, t]) => [v, t, bikes.filter((b) => passes(b, "p") && inBudget(b, v)).length]).filter(([v, , c]) => c || v === state.budget);
      if (state.budget && !buds.some(([v]) => v === state.budget)) buds.unshift([state.budget, budgetLabel(state.budget), bikes.filter((b) => passes(b, "p") && inBudget(b, state.budget)).length]);
      fill("#fBudget", "كل الميزانيات", buds, state.budget);
      $("#sort").value = state.sort;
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

    function openBike(code, push = true, back = false) {
      const b = bikes.find((x) => x.code === +code);
      if (!b) return;
      if (!back) (window.yjViews = window.yjViews || []).push(b.code); // عدّاد المشاهدات (clicks.js) — الرجوع لورا مش مشاهدة جديدة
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
        const urls = photoChain(b.code, i), api = isApi(urls[0]);
        const thumb = api ? imgChain([urls[0]], "", () => {}) : document.createElement("img"); thumb.alt = `${alt} — صورة ${i}`; thumb.decoding = "async";
        thumb.tabIndex = 0; thumb.setAttribute("role", "button");
        thumb.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); thumb.click(); } });
        // عدد الصور معروف (index) → المصغرة تاخد نفس اللينك (نفس الطلب، من الكاش). غير كده تستنى الصورة تحمّل
        if (probe) thumb.style.display = "none"; else if (!api) thumb.src = urls[0];
        const img = imgChain(urls, `${alt} — صورة ${i}`, () => {
          slide.remove(); thumb.remove();
          if (!track.children.length) main.innerHTML = placeholder(b);
          sync();
        }, { loading: i === 1 ? "eager" : "lazy" });
        if (i === 1) img.fetchPriority = "high";
        img.addEventListener("load", () => {
          fitPhoto(img);
          PQ.url.delete(thumb); // الصورة وصلت خلاص، المصغّرة تاخدها من الكاش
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
        <div class="modal-price">${b.old ? `<s class="was">${fmt(b.old)}</s>` : ""}<b>${fmt(b.price)}</b><small>ألف جنيه — قابل للتفاوض</small></div>
        ${b.was ? `<div class="sale-note">عرض لفترة محدودة — باقي <b data-countdown="${b.saleUntil}">—</b></div>` : ""}
        ${VP[b.code] ? `<div class="vp-box">
          <div class="vp-badge"><span class="vp-tag">اختيارات YJ</span><span>${vpRange(VP[b.code])}</span>${VP[b.code].report ? `<span class="vp-checked">✓ مكشوف عليه</span>` : ""}</div>
          <p class="vp-note">${esc(VP_NOTE)}</p>
          ${VP[b.code].report ? `<a class="vp-report" href="${esc(VP[b.code].report)}" target="_blank" rel="noopener"><img src="${esc(VP[b.code].report)}" alt="تقرير الكشف — كود ${b.code}" loading="lazy" /><span>تقرير الكشف — اضغط للتكبير</span></a>` : ""}
        </div>` : ""}
        ${b.inspected ? `<div class="vp-box trust">
          <div class="tr-row"><span class="tr-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg></span><div><b>مكشوف عليه</b><small>تقرير فحص بتاريخ <span class="vp-pct" dir="ltr">${esc(b.inspected)}</span></small></div></div>
          ${licenseOk(b.license) ? `<div class="tr-row"><span class="tr-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/><path d="M10 14l2 2 3.5-3.5"/></svg></span><div><b>رخصة سارية</b><small>${esc(b.license)}</small></div></div>` : ""}
          ${b.report ? `<a class="vp-report" href="${esc(b.report)}" target="_blank" rel="noopener"><img src="${esc(b.report)}" alt="تقرير الفحص — كود ${b.code}" loading="lazy" /><span>تقرير الفحص — اضغط للتكبير</span></a>` : ""}
        </div>` : ""}
        <div class="kv">
          ${specCells(b).map(([k, v], i, all) => `<div${i === all.length - 1 && all.length % 2 ? ` style="grid-column:1/-1"` : ""}><small>${k}</small><b>${esc(v)}</b></div>`).join("")}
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
          <a class="btn btn-wa" target="_blank" rel="noopener" href="${waLink(msg)}">اسأل عنه على واتساب</a>
          <button class="btn btn-ghost" id="share" title="مشاركة">مشاركة</button>
        </div>
        <p class="note">اطلب صور وفيديو إضافي على واتساب — ابعت الكود #${b.code}</p>`}`;
      // شريط ثابت تحت الشاشة على الموبايل: السعر + زرار واتساب (نفس الرسالة)
      let cta = document.getElementById("modalCta");
      if (!cta) { cta = document.createElement("div"); cta.id = "modalCta"; cta.className = "modal-cta"; document.body.appendChild(cta); }
      cta.innerHTML = `<div class="mc-price">${b.old ? `<s>${fmt(b.old)}</s>` : ""}<b>${fmt(b.price)}</b><small>ألف ج.م</small></div>
        ${b.ad ? adReveal(b, true) : `<a class="btn btn-wa" target="_blank" rel="noopener" href="${waLink(msg)}">اسأل عنه على واتساب</a>`}`;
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
      // بانر العروض + العداد التنازلي
      const onBikesPage = !!$("#grid");
      const saleCount = bikes.filter((b) => b.was).length;
      if (saleCount && document.body.dataset.page !== "parts") {
        const bar = document.createElement("div");
        bar.className = "sale-bar";
        bar.innerHTML = `<a class="container sale-inner" href="/bikes?sale=1">
          <span class="sale-text"><b>عروض الأسبوع</b> · ${saleCount} بايك</span>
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
      if (onBikes) {
      readParams();
      window.toggleSale = (on) => pick({ sale: on });
      $("#sort").onchange = (e) => pick({ sort: e.target.value }, false);
      $("#fBrand").onchange = (e) => pick({ brand: e.target.value });
      $("#fModel").onchange = (e) => pick({ model: e.target.value });
      $("#fBudget").onchange = (e) => pick({ budget: e.target.value });
      $("#moreBtn").onclick = () => { shown += PAGE_SIZE; render(true); };
      $("#rbBack").onclick = () => { $("#q").value = ""; pick({ q: "", type: "all", brand: "", model: "", budget: "", sale: false, vp: false }); };
      let t;
      $("#q").addEventListener("input", (e) => { clearTimeout(t); t = setTimeout(() => { Object.assign(state, { q: e.target.value.trim().slice(0, 60) }); syncURL(false); render(); }, 200); });
      $("#heroSearch").addEventListener("submit", (e) => { e.preventDefault(); clearTimeout(t); $("#q").blur(); pick({ q: $("#q").value.trim().slice(0, 60) }); });
      }

      document.querySelectorAll("[data-wa]").forEach((a) => a.href = waLink(a.dataset.wa, document.body.dataset.page === "sell" ? SELL_WHATSAPP : WHATSAPP));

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

      if (!hasModal) { document.querySelectorAll("[data-wa]").forEach((a) => a.href = waLink(a.dataset.wa, document.body.dataset.page === "sell" ? SELL_WHATSAPP : WHATSAPP)); return; }
      $("#modal").addEventListener("click", (e) => { if (e.target.id === "modal") closeBike(); });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeBike(); });
      window.addEventListener("popstate", () => {
        const m = location.hash.match(/^#bike-(\d+)/);
        if (m) openBike(m[1], false, true); else hideBike();
        if ($("#grid") && location.search !== lastSearch) { readParams(); render(); }
      });
      $("#modalBack").onclick = closeBike;

      render();
      const m = location.hash.match(/^#bike-(\d+)/);
      if (m) openBike(m[1], false);
    }
    init();
