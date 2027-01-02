// /api/photo?p=<page>&n=<1..8>&v=<نسخة> → صورة بايك من Notion (للبايكات المنشورة بس).
// لينكات Notion بتنتهي بعد ساعة، فبنجيب الصورة ونرجّعها بكاش طويل على الـ CDN (Notion بيتسأل مرة لكل الصور — شوف photoUrl في live.js).
const { notion, dataSourceId, P, SITE } = require("./_lib/notion");
const { photoUrl } = require("./_lib/live");

const MAX = 6 * 1024 * 1024;
const norm = (id) => String(id || "").replace(/-/g, "").toLowerCase();
const testBase = (url) => process.env.NOTION_API_BASE && /^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(url || ""); // للتجربة المحلية بس

// لينك الصورة من صفحة البايك لوحدها — الاحتياطي لو القايمة مش جاية أو اللينك قديم. null = الصورة مش متاحة
async function fromPage(p, n) {
  const [page, ds] = await Promise.all([notion(`/pages/${p}`, "GET", null, { timeout: 6000, retries: 2 }), dataSourceId()]);
  // لازم تكون صفحة من الـ CRM، ومنشورة، ومش مؤرشفة
  const parentDs = page.parent && (page.parent.data_source_id || page.parent.database_id);
  if (norm(parentDs) !== norm(ds) && norm(page.parent && page.parent.data_source_id) !== norm(ds)) return null;
  const pr = page.properties || {};
  if (!(pr[P.site] && pr[P.site].select && pr[P.site].select.name === SITE.live)) return null;
  if (pr[P.archived] && pr[P.archived].checkbox) return null;
  const f = ((pr[P.photos] && pr[P.photos].files) || []).filter((x) => x && (x.file || x.external))[n - 1];
  return (f && ((f.file && f.file.url) || (f.external && f.external.url))) || null;
}
// تنزيل الصورة، ولو النت قطع بنجرّب مرة كمان
async function download(url) {
  for (let again = false; ; again = true) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (r.ok || r.status < 500 || again) return r;
    } catch (e) { if (again) throw e; }
    await new Promise((ok) => setTimeout(ok, 300));
  }
}

module.exports = async (req, res) => {
  const q = req.query || {};
  const p = String(q.p || "").toLowerCase();
  const n = parseInt(String(q.n || ""), 10);
  const v = /^[0-9a-z]{1,12}$/.test(String(q.v || "")) ? String(q.v) : "";
  const notFound = (code = 404) => { res.statusCode = code; res.setHeader("Cache-Control", "public, max-age=0, s-maxage=60"); return res.end(); };
  // عطل مؤقت: من غير كاش خالص، علشان المحاولة التانية من المتصفح تنجح
  const failed = () => { res.statusCode = 502; res.setHeader("Cache-Control", "no-store"); return res.end(); };
  if (!/^[0-9a-f]{32}$/.test(p) || !(n >= 1 && n <= 8)) return notFound(400);
  try {
    let url = await photoUrl(p, n, v);
    const listed = !!url;
    if (!url) url = await fromPage(p, n);
    if (!/^https:\/\//.test(url || "") && !testBase(url)) return notFound();
    let r = await download(url);
    if (listed && r.status === 403) { url = await fromPage(p, n); if (!url) return notFound(); r = await download(url); } // لينك Notion مات بدري
    if (!r.ok) return failed();
    const type = String(r.headers.get("content-type") || "").split(";")[0];
    if (!/^image\/(jpeg|png|webp|gif|avif)$/.test(type)) return notFound(415);
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > MAX) return notFound(413);
    res.setHeader("Content-Type", type);
    res.setHeader("Content-Length", String(buf.length));
    // اللينك فيه نسخة الصور (v)، فالمتصفح يحتفظ بالصورة 30 يوم والـ CDN سنة
    res.setHeader("Cache-Control", "public, max-age=2592000, s-maxage=31536000, immutable");
    return res.end(buf);
  } catch (e) {
    console.error("[photo] error", e.message);
    return e.status === 404 ? notFound() : failed();
  }
};
