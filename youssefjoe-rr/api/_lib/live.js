// البايكات اللي نازلة من فورم «بيع بايكك» — بتتقرا من Notion CRM (اللي «الموقع» = منشور).
// كاش في الذاكرة ~25 ثانية + كاش الـ CDN في /live.js — يعني Notion مش بيتضرب مع كل زيارة.
const { notion, dataSourceId, plain, P, SITE, KIND } = require("./notion");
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

function toBike(page, phones) {
  const pr = page.properties || {};
  const code = pr[P.code] && pr[P.code].unique_id && pr[P.code].unique_id.number;
  if (!code) return null;
  const site = pr[P.site] && pr[P.site].select && pr[P.site].select.name;
  if (site !== SITE.live) return null;
  if (pr[P.archived] && pr[P.archived].checkbox) return null;
  const st = pr[P.status] && pr[P.status].select && pr[P.status].select.name;
  if (st && SOLD.has(st)) return null;
  let data = null;
  try { data = sanitizePublic(JSON.parse(plain(pr[P.siteData] && pr[P.siteData].rich_text))); } catch (e) { data = null; }
  if (!data) return null;
  // السعر من عمود «سعر البيع» لو اتغيّر في نوشن (رقم بالألف)
  const override = Number(String(plain(pr[P.sitePrice] && pr[P.sitePrice].rich_text)).replace(/[^\d.]/g, ""));
  if (override > 0 && override < 10000) data.price = Math.round(override);
  const files = ((pr[P.photos] && pr[P.photos].files) || []).filter((f) => f && (f.file || f.external));
  if (!files.length) return null; // من غير صور مبيتنشرش
  const v = hash(files.map((f) => f.name || "").join("|") + files.length);
  const photos = files.slice(0, 8).map((_, i) => `/api/photo?p=${pageKey(page.id)}&n=${i + 1}&v=${v}`);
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

async function fetchPublished() {
  const ds = await dataSourceId();
  const out = [], phones = new Map(), pages = [];
  let cursor = null;
  do {
    const r = await notion(`/data_sources/${ds}/query`, "POST", {
      filter: { and: [{ property: P.site, select: { equals: SITE.live } }, { property: P.archived, checkbox: { equals: false } }] },
      sorts: [{ timestamp: "created_time", direction: "descending" }],
      page_size: 100,
      ...(cursor ? { start_cursor: cursor } : {}),
    }, { timeout: 6000, retries: 1 });
    (r.results || []).forEach((pg) => { pages.push(pg); const b = toBike(pg, phones); if (b) out.push(b); });
    cursor = r.has_more ? r.next_cursor : null;
  } while (cursor && out.length < 400);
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

module.exports = { getLive, invalidate, peek, toBike, pageKey, phoneOf, normPhone };
