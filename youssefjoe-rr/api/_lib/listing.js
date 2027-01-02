// قواعد إعلان «بيع بايكك»: التحقق من البيانات (بالعربي)، تجهيز الإعلان العام، وعقل السعر.
// السعر على الموقع = نفس السعر في إيصال البياع. مفيش أي هامش مخفي — ربح YJ هو العمولة بعد البيع بس.
// لو اتحط هامش في أي وقت: لازم يتكتب صريح في الفورم قبل الملا ويظهر في الإيصال.
// نفس القواعد بتتنفذ في المتصفح (sell.html) — بس السيرفر هو الحَكَم.

const COMMISSION = 5000; // جنيه — بعد البيع بس

const BRANDS = ["Honda", "Kawasaki", "Suzuki", "Yamaha", "BMW", "KTM", "Ducati", "Triumph", "Harley-Davidson", "Aprilia", "Vespa", "Piaggio", "Hojan", "Haojue", "Dayun", "Halawa", "Benelli", "Zontes", "Keeway", "Vigorey", "Jieda", "CFMoto", "QJ Motor", "Voge", "Lifan", "Loncin", "Zongshen", "Qingqi", "Jincheng", "Jialing", "Bajaj", "TVS", "Hero", "SYM", "Kymco"];
// أسامي بالعربي (أو بشكل تاني) بيكتبها البياع في «ماركة تانية» → الاسم اللي في القايمة
const normAr = (t) => String(t || "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[\s\-ـ]/g, "").toLowerCase();
const BRAND_ALIAS = Object.fromEntries(Object.entries({
  Honda: ["هوندا"], Kawasaki: ["كاواساكي", "كوازاكي", "كاوازاكي"], Suzuki: ["سوزوكي"], Yamaha: ["ياماها"], BMW: ["بي ام دبليو", "بيام"],
  KTM: ["كي تي ام"], Ducati: ["دوكاتي"], Triumph: ["ترايمف"], "Harley-Davidson": ["هارلي", "هارلي ديفيدسون"], Aprilia: ["ابريليا"], Vespa: ["فيسبا"], Piaggio: ["بياجيو"],
  Hojan: ["هوجن", "هوجان", "haojiang", "hojen", "هاوجيانج"], Haojue: ["هاوجي", "هاوجو"], Dayun: ["دايون"], Halawa: ["حلاوه", "حلاوة"], Benelli: ["بينيلي", "بنيلي"],
  Zontes: ["زونتس", "زونتيس"], Keeway: ["كيواي"], Vigorey: ["فيجوري", "فجوري", "vigory"], Jieda: ["جيدا", "jeida", "jiada", "jida"], CFMoto: ["سي اف موتو"], "QJ Motor": ["كيو جي"], Voge: ["فوج"], Lifan: ["ليفان"],
  Loncin: ["لونسين"], Zongshen: ["زونجشن"], Qingqi: ["تشينجي"], Jincheng: ["جينشنج"], Jialing: ["جيالينج"], Bajaj: ["بجاج", "باجاج"], TVS: ["تي في اس"], Hero: ["هيرو"], SYM: ["سيم"], Kymco: ["كيمكو"],
}).flatMap(([k, arr]) => arr.map((a) => [normAr(a), k])));
const TYPES = { sport: "سبورت", naked: "نيكد", cruiser: "كروزر", scooter: "سكوتر", touring: "تورينج" };
const LICENSE = {
  "سنة": "رخصة سنة",
  "سنتين": "رخصة سنتين",
  "3 سنين": "رخصة 3 سنين",
  "منتهية": "رخصة منتهية",
  "إفراج": "إفراج — لم يرخص",
};
const PAINT = { none: "فابريكا — مش مرشوش", part: "رش جزئي", full: "مرشوش بالكامل" };

// ---------- normalization ----------
const toLatin = (s) => String(s == null ? "" : s)
  .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660))
  .replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x06f0));
const clean = (s, max) => toLatin(s).replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
const int = (v) => { const d = toLatin(v).replace(/[,\s٬،.]/g, ""); return /^\d{1,9}$/.test(d) ? Number(d) : NaN; };

function normalizePhone(raw) {
  let d = toLatin(raw).replace(/\D/g, "");
  if (d.startsWith("0020")) d = d.slice(2);
  if (d.startsWith("20") && d.length === 12 && d[2] === "1") d = "0" + d.slice(2);
  if (d.length === 10 && d.startsWith("1")) d = "0" + d;
  return d;
}
// السعر: 175 = 175 ألف، 175000 = 175 ألف. بيرجع بالألف (رقم صحيح) أو NaN
function priceK(v) {
  const n = int(v);
  if (!Number.isFinite(n)) return NaN;
  if (n >= 10000) return Math.round(n / 1000);
  return n;
}
// أي رقم تليفون أو لينك أو @ جوه نص بيظهر للناس → بيتشال
const scrubPublic = (s) => String(s || "")
  .replace(/https?:\/\/\S+|www\.\S+/gi, "")
  .replace(/@\w+/g, "")
  .replace(/\+?\d[\d\s\-()]{6,}\d/g, "")
  .replace(/\s+/g, " ")
  .trim();
const ccFromModel = (m) => { const x = toLatin(m).match(/(?:^|\D)(\d{2,4})(?:\D|$)/g) || []; for (const t of x) { const n = Number(t.replace(/\D/g, "")); if (n >= 50 && n <= 2500 && !(n >= 1975 && n <= 2035)) return n; } return 0; };

// ---------- التحقق (نفس رسايل المتصفح) ----------
// بيرجع { ok:true, v } أو { ok:false, errors:{ field: "رسالة" } }
function validate(b) {
  const e = {};
  if (!b || typeof b !== "object" || Array.isArray(b)) return { ok: false, errors: { form: "البيانات مش مكتملة." } };
  const year = int(b.year), km = int(b.km), cc = int(b.cc), price = priceK(b.price);
  const now = new Date().getFullYear();

  const name = clean(b.name, 80);
  if (name.length < 2) e.name = "اكتب اسمك.";
  else if (name.length > 60) e.name = "الاسم طويل أوي.";
  else if (/\d{3,}/.test(name)) e.name = "اكتب اسمك من غير أرقام.";

  const phone = normalizePhone(b.phone);
  if (!phone) e.phone = "اكتب رقم موبايلك.";
  else if (!/^01[0125]\d{8}$/.test(phone)) e.phone = "الرقم لازم يكون موبايل مصري: 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015.";

  let brand = clean(b.brand, 30);
  if (brand === "other") {
    brand = clean(b.brand_other, 24);
    const known = BRAND_ALIAS[normAr(brand)] || BRANDS.find((x) => x.toLowerCase().replace(/[\s-]/g, "") === brand.toLowerCase().replace(/[\s-]/g, ""));
    if (known) brand = known; // «هوجن» أو «hojan» → Hojan (علشان الفلاتر وفحص السعر)
    if (brand.length < 2) e.brand = "اكتب اسم الماركة.";
    else if (!/^[\p{L}\p{N} .\-]+$/u.test(brand)) e.brand = "اسم الماركة فيه رموز مش مقبولة.";
  } else if (!BRANDS.includes(brand)) e.brand = "اختار الماركة.";

  const model = scrubPublic(clean(b.model, 50));
  if (model.length < 2) e.model = "اكتب الموديل (مثال: Hornet 600).";
  else if (model.length > 40) e.model = "اسم الموديل طويل أوي — اكتبه باختصار.";

  const type = String(b.type || "");
  if (!TYPES[type]) e.type = "اختار نوع البايك.";

  if (!Number.isFinite(year)) e.year = "اكتب سنة الموديل (4 أرقام).";
  else if (year < 1975 || year > now + 1) e.year = `السنة لازم تكون بين 1975 و ${now + 1}.`;

  if (!Number.isFinite(cc) || cc < 50 || cc > 2500) e.cc = "اكتب سعة الموتور بالـ cc (مثال: 600).";

  if (!Number.isFinite(km)) e.km = "اكتب العداد بالكيلو (أرقام بس).";
  else if (km > 400000) e.km = "رقم العداد كبير أوي — راجعه.";

  if (!Number.isFinite(price)) e.price = "اكتب السعر النهائي بالأرقام.";
  else if (price < 10) e.price = "السعر قليل أوي — اكتبه بالجنيه (مثال: 175000).";
  else if (price > 5000) e.price = "السعر كبير أوي — راجعه.";

  const license = String(b.license || "");
  if (!LICENSE[license]) e.license = "اختار حالة الرخصة.";

  const painted = String(b.painted || "");
  if (!PAINT[painted]) e.painted = "اختار البايك مرشوش ولا لأ.";

  const opened = b.opened === "yes" ? "yes" : b.opened === "no" ? "no" : "";
  if (!opened) e.opened = "اختار البايك حالل حاجة ولا لأ.";
  const openedWhat = scrubPublic(clean(b.opened_what, 100));
  if (opened === "yes" && openedWhat.length < 2) e.opened_what = "اكتب إيه اللي اتحلّ.";

  const needs = b.needs === "yes" ? "yes" : b.needs === "no" ? "no" : "";
  if (!needs) e.needs = "اختار البايك محتاج مصاريف ولا لأ.";
  const needsWhat = scrubPublic(clean(b.needs_what, 100));
  if (needs === "yes" && needsWhat.length < 2) e.needs_what = "اكتب محتاج إيه.";

  const city = scrubPublic(clean(b.city, 60));
  if (city.length < 2) e.city = "اكتب مكان المعاينة (المنطقة).";
  else if (city.length > 40) e.city = "اكتب المنطقة بس، من غير العنوان بالتفصيل.";

  const extras = clean(b.extras, 400);
  if (extras.length > 300) e.extras = "التفاصيل طويلة — اختصرها لـ 300 حرف.";

  const photos = Array.isArray(b.photos) ? b.photos.filter((x) => typeof x === "string") : [];
  if (photos.length < 3) e.photos = "ارفع 3 صور على الأقل.";
  else if (photos.length > 8) e.photos = "أقصى حاجة 8 صور.";
  else if (!photos.every((x) => /^[0-9a-f-]{32,36}$/i.test(x)) || new Set(photos).size !== photos.length) e.photos = "في مشكلة في الصور — ارفعها تاني.";

  if (b.agree !== true) e.agree = "لازم توافق على شروط النشر والعمولة.";

  const hidePlate = b.hide_plate === "yes" ? "yes" : b.hide_plate === "no" ? "no" : "";
  if (!hidePlate) e.hide_plate = "اختار تحب نخفي اللوحة ولا لأ.";
  const pb = int(b.plates_blurred);
  const platesBlurred = Number.isFinite(pb) && pb >= 0 && pb <= 8 ? pb : 0;

  if (Object.keys(e).length) return { ok: false, errors: e };
  return {
    ok: true,
    v: {
      name, phone, brand, model, type, year, cc, km, price, license, painted, opened, openedWhat, needs, needsWhat, city,
      extras, photos, consent: b.marketing_consent === true, hidePlate, platesBlurred,
    },
  };
}

// ---------- الإعلان العام (اللي بيظهر على الموقع) ----------
function featuresOf(v) {
  const f = [];
  f.push(v.opened === "no" ? "ما اتحلّش أي حاجة" : `اتحلّ: ${v.openedWhat}`);
  f.push(PAINT[v.painted]);
  f.push(v.needs === "no" ? "مش محتاج مصاريف" : `محتاج: ${v.needsWhat}`);
  scrubPublic(v.extras).split(/\n|،|,|؛|;|\s\+\s|\s-\s/).map((x) => x.trim()).filter((x) => x.length >= 2).slice(0, 5)
    .forEach((x) => f.push(x.slice(0, 90)));
  return f;
}
function toPublic(v) {
  return {
    brand: v.brand,
    model: v.model,
    year: v.year,
    type: v.type,
    cc: v.cc,
    km: v.km.toLocaleString("en-US"),
    location: v.city,
    license: LICENSE[v.license],
    price: v.price, // السعر على الموقع = سعر البياع بالظبط (ربح YJ = العمولة بعد البيع بس)
    needs: v.needs === "yes" ? v.needsWhat : false,
    painted: v.painted,
    features: featuresOf(v),
  };
}
// تنضيف أي JSON جاي من نوشن (ممكن يكون اتعدّل بإيد) — whitelist بس
function sanitizePublic(d) {
  if (!d || typeof d !== "object") return null;
  const s = (x, n) => (typeof x === "string" || typeof x === "number" ? scrubPublic(clean(x, n)) : "");
  const year = int(d.year), cc = int(d.cc), price = Number(d.price);
  const out = {
    brand: s(d.brand, 30), model: s(d.model, 50),
    year: Number.isFinite(year) ? year : 0,
    type: TYPES[d.type] ? d.type : "naked",
    cc: Number.isFinite(cc) ? cc : 0,
    km: s(d.km, 20) || "—",
    location: s(d.location, 50) || "—",
    license: s(d.license, 50) || "—",
    price: Number.isFinite(price) && price > 0 && price < 10000 ? Math.round(price) : 0,
    needs: d.needs ? s(d.needs, 100) || false : false,
    features: Array.isArray(d.features) ? d.features.map((x) => s(x, 120)).filter(Boolean).slice(0, 8) : [],
  };
  if (!out.brand || !out.model || !out.price) return null;
  return out;
}

// ---------- عقل السعر ----------
// عيلة الموديل (نفس app.js): كل الهورنت 600 تحت اسم واحد، وهكذا
const FAMILIES = [
  [/hornet\s*600|هورنت\s*600/i, "hornet 600"], [/hornet\s*9\d\d|هورنت\s*9\d\d/i, "hornet 919"],
  [/cbr\s*600\s*rr/i, "cbr600rr"], [/f4i/i, "cbr600 f4i"],
  [/cbr\s*(900|1000)\s*rr|fireblade/i, "fireblade"],
  [/^z\s*1000(?!\s*sx)/i, "z1000"],
];
const familyOf = (model) => { const m = toLatin(model).trim(); for (const [re, n] of FAMILIES) if (re.test(m)) return n; return m.replace(/\s*\([^)]*\)\s*/g, " ").replace(/\s+/g, " ").trim().toLowerCase(); };
// اسم الموديل للعرض بس: لو الماركة أو السنة مكتوبة تاني جوه الموديل، التكرار بيتشال (نفس cleanModel في app.js)
const cleanModel = (b) => {
  const raw = String(b.model || "").replace(/\s+/g, " ").trim(), brand = String(b.brand || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  let m = brand ? raw.replace(new RegExp(`^${brand}(?=[\\s-]|$)[\\s-]*`, "i"), "") : raw;
  if (b.year) m = m.replace(new RegExp(`(^|\\s)${b.year}(?=\\s|$)`, "g"), " ").replace(/\s+/g, " ").trim();
  return m === raw ? raw : m.replace(/(\d)rr\b/gi, "$1RR");
};
const median = (a) => { const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

// pool = كل البايكات المعروضة (الأسعار على الموقع). listing.price = السعر على الموقع
function priceCheck(listing, pool) {
  const fam = familyOf(listing.model), brand = String(listing.brand).toLowerCase();
  const same = pool.filter((b) => b && b.price > 0 && b.status !== "sold" && String(b.brand).toLowerCase() === brand && familyOf(b.model) === fam);
  // 1) نفس الموديل ونفس السنة (± سنة): الفرق المسموح 30%
  let comps = same.filter((b) => Math.abs((b.year || 0) - listing.year) <= 1), tol = 0.3, basis = "same-year";
  // 2) مفيش كفاية؟ نفس الموديل أي سنة: بنمسك بس الغلط الكبير (أكتر من 50%) — زي 22 بدل 220
  if (comps.length < 2) { comps = same; tol = 0.5; basis = "same-model"; }
  if (comps.length < 2) return { ok: true, basis: "no-comps", n: comps.length };
  const med = median(comps.map((b) => b.price));
  const diff = (listing.price - med) / med;
  return { ok: Math.abs(diff) <= tol, basis, n: comps.length, median: Math.round(med), diffPct: Math.round(diff * 100) };
}

module.exports = {
  validate, toPublic, sanitizePublic, priceCheck, familyOf, cleanModel, normalizePhone, priceK, ccFromModel, scrubPublic,
  COMMISSION, BRANDS, TYPES, LICENSE, PAINT,
};
