// /sitemap.xml → كل صفحات /b/{code} للبايكات المتاحة + الصفحات الثابتة
// البيانات من bikes.js بنفس طريقة api/b.js.
const SITE = "https://youssefjoe-rr.vercel.app"; // ← لما تجيب دومين غيّره هنا بس
const PAGES = ["/", "/bikes", "/value", "/parts", "/sell", "/subscribe", "/mechanics", "/terms", "/privacy"];

module.exports = async (req, res) => {
  const host = req.headers["x-forwarded-host"] || req.headers.host || "youssefjoe-rr.vercel.app";
  const origin = `https://${host}`;
  let bikes = [];
  try { bikes = [...require("../bikes.js").BIKES]; } catch (e) {
    try {
      const src = await (await fetch(`${origin}/bikes.js`)).text();
      bikes = new Function(`${src}\n;return BIKES;`)();
    } catch (e2) { /* static pages only */ }
  }
  try {
    // + البايكات اللايف (فورم «بيع بايكك»)
    const { getLive } = require("./_lib/live");
    const have = new Set(bikes.map((b) => b.code));
    const live = await Promise.race([getLive(), new Promise((r) => setTimeout(() => r([]), 4000))]);
    live.forEach((b) => { if (!have.has(b.code)) bikes.push(b); });
  } catch (e) { /* Notion مش متاح — الثابت بس */ }
  const urls = [
    ...PAGES.map((p) => `${SITE}${p}`),
    ...bikes.filter((b) => b.status === "available").map((b) => `${SITE}/b/${b.code}`),
  ];
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=3600");
  res.end(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u}</loc></url>`).join("\n")}
</urlset>
`);
};
