// صفحة إعلان لبايك واحد: /b/429 → صفحة كاملة بالمحتوى (من غير تحويل) + Open Graph
// (عشان واتساب وفيسبوك يعرضوا معاينة) + JSON-LD Product (عشان جوجل).
const SITE = "https://www.yj-motor.space";
const WHATSAPP = "201041322971";                  // نفس رقم app.js

const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = (n) => Number(n).toLocaleString("en-US");
// البايكات اللايف (فورم «بيع بايكك» → Notion)
const { getLive } = require("./_lib/live");
let STATIC = null;
try { STATIC = require("../bikes.js").BIKES; } catch (e) { STATIC = null; }
const MAX_STATIC = STATIC ? Math.max(0, ...STATIC.map((x) => x.code)) : 0;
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
  let b = null, photoCount = 0;
  try {
    let list = STATIC;
    if (!list) { const src = await (await fetch(`${origin}/bikes.js`)).text(); list = new Function(`${src}\n;return BIKES;`)(); }
    b = list.find((x) => x.code === code) || null;
  } catch (e) { /* fall back to the bikes page */ }
  if (!b && code > 0) {
    // بايك نازل من الفورم؟ — ولو كود جديد لسه ما ظهرش في الكاش نسأل Notion تاني (بحد أقصى مرة كل 5 ثواني)
    try {
      const within = (pr) => Promise.race([pr, new Promise((r) => setTimeout(() => r([]), 4000))]);
      let live = await within(getLive());
      b = live.find((x) => x.code === code) || null;
      if (!b && code > MAX_STATIC) { live = await within(getLive({ fresh: true })); b = live.find((x) => x.code === code) || null; }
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
  const name = `${b.brand} ${b.model} ${b.year || ""}`.trim();
  const title = `${name} — ${fmt(price)} ألف ج.م`;
  const url = `${SITE}/b/${b.code}`;
  const has = (v) => v && v !== "—";
  const desc = [has(b.km) ? `عداد ${b.km}` : "", has(b.location) ? `📍 ${b.location}` : "", has(b.license) ? b.license : "", `كود #${b.code}`]
    .filter(Boolean).join(" · ");
  const n = Math.min(photoCount || 5, 5);
  const photos = b.live && Array.isArray(b.photos) && b.photos.length
    ? b.photos.slice(0, 8).map((p) => `${origin}${p}`)
    : Array.from({ length: n }, (_, i) => `${SITE}/images/bikes/${b.code}-${i + 1}.jpg`);
  const msg = `السلام عليكم، عايز أستفسر عن بايك كود ${b.code} — ${b.brand} ${b.model} ${b.year || ""}`;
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
  const row = (k, v) => (has(v) ? `<div><small>${k}</small><b>${esc(v)}</b></div>` : "");

  res.end(`<!DOCTYPE html>
<html lang="ar" dir="rtl"><head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
<title>${esc(title)} | YJ</title>
<meta name="description" content="${esc(desc)}" />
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
<link rel="preload" href="/fonts/cairo-arabic.woff2" as="font" type="font/woff2" crossorigin />
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>
<style>
@font-face { font-family: "Cairo"; font-style: normal; font-weight: 200 1000; font-display: swap; src: url("/fonts/cairo-arabic.woff2") format("woff2"); unicode-range: U+0600-06FF, U+0750-077F, U+0870-0891, U+0897-08E1, U+08E3-08FF, U+200C-200E, U+2010-2011, U+204F, U+2E41, U+FB50-FDFF, U+FE70-FE74, U+FE76-FEFC, U+102E0-102FB, U+10E60-10E7E, U+10EC2-10EC7, U+10EC9-10EEE, U+10EF0-10EFF, U+1EE00-1EE03, U+1EE05-1EE1F, U+1EE21-1EE22, U+1EE24, U+1EE27, U+1EE29-1EE32, U+1EE34-1EE37, U+1EE39, U+1EE3B, U+1EE42, U+1EE47, U+1EE49, U+1EE4B, U+1EE4D-1EE4F, U+1EE51-1EE52, U+1EE54, U+1EE57, U+1EE59, U+1EE5B, U+1EE5D, U+1EE5F, U+1EE61-1EE62, U+1EE64, U+1EE67-1EE6A, U+1EE6C-1EE72, U+1EE74-1EE77, U+1EE79-1EE7C, U+1EE7E, U+1EE80-1EE89, U+1EE8B-1EE9B, U+1EEA1-1EEA3, U+1EEA5-1EEA9, U+1EEAB-1EEBB, U+1EEF0-1EEF1; }
@font-face { font-family: "Cairo"; font-style: normal; font-weight: 200 1000; font-display: swap; src: url("/fonts/cairo-latin-ext.woff2") format("woff2"); unicode-range: U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF; }
@font-face { font-family: "Cairo"; font-style: normal; font-weight: 200 1000; font-display: swap; src: url("/fonts/cairo-latin.woff2") format("woff2"); unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD; }
*{box-sizing:border-box;margin:0}
body{background:#0a0a0c;color:#f5f5f7;font-family:Cairo,system-ui,sans-serif;line-height:1.6;padding-bottom:calc(84px + env(safe-area-inset-bottom))}
a{color:inherit;text-decoration:none}
.top{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;border-bottom:1px solid rgba(255,255,255,.08);position:sticky;top:0;background:rgba(10,10,12,.9);backdrop-filter:blur(12px);z-index:5}
.logo{display:inline-flex;align-items:center;gap:8px;direction:ltr}
.logo b{display:inline-grid;place-items:center;height:32px;padding:0 9px;background:#e11d2e;color:#fff;border-radius:9px;transform:skewX(-12deg);font-style:italic;font-weight:900}
.logo span{color:#9d9dab;font-size:.6rem;font-weight:700;letter-spacing:2.5px}
.all{font-size:.88rem;font-weight:700;color:#9d9dab}
main{max-width:760px;margin:0 auto;padding:16px}
.gal{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;margin:0 -16px;padding:0 16px 6px;scrollbar-width:none}
.gal::-webkit-scrollbar{display:none}
.gal img{flex:0 0 82%;max-width:420px;aspect-ratio:4/5;object-fit:cover;border-radius:16px;background:#0f0f13;scroll-snap-align:center}
.code{display:inline-block;margin-top:16px;direction:ltr;font-size:.8rem;font-weight:700;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:8px;padding:2px 9px}
h1{font-size:1.7rem;font-weight:900;direction:ltr;text-align:right;line-height:1.3;margin:8px 0 4px}
.price{font-size:2rem;font-weight:900}.price small{font-size:.9rem;color:#9d9dab;font-weight:600}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}
.chips span{font-size:.8rem;border-radius:8px;padding:2px 9px;border:1px solid rgba(255,255,255,.1);color:#9d9dab}
.ok{color:#4ade80!important;border-color:rgba(34,197,94,.35)!important}.warn{color:#f87171!important;border-color:rgba(225,29,46,.4)!important}.neutral{color:#b4b4c0!important}.money{color:#facc15!important;border-color:rgba(234,179,8,.4)!important}
.kv{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:14px 0}
.kv div{background:#16161b;border:1px solid rgba(255,255,255,.08);border-radius:10px;padding:8px 12px}
.kv div.w{grid-column:1/-1}
.kv small{display:block;color:#9d9dab;font-size:.875rem}
h2{font-size:1.1rem;font-weight:900;margin:18px 0 8px}
ul{list-style:none;padding:0;display:grid;gap:6px}
li{display:flex;gap:8px}li::before{content:"✓";color:#22c55e;font-weight:900}
.chips .insp{display:inline-flex;align-items:center;gap:5px;color:#4ade80;background:rgba(6,40,20,.82);border-color:rgba(74,222,128,.45);font-weight:800}
.insp svg{width:14px;height:14px}
.rep{display:block;margin-top:18px;border:1px solid rgba(255,255,255,.08);border-radius:12px;overflow:hidden;background:#111115}
.rep img{display:block;width:100%;height:auto}
.rep span{display:block;padding:6px 10px;font-size:.875rem;color:#9d9dab}
.chips .adb{color:#fcd34d;border-color:rgba(240,180,41,.45);font-weight:800}
.tt{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:16px;padding:12px;border:1px solid rgba(255,255,255,.14);border-radius:12px;font-weight:700}.tt svg{width:18px;height:18px}
.cta button.wa{border:0;font:inherit;cursor:pointer}.cta .nums{flex:1;max-width:320px;display:flex;gap:8px}.cta .nums a{flex:1;text-align:center;border-radius:12px;padding:12px 8px;font-weight:800}.cta .nums .w{background:#25d366;color:#06220f}.cta .nums .c{background:#fff;color:#0a0a0c}
.more{display:block;text-align:center;margin:22px 0 8px;padding:12px;border:1px solid rgba(255,255,255,.14);border-radius:12px;font-weight:700}
.cta{position:fixed;left:0;right:0;bottom:0;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 16px calc(10px + env(safe-area-inset-bottom));background:rgba(12,12,15,.96);border-top:1px solid rgba(255,255,255,.08)}
.cta b{font-size:1.3rem;font-weight:900;white-space:nowrap}.cta small{color:#9d9dab;font-size:.875rem}
.wa{flex:1;max-width:320px;text-align:center;background:#25d366;color:#06220f;font-weight:800;border-radius:12px;padding:12px 10px}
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
.wf-num b{font-size:1.25rem;font-weight:900;letter-spacing:.5px}
.wf-num span{padding:4px 12px;border-radius:999px;background:rgba(37,211,102,.14);color:#4ade80;font-size:.9rem;font-weight:800}
.wf-how strong{color:#f4f4f6;font-weight:900}
.wf-x{position:absolute;top:6px;inset-inline-end:10px;background:none;border:0;color:#9d9dab;font-size:1.5rem;cursor:pointer}
</style>
</head><body>
<header class="top">
  <a class="logo" href="${SITE}/"><b>YJ</b><span>MOTORCYCLES</span></a>
  <a class="all" href="${SITE}/bikes">شوف كل البايكات ←</a>
</header>
<main>
  <div class="gal">${photos.map((p, i) => `<img src="${esc(p)}" alt="${esc(name)} — صورة ${i + 1}" width="480" height="600"${i ? ' loading="lazy"' : ""} onerror="this.remove()" />`).join("")}</div>
  <span class="code">#${b.code}</span>
  <h1>${esc(name)}</h1>
  <div class="price">${fmt(price)} <small>ألف ج.م</small></div>
  <div class="chips">
    ${report ? `<span class="insp"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg>مكشوف عليه${has(b.inspected) ? ` · <bdi dir="ltr">${esc(b.inspected)}</bdi>` : ""}</span>` : ""}
    ${b.ad ? `<span class="adb">كلّم صاحبه مباشرة</span>` : ""}
    ${lic ? `<span class="${lic[0]}">${lic[1]}</span>` : ""}
    ${b.needs ? `<span class="money">محتاج مصاريف: ${esc(b.needs)}</span>` : ""}
    ${b.status === "reserved" ? "<span>محجوز</span>" : b.status === "sold" ? "<span>اتباع</span>" : ""}
  </div>
  <div class="kv">
    ${row("الموديل", b.year)}${row("السعة", b.cc ? b.cc + "cc" : "")}${row("العداد", b.km)}${row("النوع", TYPES[b.type])}
    ${has(b.license) ? `<div class="w"><small>الرخصة</small><b>${esc(b.license)}</b></div>` : ""}
    ${has(b.location) ? `<div class="w"><small>مكان المعاينة</small><b>${esc(b.location)}</b></div>` : ""}
  </div>
  <h2>المميزات والعيوب</h2>
  <ul>${(b.features || []).map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
  ${report ? `<a class="rep" href="${esc(report)}" target="_blank" rel="noopener"><img src="${esc(report)}" alt="تقرير الفحص — كود ${b.code}" loading="lazy" /><span>تقرير الفحص — اضغط للتكبير</span></a>` : ""}
  ${b.ad && b.tiktok ? `<a class="tt" href="${esc(b.tiktok)}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.6 6.7a4.8 4.8 0 0 1-3.8-4.2V2h-3.4v13.7a2.9 2.9 0 1 1-2-2.8V9.4a6.3 6.3 0 1 0 5.4 6.3V8.7a8.2 8.2 0 0 0 4.8 1.5V6.8z"/></svg>شوف فيديو البايك على تيك توك</a>` : ""}
  <a class="more" href="${SITE}/bikes">شوف كل البايكات</a>
</main>
${b.ad ? `<div class="cta" id="cta"><div><b>${fmt(price)}</b> <small>ألف ج.م</small></div><button type="button" class="wa" id="rv">اظهر رقم صاحب البايك</button></div>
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
</script>` : `<div class="cta"><div><b>${fmt(price)}</b> <small>ألف ج.م</small></div><a class="wa" href="${esc(wa)}" target="_blank" rel="noopener">اسأل عن البايك ده على واتساب</a></div>`}
<script src="/send-wa.js"></script>
<script src="/clicks.js" defer></script>
</body></html>`);
};
