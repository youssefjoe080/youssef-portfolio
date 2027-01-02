// /live.js → البايكات اللايف من Notion (فورم «بيع بايكك») كسكريبت بيتضاف لـ BIKES في المتصفح.
// الكاش: الـ CDN بيحتفظ بالنسخة 30 ثانية (+60 ثانية stale وهو بيجدد) — يعني أي بايك جديد يظهر في حوالي دقيقة،
// و Notion بيتسأل مرة كل ~30 ثانية بالكتير مهما كان عدد الزوار.
const { getLive, peek } = require("./_lib/live");
let STATIC_CODES = new Set();
try { STATIC_CODES = new Set(require("../bikes.js").BIKES.map((b) => b.code)); } catch (e) { /* bikes.js مش متاح — مش مشكلة */ }

module.exports = async (req, res) => {
  let list = [];
  let ok = true;
  // الصفحات مستنية السكريبت ده — فمنستناش Notion أكتر من 2.5 ثانية (لو اتأخر: الثابت بس، والكاش يتجدد بعدها)
  try {
    const got = await Promise.race([getLive(), new Promise((r) => setTimeout(() => r(null), 2500))]);
    if (got === null) ok = false;
    list = (got || peek() || []).filter((b) => !STATIC_CODES.has(b.code));
  } catch (e) { ok = false; }
  // JSON.stringify آمن جوه JS؛ وبنهرّب < عشان مفيش </script> يكسر أي صفحة
  const json = JSON.stringify(list).replace(/</g, "\\u003c").replace(/[\u2028\u2029]/g, (c) => (c === "\u2028" ? "\\u2028" : "\\u2029"));
  res.setHeader("Content-Type", "application/javascript; charset=utf-8");
  // المتصفح: يسأل كل مرة (من غير stale) — الـ CDN بتاع Vercel: نسخة 30 ثانية + 60 ثانية stale وهو بيجدد
  res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
  res.setHeader("Vercel-CDN-Cache-Control", ok ? "max-age=30, stale-while-revalidate=60" : "max-age=10");
  res.end(`/* YJ live bikes — ${list.length} */
(function () {
  var L = ${json};
  if (typeof BIKES === "undefined" || !Array.isArray(BIKES)) return;
  var have = {};
  BIKES.forEach(function (b) { have[b.code] = 1; });
  L.forEach(function (b) { if (!have[b.code]) BIKES.push(b); });
})();
`);
};
