// /api/photo?p=<page>&n=<1..8> → صورة بايك من Notion (للبايكات المنشورة بس).
// لينكات Notion بتنتهي بعد ساعة، فبنجيب الصورة ونرجّعها بكاش طويل على الـ CDN (Notion بيتسأل مرة لكل صورة).
const { notion, dataSourceId, P, SITE } = require("./_lib/notion");

const MAX = 6 * 1024 * 1024;
const norm = (id) => String(id || "").replace(/-/g, "").toLowerCase();

module.exports = async (req, res) => {
  const q = req.query || {};
  const p = String(q.p || "");
  const n = parseInt(String(q.n || ""), 10);
  const notFound = (code = 404) => { res.statusCode = code; res.setHeader("Cache-Control", "public, max-age=0, s-maxage=60"); return res.end(); };
  if (!/^[0-9a-f]{32}$/i.test(p) || !(n >= 1 && n <= 8)) return notFound(400);
  try {
    const [page, ds] = await Promise.all([notion(`/pages/${p}`, "GET", null, { timeout: 6000, retries: 1 }), dataSourceId()]);
    // لازم تكون صفحة من الـ CRM، ومنشورة، ومش مؤرشفة
    const parentDs = page.parent && (page.parent.data_source_id || page.parent.database_id);
    if (norm(parentDs) !== norm(ds) && norm(page.parent && page.parent.data_source_id) !== norm(ds)) return notFound();
    const pr = page.properties || {};
    if (!(pr[P.site] && pr[P.site].select && pr[P.site].select.name === SITE.live)) return notFound();
    if (pr[P.archived] && pr[P.archived].checkbox) return notFound();
    const files = ((pr[P.photos] && pr[P.photos].files) || []).filter((f) => f && (f.file || f.external));
    const f = files[n - 1];
    if (!f) return notFound();
    const url = (f.file && f.file.url) || (f.external && f.external.url);
    const testBase = process.env.NOTION_API_BASE && /^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(url || ""); // للتجربة المحلية بس
    if (!/^https:\/\//.test(url || "") && !testBase) return notFound();
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 10000);
    const r = await fetch(url, { signal: ctl.signal });
    clearTimeout(t);
    if (!r.ok) return notFound(502);
    const type = String(r.headers.get("content-type") || "").split(";")[0];
    if (!/^image\/(jpeg|png|webp|gif|avif)$/.test(type)) return notFound(415);
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > MAX) return notFound(413);
    res.setHeader("Content-Type", type);
    res.setHeader("Content-Length", String(buf.length));
    res.setHeader("Cache-Control", "public, max-age=86400, s-maxage=31536000, immutable");
    return res.end(buf);
  } catch (e) {
    console.error("[photo] error", e.message);
    res.statusCode = e.status === 404 ? 404 : 502;
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=15");
    return res.end();
  }
};
