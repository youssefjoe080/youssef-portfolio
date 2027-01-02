// البايكات اللي نازلة من فورم «بيع بايكك» — بتتقرا من Notion CRM (اللي «الموقع» = منشور).
// كاش في الذاكرة ~25 ثانية + كاش الـ CDN في /live.js — يعني Notion مش بيتضرب مع كل زيارة.
const { notion, dataSourceId, plain, P, SITE, KIND, DEFAULT_DS } = require("./notion");
const { sanitizePublic } = require("./listing");
const { recordSales } = require("./sales");

const TTL = 25 * 1000;
let cache = { at: 0, list: null, promise: null, lastForce: 0, phones: new Map() };
// رقم صاحب «إعلان 200» — للسيرفر بس (/api/ad بيدّيه للي بيدوس «اظهر الرقم»). مش بيطلع في /live.js ولا في أي صفحة
const normPhone = (s) => { let d = String(s || "").replace(/\D/g, ""); if (d.startsWith("20") && d.length === 12) d = "0" + d.slice(2); return /^01[0125]\d{8}$/.test(d) ? d : ""; };
const TIKTOK_RE = /^https:\/\/(www\.|vm\.|vt\.|m\.)?tiktok\.com\/[^\s"'<>]{1,280}$/i;

const SOLD = new Set(["قفلت (بيع)", "نفذ من المخزون", "قفلت (رفض)"]);
const hash = (s) => { let h = 5381; for (const ch of String(s)) h = ((h * 33) ^ ch.charCodeAt(0)) >>> 0; return h.toString(36); };
const pageKey = (id) => String(id).replace(/-/g, "");
const MAX_PHOTOS = 8;
const photoFiles = (pr) => ((pr[P.photos] && pr[P.photos].files) || []).filter((f) => f && (f.file || f.external));
const photosVer = (files) => hash(files.map((f) => f.name || "").join("|") + files.length); // رقم نسخة الصور في اللينك (v)

function toBike(page, phones) {
  const pr = page.properties || {};
  const code = pr[P.code] && pr[P.code].unique_id && pr[P.code].unique_id.number;
  if (!code) return null;
  const site = pr[P.site] && pr[P.site].select && pr[P.site].select.name;
  if (site !== SITE.live) return null;
  if (pr[P.archived] && pr[P.archived].checkbox) return null;
  if (pr[P.kind] && pr[P.kind].select && pr[P.kind].select.name === KIND.challenge) return null; // بايك في التحدي، مش معروض للبيع
  const st = pr[P.status] && pr[P.status].select && pr[P.status].select.name;
  if (st && SOLD.has(st)) return null;
  let data = null;
  try { data = sanitizePublic(JSON.parse(plain(pr[P.siteData] && pr[P.siteData].rich_text))); } catch (e) { data = null; }
  if (!data) return null;
  // السعر من عمود «سعر البيع» لو اتغيّر في نوشن (رقم بالألف)
  const override = Number(String(plain(pr[P.sitePrice] && pr[P.sitePrice].rich_text)).replace(/[^\d.]/g, ""));
  if (override > 0 && override < 10000) data.price = Math.round(override);
  const files = photoFiles(pr);
  if (!files.length) return null; // من غير صور مبيتنشرش
  const v = photosVer(files);
  const photos = files.slice(0, MAX_PHOTOS).map((_, i) => `/api/photo?p=${pageKey(page.id)}&n=${i + 1}&v=${v}`);
  const kind = pr[P.kind] && pr[P.kind].select && pr[P.kind].select.name;
  if (kind === KIND.ad) {
    const phone = normPhone(pr[P.phone] && pr[P.phone].phone_number);
    if (!phone) return null; // إعلان من غير رقم مالوش لازمة
    if (phones) phones.set(code, phone);
    const tk = String((pr[P.tiktok] && pr[P.tiktok].url) || "").trim();
    return { code, ...data, status: "available", photos, live: true, ad: true, ...(TIKTOK_RE.test(tk) ? { tiktok: tk } : {}) };
  }
  return { code, ...data, status: "available", photos, live: true };
}

// كل الصفحات المنشورة (ومش مؤرشفة) — الأحدث الأول
async function queryPublished(opts, source) {
  const ds = source || (await dataSourceId());
  const pages = [];
  let cursor = null;
  do {
    const r = await notion(`/data_sources/${ds}/query`, "POST", {
      filter: { and: [{ property: P.site, select: { equals: SITE.live } }, { property: P.archived, checkbox: { equals: false } }] },
      sorts: [{ timestamp: "created_time", direction: "descending" }],
      page_size: 100,
      ...(cursor ? { start_cursor: cursor } : {}),
    }, opts);
    pages.push(...(r.results || []));
    cursor = r.has_more ? r.next_cursor : null;
  } while (cursor && pages.length < 1000); // بايكات التحدي المنشورة بتتحسب هنا كمان
  return pages;
}
async function fetchPublished() {
  const phones = new Map();
  const pages = await queryPublished({ timeout: 6000, retries: 1 });
  const out = pages.map((pg) => toBike(pg, phones)).filter(Boolean);
  cache.phones = phones;
  recordSales(pages); // إعلان مدفوع اتنشر ولسه مش في «المبيعات»؟ يتسجل في الخلفية
  return out;
}

// getLive() → [] لو Notion مش متاح (والموقع يكمّل بالبايكات الثابتة). fresh: تجاهل الكاش (بحد أقصى مرة كل 5 ثواني)
async function getLive({ fresh = false } = {}) {
  const now = Date.now();
  const force = fresh && now - cache.lastForce > 5000;
  if (!force && cache.list && now - cache.at < TTL) return cache.list;
  if (cache.promise) return cache.promise;
  if (force) cache.lastForce = now;
  cache.promise = fetchPublished()
    .then((list) => { cache = { ...cache, at: Date.now(), list, promise: null }; return list; })
    .catch((e) => {
      console.error("[live] notion error", e.message);
      cache.promise = null;
      return cache.list || []; // آخر نسخة سليمة لو موجودة
    });
  return cache.promise;
}
const invalidate = () => { cache.at = 0; };
const peek = () => cache.list; // آخر نسخة معروفة (من غير ما نستنى)
const phoneOf = (code) => cache.phones.get(Number(code)) || "";

// ---------- لينكات الصور (لـ /api/photo) ----------
// كل صورة كانت بتسأل Notion لوحدها: 20 صورة في نفس اللحظة = 20 سؤال، وNotion بيقبل حوالي 3 في الثانية → 502.
// دلوقتي سؤال واحد بيجيب لينكات كل الصور، والطلبات اللي في نفس الوقت بتستنى نفس السؤال.
// لينكات Notion بتموت بعد ساعة، فبنجددها كل 20 دقيقة. ولو نسخة الصور (v) اتغيرت بنجددها على طول.
const SHOTS_TTL = 20 * 60 * 1000, SHOTS_MAX = 50 * 60 * 1000, SHOTS_GAP = 10 * 1000;
let shots = { at: 0, tried: 0, map: new Map(), promise: null };
function refreshShots() {
  if (shots.promise) return shots.promise;
  shots.tried = Date.now();
  // الـ CRM المعروف على طول (سؤال واحد بدل 3 مع كل سيرفر جديد)، ولو مش هو ندوّر عليه
  const opts = { timeout: 5000, retries: 3 };
  shots.promise = queryPublished(opts, DEFAULT_DS).catch((e) => { if (e.status === 404 || e.status === 400) return queryPublished(opts); throw e; })
    .then((pages) => {
      const map = new Map();
      for (const pg of pages) {
        const files = photoFiles(pg.properties || {});
        map.set(pageKey(pg.id), { v: photosVer(files), urls: files.slice(0, MAX_PHOTOS).map((f) => (f.file && f.file.url) || (f.external && f.external.url) || "") });
      }
      shots = { ...shots, at: Date.now(), map, promise: null };
    })
    .catch((e) => { console.error("[photo] list error", e.message); shots.promise = null; return e; });
  return shots.promise;
}
// → لينك الصورة، أو null لو مش عارفين (وساعتها /api/photo بيسأل عن الصفحة لوحدها زي الأول)
async function photoUrl(key, n, v) {
  const find = () => { const h = shots.map.get(key); return h && (!v || h.v === v) && Date.now() - shots.at < SHOTS_MAX ? h : null; };
  const need = !find() || Date.now() - shots.at > SHOTS_TTL;
  // مش أكتر من مرة كل 10 ثواني: لينك غلط أو قديم مايخليناش نسأل Notion مع كل طلب
  const err = need && (shots.promise || Date.now() - shots.tried > SHOTS_GAP) ? await refreshShots() : null;
  const hit = find();
  if (!hit && err && err.status === 429) throw err; // Notion زحمة: مانزودش عليه بسؤال تاني، والمتصفح هيجرّب بعد شوية
  return (hit && hit.urls[n - 1]) || null;
}

module.exports = { getLive, invalidate, peek, toBike, pageKey, photosVer, phoneOf, normPhone, photoUrl };
