// «إعلان 200»: صاحب البايك بيعرضه بنفسه ورقمه بيظهر للمشترين.
//   POST /api/ad?op=reveal { code } → رقم صاحب الإعلان + بنسجّل «واحد كلّمه» (نفس الشخص في نفس اليوم = مرة واحدة)
//   GET  /api/ad?op=stats (x-admin-key) → الإعلانات: مستنية تأكيد التحويل والنشر + المنشورة وعدد اللي كلموا كل واحد
// بنعدّ الضغطات على «اظهر الرقم» — مش المكالمات اللي تمت فعلًا.
// مفيش أي بيانات شخصية بتتخزن عن المشتري: بس hash للزيارة (مش ممكن يترجع لـ IP).
const crypto = require("crypto");
const supa = require("./_lib/supa");
const { countBike } = require("./_lib/events");
const { notion, dataSourceId, plain, P, SITE, KIND } = require("./_lib/notion");
const { getLive, phoneOf, normPhone } = require("./_lib/live");
const { amountOf } = require("./_lib/sales");
const { hasVideo } = require("./_lib/ad-price");

const ALLOWED_ORIGINS = ["https://www.yj-motor.space"];
const PREVIEW_ORIGIN = /^https:\/\/youssefjoe-rr-[a-z0-9-]+-yyjj2054-6316s-projects\.vercel\.app$/;

const send = (res, code, body) => { res.statusCode = code; res.setHeader("Content-Type", "application/json; charset=utf-8"); res.setHeader("Cache-Control", "no-store"); res.setHeader("X-Robots-Tag", "noindex"); res.end(JSON.stringify(body)); };
const fail = (res, code, msg, extra) => send(res, code, { ok: false, error: msg, ...(extra || {}) });
const ipOf = (req) => String((req.headers["x-forwarded-for"] || "").split(",")[0] || req.socket?.remoteAddress || "?").trim();
const hits = new Map();
function throttled(key, limit, windowMs) {
  const now = Date.now();
  const a = (hits.get(key) || []).filter((t) => now - t < windowMs);
  a.push(now); hits.set(key, a);
  if (hits.size > 5000) hits.clear();
  return a.length > limit;
}
function originOk(req) {
  const h = req.headers || {};
  let o = h.origin;
  if (!o && h.referer) { try { o = new URL(h.referer).origin; } catch (e) { o = ""; } }
  if (process.env.SELL_ALLOW_ORIGIN && o === process.env.SELL_ALLOW_ORIGIN) return true; // تجربة محلية بس
  return !!o && (ALLOWED_ORIGINS.includes(o) || PREVIEW_ORIGIN.test(o));
}
function readBody(req) {
  let b = req.body;
  if (typeof b === "string") { try { b = JSON.parse(b); } catch (e) { b = null; } }
  return b && typeof b === "object" ? b : {};
}
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Cairo" });
const visitorOf = (req, day) => crypto.createHash("sha256")
  .update([ipOf(req), String(req.headers["user-agent"] || "").slice(0, 200), day, process.env.ADMIN_KEY || "yj"].join("|"))
  .digest("hex").slice(0, 32);

// ---------- أدمن ----------
const fails = new Map();
function keyOk(given) {
  const a = crypto.createHash("sha256").update(String(given || "")).digest();
  const b = crypto.createHash("sha256").update(String(process.env.ADMIN_KEY || "")).digest();
  return crypto.timingSafeEqual(a, b);
}
const sel = (pr, k) => (pr[k] && pr[k].select && pr[k].select.name) || "";

async function adRows() {
  const ds = await dataSourceId();
  const out = [];
  let cursor = null;
  do {
    const r = await notion(`/data_sources/${ds}/query`, "POST", {
      filter: { property: P.kind, select: { equals: KIND.ad } },
      sorts: [{ timestamp: "created_time", direction: "descending" }],
      page_size: 100, ...(cursor ? { start_cursor: cursor } : {}),
    }, { timeout: 8000 });
    (r.results || []).forEach((pg) => {
      const pr = pg.properties || {};
      let pub = null; try { pub = JSON.parse(plain(pr[P.siteData] && pr[P.siteData].rich_text)); } catch (e) { pub = null; }
      out.push({
        code: pr[P.code] && pr[P.code].unique_id && pr[P.code].unique_id.number,
        title: plain(pr[P.title] && pr[P.title].title),
        price: Number(plain(pr[P.sitePrice] && pr[P.sitePrice].rich_text)) || (pub && pub.price) || 0,
        site: sel(pr, P.site), status: sel(pr, P.status), archived: !!(pr[P.archived] && pr[P.archived].checkbox),
        phone: normPhone(pr[P.phone] && pr[P.phone].phone_number),
        txn: plain(pr[P.txn] && pr[P.txn].rich_text),
        tiktok: (pr[P.tiktok] && pr[P.tiktok].url) || "",
        paid: amountOf(pg), video: hasVideo(plain(pr[P.notes] && pr[P.notes].rich_text)),
        created: pg.created_time,
        url: pg.url,
      });
    });
    cursor = r.has_more ? r.next_cursor : null;
  } while (cursor && out.length < 500);
  return out;
}

module.exports = async (req, res) => {
  if (req.method === "OPTIONS") { res.statusCode = 204; return res.end(); }
  const op = String((req.query && req.query.op) || "");

  if (op === "reveal" && req.method === "POST") {
    if (!originOk(req)) return fail(res, 403, "مش مسموح.");
    if (throttled("r:" + ipOf(req), 40, 60 * 60 * 1000)) return fail(res, 429, "محاولات كتير — استنى شوية وجرّب تاني.");
    const code = Number(readBody(req).code);
    if (!Number.isInteger(code) || code <= 0) return fail(res, 400, "كود البايك غلط.");
    let list = [];
    try { list = await getLive(); } catch (e) { list = []; }
    let b = list.find((x) => x.code === code);
    if (!b) { try { list = await getLive({ fresh: true }); b = list.find((x) => x.code === code); } catch (e) { /* ignore */ } }
    const phone = b && b.ad ? phoneOf(code) : "";
    if (!phone) return fail(res, 404, "الإعلان ده مش متاح دلوقتي.");
    // العدّ مايوقفش المشتري: لو Supabase مش متاح بنرجّع الرقم برضه
    const press = countBike(code, "reveal"); // كل ضغطة (جدول /stats) — وad_contacts تحت بيعدّ الشخص مرة واحدة في اليوم
    if (supa.ready()) {
      const day = today();
      try {
        await supa.rest("ad_contacts?on_conflict=code,day,visitor", { method: "POST", headers: { Prefer: "resolution=ignore-duplicates,return=minimal" }, body: { code, day, visitor: visitorOf(req, day) } });
      } catch (e) { console.warn("[ad] count", e.status, e.message); }
    }
    await press;
    return send(res, 200, { ok: true, phone, wa: "20" + phone.slice(1) });
  }

  if (op === "stats" && req.method === "GET") {
    if (String(process.env.ADMIN_KEY || "").length < 16) return fail(res, 503, "ADMIN_KEY مش متظبط في Vercel.");
    const ip = ipOf(req);
    const n = (fails.get(ip) || []).filter((t) => Date.now() - t < 15 * 60 * 1000);
    if (n.length >= 10) return fail(res, 429, "محاولات غلط كتير — استنى ربع ساعة.");
    if (!keyOk(req.headers["x-admin-key"])) { n.push(Date.now()); fails.set(ip, n); return fail(res, 401, "المفتاح غلط.", { code: "bad_key" }); }
    let ads;
    try { ads = await adRows(); } catch (e) {
      console.error("[ad] notion", e.message);
      if (/property|validation/i.test(String((e.detail && e.detail.code) || "") + e.message)) return fail(res, 503, "عمود «نوع العرض» لسه مش موجود في نوشن.", { code: "not_configured" });
      return fail(res, 502, "مقدرناش نقرا نوشن — جرّب تاني.");
    }
    const counts = new Map();
    let countsOk = true;
    if (supa.ready()) {
      try {
        const since = new Date(Date.now() - 6 * 864e5).toLocaleDateString("en-CA", { timeZone: "Africa/Cairo" });
        const rows = await supa.rest("ad_contacts?select=code,day&limit=50000");
        (rows || []).forEach((r) => { const c = counts.get(r.code) || { total: 0, week: 0, today: 0 }; c.total++; if (r.day >= since) c.week++; if (r.day === today()) c.today++; counts.set(r.code, c); });
      } catch (e) { countsOk = false; console.warn("[ad] counts", e.status, e.message); }
    } else countsOk = false;
    return send(res, 200, { ok: true, countsOk, ads: ads.map((a) => ({ ...a, contacts: counts.get(a.code) || { total: 0, week: 0, today: 0 } })) });
  }

  return fail(res, 400, "طلب مش معروف.");
};
