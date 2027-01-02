// صفحة إعلان لبايك واحد: /b/429 → صفحة كاملة بالمحتوى (من غير تحويل) + Open Graph
// (عشان واتساب وفيسبوك يعرضوا معاينة) + JSON-LD Product (عشان جوجل).
const SITE = "https://www.yj-motor.space";
const WHATSAPP = "201041322971";                  // نفس رقم app.js

const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = (n) => Number(n).toLocaleString("en-US");
// البايكات اللايف (فورم «بيع بايكك» → Notion)
const { getLive } = require("./_lib/live");
const { cleanModel } = require("./_lib/listing");
let STATIC = null;
try { STATIC = require("../bikes.js").BIKES; } catch (e) { STATIC = null; }
const MAX_STATIC = STATIC ? Math.max(0, ...STATIC.map((x) => x.code)) : 0;
// اسم الماركة بالعربي لوصف الصفحة في جوجل (من BRAND_AR في app.js)
const BRAND_AR = { Honda: "هوندا", Kawasaki: "كاواساكي", Suzuki: "سوزوكي", BMW: "بي إم دبليو", Yamaha: "ياماها", KTM: "كي تي إم", Ducati: "دوكاتي", Benelli: "بينيلي", Keeway: "كيواي", Zontes: "زونتس", Vigorey: "فيجوري", Jieda: "جيدا", Hojan: "هوجن", Dayun: "دايون", Bajaj: "بجاج", TVS: "تي في إس", SYM: "إس واي إم", Vespa: "فيسبا" };
const TYPES = { sport: "سبورت", naked: "نيكد", scooter: "سكوتر", cruiser: "كروزر", touring: "تورينج" };
// نفس قواعد شيب الرخصة اللي في app.js
function licenseState(t) {
  t = String(t || "").trim();
  if (!t || t === "—") return null;
  if (/منتهية/.test(t)) return ["warn", "رخصة منتهية"];
  if (/سارية|سنة|سنين|سنتين|شهور|هتتجدد|لحد|حتى/.test(t)) return ["ok", "رخصة سارية"];
  if (/إفراج|افراج/.test(t)) return ["neutral", "إفراج"];
  return null;
}

module.exports = async (req, res) => {
  const code = parseInt(String((req.query && req.query.code) || ""), 10);
  const host = req.headers["x-forwarded-host"] || req.headers.host || "www.yj-motor.space";
  const origin = `https://${host}`;
  let b = null, photoCount = 0, pool = [];
  try {
    let list = STATIC;
    if (!list) { const src = await (await fetch(`${origin}/bikes.js`)).text(); list = new Function(`${src}\n;return BIKES;`)(); }
    b = list.find((x) => x.code === code) || null; pool = list;
  } catch (e) { /* fall back to the bikes page */ }
  if (!b && code > 0) {
    // بايك نازل من الفورم؟ — ولو كود جديد لسه ما ظهرش في الكاش نسأل Notion تاني (بحد أقصى مرة كل 5 ثواني)
    try {
      const within = (pr) => Promise.race([pr, new Promise((r) => setTimeout(() => r([]), 4000))]);
      let live = await within(getLive());
      b = live.find((x) => x.code === code) || null;
      if (!b && code > MAX_STATIC) { live = await within(getLive({ fresh: true })); b = live.find((x) => x.code === code) || null; }
      pool = live.concat(pool);
    } catch (e) { b = null; }
  }
  if (b && !b.live) {
    try {
      const idx = await (await fetch(`${origin}/images/bikes/index.json`)).json();
      photoCount = idx[code] || 0;
    } catch (e) { /* no index → try 5 photos and hide missing ones */ }
  }

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", b && b.live ? "public, max-age=0, s-maxage=60" : b ? "public, max-age=0, s-maxage=300" : "public, max-age=0, s-maxage=15");
  if (!b) { res.statusCode = 302; res.setHeader("Location", `${origin}/bikes`); return res.end(); }

  const sale = b.sale && Date.now() < Date.parse(b.sale.until);
  const price = sale ? b.price - b.sale.off : b.price;
  // السعر اللي نزل (drop في bikes.js) بيظهر 30 يوم من يوم النزول — زي app.js
  const old = sale ? b.price : b.drop && b.drop.was > price && Date.now() - Date.parse(b.drop.at) < 30 * 864e5 ? b.drop.was : 0;
  const nameOf = (x) => [x.brand, cleanModel(x), x.year].filter(Boolean).join(" "); // من غير تكرار الماركة أو السنة
  const name = nameOf(b);
  const title = `${name} — ${fmt(price)} ألف ج.م`;
  const url = `${SITE}/b/${b.code}`;
  const has = (v) => v && v !== "—";
  const desc = [has(b.km) ? `عداد ${b.km}` : "", has(b.location) ? `📍 ${b.location}` : "", has(b.license) ? b.license : "", `كود #${b.code}`]
    .filter(Boolean).join(" · ");
  // عنوان ووصف جوجل (معاينة واتساب وفيسبوك فاضلة بالسعر زي ما هي). بايكين بنفس الاسم والسنة: الكود بيفرّق بينهم
  const kind = b.type === "scooter" ? "سكوتر" : "موتوسيكل", forSale = b.status === "sold" ? "" : " للبيع";
  const twin = pool.some((x) => x.code !== b.code && nameOf(x) === name);
  const gTitle = `${name}${forSale}${twin ? ` (كود ${b.code})` : ""} — ${kind} مستعمل | YJ`;
  const gDesc = `${[kind, BRAND_AR[b.brand], "مستعمل"].filter(Boolean).join(" ")}${forSale}: ${name} بسعر ${fmt(price)} ألف ج.م · ${desc}`;
  const n = Math.min(photoCount || 5, 5);
  const photos = b.live && Array.isArray(b.photos) && b.photos.length
    ? b.photos.slice(0, 8).map((p) => `${origin}${p}`)
    : Array.from({ length: n }, (_, i) => `${SITE}/images/bikes/${b.code}-${i + 1}.jpg`);
  // المعرض: webp أخف (نفس الصور)، وجوجل/واتساب بياخدوا الـjpg
  const gallery = !b.live && photoCount ? photos.map((p) => p.replace(/\.jpg$/, ".webp")) : photos;
  // بايكات قريبة منه: نفس النوع وأقرب سعر
  const near = pool.filter((x) => x.code !== b.code && (x.status || "available") === "available")
    .sort((x, y) => (x.type === b.type ? 0 : 1) - (y.type === b.type ? 0 : 1) || Math.abs(x.price - price) - Math.abs(y.price - price)).slice(0, 4);
  const nearImg = (x) => (x.live && Array.isArray(x.photos) && x.photos[0] ? x.photos[0] : `/images/bikes/cards/${x.code}.webp`);
  const msg = `السلام عليكم، عايز أستفسر عن بايك كود ${b.code} — ${name}`;
  const wa = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`;
  const lic = licenseState(b.license);
  const availability = b.status === "sold" ? "https://schema.org/SoldOut" : b.status === "reserved" ? "https://schema.org/PreOrder" : "https://schema.org/InStock";

  const ld = {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    image: photos,
    description: [desc, ...(b.features || [])].join(" — "),
    brand: { "@type": "Brand", name: b.brand },
    sku: String(b.code),
    itemCondition: "https://schema.org/UsedCondition",
    offers: { "@type": "Offer", price: price * 1000, priceCurrency: "EGP", availability, url },
  };
  // تقرير الفحص (زي /bikes): لو مفيش تقرير → مفيش شارة ولا صورة
  const report = typeof b.report === "string" && /^\/?[\w\/.-]+\.(jpe?g|png|webp)$/i.test(b.report) && !b.report.includes("..")
    ? `${SITE}/${b.report.replace(/^\//, "")}` : "";
  // خانة مالهاش قيمة ماتظهرش، ولو العدد فردي آخر واحدة تاخد السطر كله (علشان مايفضلش مربع فاضي)
  const cells = [["الموديل", b.year], ["السعة", b.cc ? b.cc + "cc" : ""], ["العداد", b.km], ["النوع", TYPES[b.type]]].filter(([, v]) => has(v));

  res.end(`<!DOCTYPE html>
<html lang="ar" dir="rtl"><head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
<title>${esc(gTitle)}</title>
<meta name="description" content="${esc(gDesc)}" />
<link rel="canonical" href="${esc(url)}" />
<meta property="og:type" content="product" />
<meta property="og:site_name" content="YJ" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(desc)}" />
<meta property="og:image" content="${esc(photos[0])}" />
<meta property="og:url" content="${esc(url)}" />
<meta name="twitter:card" content="summary_large_image" />
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="48x48" href="/favicon-48.png">
<link rel="icon" type="image/png" sizes="96x96" href="/favicon-96.png">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="preload" href="/fonts/alexandria-arabic.woff2" as="font" type="font/woff2" crossorigin />
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>
<style>
@font-face { font-family: "Alexandria"; font-style: normal; font-weight: 100 900; font-display: swap; src: url("/fonts/alexandria-arabic.woff2") format("woff2"); unicode-range: U+D, U+20, U+A0, U+60C, U+615, U+61B, U+61F, U+621-63A, U+640-656, U+658, U+660-671, U+679, U+67E, U+686, U+688, U+691, U+698, U+6A1, U+6A4, U+6A9, U+6AF, U+6BA, U+6BE, U+6C1-6C3, U+6CC, U+6D2-6D4, U+6F0-6F9, U+2010, U+FB51, U+FB57-FB59, U+FB67-FB69, U+FB6B-FB6D, U+FB7B-FB7D, U+FB89, U+FB8B, U+FB8D, U+FB8F-FB91, U+FB93-FB95, U+FB9F, U+FBA7-FBA9, U+FBAB-FBAD, U+FBAF, U+FBB1-FBB9, U+FBBD-FBBE, U+FBFD-FBFF, U+FC64-FC65, U+FC67, U+FC6A-FC6B, U+FC6D, U+FC70-FC71, U+FC73, U+FC76-FC77, U+FC79, U+FC8A-FC8B, U+FC8D, U+FC91-FC92, U+FC94, U+FD0D-FD10, U+FD29-FD2C, U+FD3E-FD3F, U+FDF2, U+FE82, U+FE84, U+FE86, U+FE88, U+FE8A-FE8C, U+FE8E, U+FE90-FE92, U+FE94, U+FE96-FE98, U+FE9A-FE9C, U+FE9E-FEA0, U+FEA2-FEA4, U+FEA6-FEA8, U+FEAA, U+FEAC, U+FEAE, U+FEB0, U+FEB2-FEB4, U+FEB6-FEB8, U+FEBA-FEBC, U+FEBE-FEC0, U+FEC2-FEC4, U+FEC6-FEC8, U+FECA-FECC, U+FECE-FED0, U+FED2-FED4, U+FED6-FED8, U+FEDA-FEDC, U+FEDE-FEE0, U+FEE2-FEE4, U+FEE6-FEE8, U+FEEA-FEEC, U+FEEE, U+FEF0, U+FEF2-FEFC; }
@font-face { font-family: "Alexandria"; font-style: normal; font-weight: 100 900; font-display: swap; src: url("/fonts/alexandria-latin.woff2") format("woff2"); unicode-range: U+D, U+20-7E, U+A0-FF, U+131, U+152-153, U+1FA-1FB, U+22A-22D, U+2BB-2BC, U+2C6, U+2DA, U+2DC, U+300-304, U+308-30A, U+323, U+327, U+1E08-1E09, U+1E2E-1E2F, U+1E4C-1E4F, U+1EA0-1EA1, U+1EA4-1EAD, U+1EB8-1EB9, U+1EBE-1EC7, U+1ECC-1ECD, U+1ED0-1ED9, U+2009, U+200B, U+2013-2014, U+2018-201A, U+201C-201E, U+2022, U+2026, U+2032-2033, U+2039-203A, U+2044, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215; }
@font-face { font-family: "YJ Logo"; font-weight: 200 1000; font-display: block; src: url("/fonts/yj-logo.woff2") format("woff2"); }
:root{--tab:62px;--line:#2b2b32;--mut:#a9a9b4;--card:#17171b;color-scheme:dark}
*{box-sizing:border-box;margin:0}
body{background:#0b0b0d;color:#f5f5f7;font-family:Alexandria,Cairo,system-ui,sans-serif;line-height:1.75;-webkit-font-smoothing:antialiased;-webkit-tap-highlight-color:transparent}
a{color:inherit;text-decoration:none}
:focus-visible{outline:2px solid #e11d2e;outline-offset:2px}
.top{border-bottom:1px solid var(--line)}
.top div{display:flex;align-items:center;justify-content:space-between;gap:12px;max-width:1120px;height:58px;margin:0 auto;padding:0 16px}
.logo{display:inline-flex;align-items:center;gap:8px;direction:ltr}
.logo b{display:inline-grid;place-items:center;height:32px;padding:0 9px;background:#e11d2e;color:#fff;border-radius:9px;transform:skewX(-12deg);font-family:"YJ Logo",Cairo,sans-serif;font-style:italic;font-weight:900}
.logo span{color:var(--mut);font-family:"YJ Logo",Cairo,sans-serif;font-size:.6rem;font-weight:700;letter-spacing:2.5px}
.all{display:inline-flex;align-items:center;gap:6px;min-height:44px;font-size:.93rem;font-weight:600;color:var(--mut)}.all svg{width:16px;height:16px}
main{max-width:1120px;margin:0 auto;padding:14px 16px 24px}
.gal{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;margin:0 -16px;padding:0 16px 4px;scroll-padding-inline:16px;scrollbar-width:none}
.gal::-webkit-scrollbar{display:none}
.gal figure{position:relative;flex:0 0 88%;min-width:0;margin:0;aspect-ratio:4/5;max-height:72svh;overflow:hidden;border-radius:18px;background:var(--card);scroll-snap-align:start;scroll-snap-stop:always}
.gal figure:only-child{flex-basis:100%}
.gal img:not([src]){visibility:hidden}
.gal img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
@media (orientation:portrait){.gal .fill img{object-fit:cover}}
.fit::before{content:"";position:absolute;inset:-28px;background:var(--ph) center/cover;filter:blur(20px) brightness(.5)}
.galw{position:relative;min-width:0}
.gn{position:absolute;bottom:14px;left:50%;transform:translateX(-50%);padding:2px 11px;border-radius:99px;background:rgba(0,0,0,.68);font-size:.85rem;font-weight:600;direction:ltr;pointer-events:none}
.ga{display:none}
.info{min-width:0}
h1{font-size:1.5rem;font-weight:700;direction:ltr;text-align:right;line-height:1.4;margin:16px 0 2px}
.price{font-size:1.9rem;font-weight:700;line-height:1.4}.price small{font-size:.95rem;color:var(--mut);font-weight:500}.price s{margin-inline-start:8px;font-size:1.1rem;font-weight:500;color:var(--mut)}
.chips{display:flex;flex-wrap:wrap;gap:2px 14px;margin:6px 0 0;font-size:.95rem;font-weight:600}.chips:empty{display:none}
.code{direction:ltr;color:var(--mut)}
.ok,.chips .insp{color:#4ade80}.warn{color:#ff8a8a}.neutral{color:var(--mut)}.money{color:#fbbf6b}.chips .adb{color:#f7c65b}
.champ-badge{display:inline-flex;align-items:center;gap:6px;width:fit-content;min-height:32px;margin-top:10px;padding:0 12px;border-radius:9px;background:#f7c65b;color:#1a1203;font-size:.95rem;font-weight:800;text-decoration:none}.champ-badge svg{width:18px;height:18px}
.chips .insp{display:inline-flex;align-items:center;gap:5px}.insp svg{width:16px;height:16px}
.kv{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:16px 0}
.kv div{background:var(--card);border-radius:14px;padding:10px 14px}
.kv div.w{grid-column:1/-1}
.kv small{display:block;color:var(--mut);font-size:.875rem;line-height:1.5}.kv b{font-weight:600}
h2{font-size:1.2rem;font-weight:700;margin:26px 0 10px}
ul{list-style:none;padding:0;display:grid;gap:8px}
li{position:relative;padding-inline-start:20px}li::before{content:"";position:absolute;inset-inline-start:2px;top:.72em;width:7px;height:7px;border-radius:50%;background:#e11d2e}
.rep{display:block;margin-top:18px;border:1px solid var(--line);border-radius:16px;overflow:hidden;background:var(--card)}
.rep img{display:block;width:100%;height:auto}
.rep span{display:block;padding:8px 12px;font-size:.9rem;color:var(--mut)}
.tt,.more{display:flex;align-items:center;justify-content:center;gap:8px;min-height:50px;margin-top:18px;padding:8px 14px;border:1px solid var(--line);border-radius:14px;background:var(--card);font-weight:600}.tt svg{width:18px;height:18px}
.near{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px 12px}
.near i{position:relative;display:block;aspect-ratio:4/5;overflow:hidden;border-radius:14px;background:var(--card)}
.near img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 72%}.near .fit img{object-fit:contain}
.near b{display:block;margin-top:8px;font-size:.95rem;font-weight:600;line-height:1.45;direction:ltr;text-align:right;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.near span{font-weight:700}.near small{color:var(--mut)}
.cta{display:flex;align-items:center;justify-content:space-between;gap:14px;background:#0b0b0d}
.cta>div:first-child{white-space:nowrap;line-height:1.3}.cta b{font-size:1.3rem;font-weight:700}.cta small{display:block;color:var(--mut);font-size:.85rem}
.wa,.cta button.wa{flex:1;display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:52px;padding:6px 14px;border:0;border-radius:14px;background:#25d366;color:#06220f;font:inherit;font-weight:700;line-height:1.35;text-align:center;cursor:pointer}.wa svg{width:20px;height:20px;flex:none}
.cta .nums{flex:1;display:flex;gap:8px}.cta .nums a{flex:1;display:grid;place-items:center;min-height:52px;text-align:center;border-radius:14px;padding:4px 6px;font-weight:700;line-height:1.3}.cta .nums .w{background:#25d366;color:#06220f}.cta .nums .c{background:#fff;color:#0b0b0d}
.tabbar{display:none}
@media (max-width:900px){
body{padding-bottom:calc(var(--tab) + 74px + env(safe-area-inset-bottom))}
.cta{position:fixed;inset:auto 0 calc(var(--tab) + env(safe-area-inset-bottom));z-index:20;padding:10px 16px;border-top:1px solid var(--line)}
.tabbar{position:fixed;inset:auto 0 0;z-index:21;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));min-height:var(--tab);padding:4px 4px calc(4px + env(safe-area-inset-bottom));background:#0b0b0d;border-top:1px solid var(--line)}
.tabbar a{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:54px;font-size:.8rem;font-weight:500;line-height:1.3;color:var(--mut)}
.tabbar svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.tabbar a[aria-current]{color:#f5f5f7;font-weight:700}.tabbar a[aria-current] svg{color:#ff5261}
.tabbar .tab-sell svg{box-sizing:content-box;width:22px;height:22px;padding:4px 9px;margin:-1px 0;border-radius:10px;background:#e11d2e;color:#fff;stroke-width:2.4}
}
@media (min-width:901px){
.pg{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr);gap:36px;align-items:start}
main{padding-top:28px}.gal{margin:0;padding:0;border-radius:18px}.gal figure{flex-basis:100%;aspect-ratio:1/1;max-height:76vh}
.ga{position:absolute;top:50%;transform:translateY(-50%);display:grid;place-items:center;width:46px;height:46px;border:1px solid rgba(255,255,255,.28);border-radius:50%;background:rgba(11,11,13,.82);color:#fff;cursor:pointer}.ga:hover{background:rgba(0,0,0,.85)}.ga svg{width:22px;height:22px}.ga.nx{left:12px}.ga.pv{right:12px}
h1{margin-top:0;font-size:1.9rem}.cta{margin:18px 0 4px}.near{grid-template-columns:repeat(4,minmax(0,1fr))}
}
/* كارت «لو واتساب ما فتحش» — نفس شكله في styles.css */
.wa-fallback{position:fixed;inset:auto 0 0 0;z-index:200;display:none;padding:12px 12px calc(12px + env(safe-area-inset-bottom))}
.wa-fallback.show{display:block}
.wf-card{line-height:1.8;color:#f4f4f6;position:relative;max-width:460px;margin:0 auto;background:#15151a;border:1px solid rgba(34,197,94,.45);border-radius:18px;padding:18px 16px 14px;display:grid;gap:10px;text-align:center;box-shadow:0 -10px 40px rgba(0,0,0,.6)}
.wf-card b{font-size:1rem}.wf-card small{color:#9d9dab}
.wf-card .btn{font-family:inherit;line-height:inherit;display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 12px 22px; border-radius: 12px; font-weight: 700; font-size: .95rem; border: 1px solid transparent; transition: .2s ease;width:100%;justify-content:center}
.wf-card .btn-wa{background:#25d366;color:#06220f}
.wf-card .btn-ghost{border-color:rgba(255,255,255,.08);background:rgba(255,255,255,.03);color:#f4f4f6}
.wf-num{display:flex;align-items:center;flex-wrap:wrap;justify-content:space-between;gap:2px 10px;width:100%;padding:10px 14px;border-radius:12px;border:1px dashed rgba(255,255,255,.22);background:none;color:inherit;font:inherit;text-align:start;cursor:pointer}
.wf-num small{flex-basis:100%}
.wf-num b{font-size:1.25rem;font-weight:700;letter-spacing:.5px}
.wf-num span{padding:4px 12px;border-radius:999px;background:rgba(37,211,102,.14);color:#4ade80;font-size:.9rem;font-weight:800}
.wf-how strong{color:#f4f4f6;font-weight:700}
.wf-x{position:absolute;top:6px;inset-inline-end:10px;background:none;border:0;color:#9d9dab;font-size:1.5rem;cursor:pointer}
</style>
<!-- Google tag (gtag.js) -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-L2K180S13Q"></script>
<script>
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', 'G-L2K180S13Q');
</script>
</head><body>
<header class="top"><div>
  <a class="logo" href="/" aria-label="YJ MOTORCYCLES"><b>YJ</b><span>MOTORCYCLES</span></a>
  <a class="all" href="/bikes">كل البايكات <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></a>
</div></header>
<script>
/* الصورة كاملة من غير قص: لو شكلها بعيد عن شكل الإطار، حواليها خلفية ضبابية منها */
function fitP(i,c){var b=i.parentElement,r=i.naturalWidth/i.naturalHeight,k=b.clientWidth/b.clientHeight||.8;if(!r)return;var f=c?r>k*1.12:1-Math.min(r/k,k/r)>.08;if(f)b.style.setProperty("--ph",'url("'+i.src+'")');b.classList.add(f?"fit":"fill")}
/* صورة وقعت (زحمة على السيرفر): نجرّبها مرتين كمان قبل ما نشيلها */
function rt(i,near){var u=i.src;i.n=(i.n||0)+1;if(i.n<3&&u.indexOf("/api/photo?")>0)return setTimeout(function(){i.src=u},1200*i.n);if(!near){i.parentElement.remove();galN()}}
function galN(){var g=document.getElementById("gal"),n=document.getElementById("gn");if(!g||!n)return;var t=g.children.length,w=g.children[0]?g.children[0].offsetWidth+(parseFloat(getComputedStyle(g).columnGap)||0):1,x=Math.min(t,Math.round(Math.abs(g.scrollLeft)/w)+1);if(Math.abs(g.scrollLeft)+g.clientWidth>=g.scrollWidth-4)x=t;n.textContent=x+" / "+t;n.hidden=t<2}
</script>
<main>
  <div class="pg">
  <div class="galw"><div class="gal" id="gal">${gallery.map((p, i) => `<figure><img ${b.live && i > 1 ? "data-src" : "src"}="${esc(p)}" alt="${esc(name)} — صورة ${i + 1}"${i ? ' loading="lazy"' : ' fetchpriority="high"'} onload="fitP(this)" onerror="rt(this)" /></figure>`).join("")}</div>${gallery.length > 1 ? `<span class="gn" id="gn">1 / ${gallery.length}</span><button type="button" class="ga pv" id="gp" aria-label="الصورة اللي قبلها"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button><button type="button" class="ga nx" id="gx" aria-label="الصورة اللي بعدها"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>` : ""}</div>
  <div class="info">
  <h1>${esc(name)}</h1>
  <div class="price">${fmt(price)} <small>ألف جنيه</small>${old ? ` <s aria-label="كان ${fmt(old)} ألف">${fmt(old)}</s>` : ""}</div>
  <div class="chips">
    <span class="code">#${b.code}</span>
    ${report ? `<span class="insp"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg>مكشوف عليه${has(b.inspected) ? ` · <bdi dir="ltr">${esc(b.inspected)}</bdi>` : ""}</span>` : ""}
    ${b.ad ? `<span class="adb">كلّم صاحبه مباشرة</span>` : ""}
    ${lic ? `<span class="${lic[0]}">${lic[1]}</span>` : ""}
    ${b.needs ? `<span class="money">محتاج مصاريف: ${esc(b.needs)}</span>` : ""}
    ${b.status === "reserved" ? "<span>محجوز</span>" : b.status === "sold" ? "<span>اتباع</span>" : ""}
  </div>
  <div class="kv">
    ${cells.map(([k, v], i) => `<div${i === cells.length - 1 && cells.length % 2 ? ' class="w"' : ""}><small>${k}</small><b>${esc(v)}</b></div>`).join("")}
    ${has(b.license) ? `<div class="w"><small>الرخصة</small><b>${esc(b.license)}</b></div>` : ""}
    ${has(b.location) ? `<div class="w"><small>مكان المعاينة</small><b>${esc(b.location)}</b></div>` : ""}
  </div>
  ${b.ad ? `<div class="cta" id="cta"><div><b>${fmt(price)}</b> <small>ألف جنيه</small></div><button type="button" class="wa" id="rv">اظهر رقم صاحب البايك</button></div>
<script>
(function () {
  var btn = document.getElementById("rv"), code = ${Number(b.code)}, ttl = ${JSON.stringify(name).replace(/</g, "\\u003c")};
  btn.onclick = function () {
    btn.disabled = true; btn.textContent = "ثانية…";
    fetch("/api/ad?op=reveal", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: code }) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.ok || !/^01\\d{9}$/.test(j.phone)) throw new Error((j && j.error) || "x");
        var wa = "https://wa.me/" + j.wa + "?text=" + encodeURIComponent("السلام عليكم، شفت بايكك على موقع YJ — كود #" + code + " (" + ttl + "). لسه متاح؟");
        var box = document.createElement("div"); box.className = "nums";
        box.innerHTML = '<a class="w" target="_blank" rel="noopener">واتساب</a><a class="c">اتصال ' + j.phone + '</a>';
        box.children[0].href = wa; box.children[1].href = "tel:" + j.phone;
        btn.replaceWith(box);
      })
      .catch(function (e) { btn.disabled = false; btn.textContent = e.message && e.message !== "x" ? e.message : "جرّب تاني"; });
  };
})();
</script>` : `<div class="cta"><div><b>${fmt(price)}</b> <small>ألف جنيه</small></div><a class="wa" href="${esc(wa)}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.52 3.48A11.9 11.9 0 0 0 12.04 0C5.5 0 .2 5.3.2 11.84c0 2.08.54 4.12 1.58 5.92L0 24l6.4-1.68a11.8 11.8 0 0 0 5.64 1.44h.01c6.53 0 11.84-5.3 11.84-11.84 0-3.16-1.23-6.13-3.37-8.44zM12.05 21.6h-.01a9.8 9.8 0 0 1-5-1.37l-.36-.21-3.8 1 1.02-3.7-.24-.38a9.78 9.78 0 0 1-1.5-5.2c0-5.42 4.41-9.83 9.84-9.83 2.63 0 5.1 1.03 6.96 2.88a9.77 9.77 0 0 1 2.88 6.96c0 5.43-4.42 9.85-9.8 9.85zm5.39-7.36c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.79-1.47-1.76-1.64-2.05-.17-.3-.02-.46.13-.6.13-.14.3-.35.44-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.6-.91-2.2-.24-.57-.49-.5-.67-.5h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.08.15.2 2.1 3.2 5.08 4.49.71.3 1.27.49 1.7.63.72.23 1.37.2 1.88.12.57-.09 1.75-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35z"/></svg>اسأل عنه على واتساب</a></div>`}
  <h2>المميزات والعيوب</h2>
  <ul>${(b.features || []).map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
  ${report ? `<a class="rep" href="${esc(report)}" target="_blank" rel="noopener"><img src="${esc(report)}" alt="تقرير الفحص — كود ${b.code}" loading="lazy" /><span>تقرير الفحص — اضغط للتكبير</span></a>` : ""}
  ${b.ad && b.tiktok ? `<a class="tt" href="${esc(b.tiktok)}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.6 6.7a4.8 4.8 0 0 1-3.8-4.2V2h-3.4v13.7a2.9 2.9 0 1 1-2-2.8V9.4a6.3 6.3 0 1 0 5.4 6.3V8.7a8.2 8.2 0 0 0 4.8 1.5V6.8z"/></svg>شوف فيديو البايك على تيك توك</a>` : ""}
  </div></div>
  ${near.length ? `<section><h2>بايكات قريبة منه</h2><div class="near">${near.map((x) => `<a href="/b/${x.code}"><i><img src="${esc(nearImg(x))}" alt="${esc(nameOf(x))} — كود ${x.code}" loading="lazy" onload="fitP(this,1)" onerror="rt(this,1)" /></i><b>${esc(nameOf(x))}</b><span>${fmt(x.sale && Date.now() < Date.parse(x.sale.until) ? x.price - x.sale.off : x.price)}</span> <small>ألف جنيه</small></a>`).join("")}</div></section>` : ""}
  <a class="more" href="/bikes">شوف كل البايكات</a>
</main>
<nav class="tabbar" aria-label="التنقل">
  <a href="/"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/></svg>الرئيسية</a>
  <a href="/bikes" aria-current="page"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5.5" cy="16.5" r="3.5"/><circle cx="18.5" cy="16.5" r="3.5"/><path d="M5.5 16.5l4-6h6l3 6M9.5 10.5L12 16h3M14 7h3l1.5 3.5M7 9h3"/></svg>البايكات</a>
  <a href="/sell" class="tab-sell"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>بيع</a>
  <a href="/challenge"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5A3.5 3.5 0 0 0 8 10M16 6h3.5A3.5 3.5 0 0 1 16 10M12 13v4M8 20h8M9.5 17h5"/></svg>التحدي</a>
  <a href="/account"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11l9-7 9 7v9H3zM8 20v-6h8v6M8 17h8"/></svg>بايكي</a>
</nav>
<script>
/* الصور من التالتة وطالع بتتحمّل لما الزبون يقرّب منها */
(function(){var g=document.getElementById("gal");if(!g)return;var o=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){o.unobserve(e.target);e.target.src=e.target.dataset.src}})},{root:g,rootMargin:"0px 100%"});g.querySelectorAll("img[data-src]").forEach(function(i){o.observe(i)})})();
(function(){var g=document.getElementById("gal"),t;if(!g||!document.getElementById("gn"))return;g.addEventListener("scroll",function(){clearTimeout(t);t=setTimeout(galN,60)},{passive:true});
var go=function(d){g.scrollBy({left:-d*g.children[0].offsetWidth,behavior:"smooth"})};document.getElementById("gx").onclick=function(){go(1)};document.getElementById("gp").onclick=function(){go(-1)}})();
</script>
<script src="/send-wa.js"></script>
<script src="/champ.js" defer></script>
<script src="/clicks.js" defer></script>
</body></html>`);
};
