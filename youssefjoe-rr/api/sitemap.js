// /sitemap.xml → كل صفحات /b/{code} للبايكات المتاحة + الصفحات الثابتة
// البيانات من bikes.js بنفس طريقة api/b.js.
const SITE = "https://youssefjoe-rr.vercel.app"; // ← لما تجيب دومين غيّره هنا بس
const PAGES = ["/", "/bikes", "/value", "/parts", "/sell", "/terms", "/privacy"];

module.exports = async (req, res) => {
  const host = req.headers["x-forwarded-host"] || req.headers.host || "youssefjoe-rr.vercel.app";
  const origin = `https://${host}`;
  let bikes = [];
  try {
    const src = await (await fetch(`${origin}/bikes.js`)).text();
    bikes = new Function(`${src}\n;return BIKES;`)();
  } catch (e) { /* static pages only */ }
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
