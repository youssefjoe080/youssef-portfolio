// اتصال Notion المشترك لفورم «بيع بايكك» والبايكات اللايف.
// - NOTION_TOKEN و NOTION_DB_ID من الـ env بس — مفيش أي secret في الكود.
// - NOTION_DB_ID ممكن يكون ID الداتابيز أو الـ data source: بنختار الـ data source اللي فيها
//   أعمدة الـ CRM فعلاً (الداتابيز فيها data sources فاضية تانية) — ولو مفيش، الـ CRM المعروف.
const DEFAULT_DS = "748e4b91-b0a2-47e3-9b3a-23de564d3213"; // Motorcycle CRM (نفس api/lead.js)
const VERSION = "2025-09-03";
const base = () => String(process.env.NOTION_API_BASE || "https://api.notion.com/v1").replace(/\/+$/, "");

// أسماء الأعمدة زي ما هي في نوشن بالظبط
const P = {
  title: " قطع غيار",            // عمود العنوان (اسمه كده فعلاً — بمسافة في الأول)
  code: "كود البايك",
  photos: "صور البايك",
  site: "الموقع",                 // منشور / مراجعة / مخفي
  siteData: "بيانات الموقع",      // JSON بالبيانات العامة للإعلان (من غير اسم أو رقم)
  sitePrice: "سعر البيع",          // السعر على الموقع بالألف — تقدر تغيّره من نوشن
  status: "الحالة",
  section: "القسم",
  source: "المصدر",
  phone: "موبايل",
  notes: "ملاحظات",
  next: "الخطوة الجاية",
  archived: "مؤرشف",
  consent: "موافقة تسويق",
  consentAt: "تاريخ الموافقة",
  // إعلان بـ200 جنيه (صاحب البايك بيعرضه بنفسه ورقمه بيظهر — YJ إعلان مش وسيط)
  kind: "نوع العرض",               // عمولة / إعلان 200 (فاضي = عمولة)
  txn: "رقم التحويل",
  proof: "صورة التحويل",
  tiktok: "لينك تيك توك",
  // المبيعات (sales.js)
  model: "الموتوسيكل331/الموديل",
  profit: "المكسب",
  recorded: "اتسجل في المبيعات",
};
const SITE = { live: "منشور", review: "مراجعة", hidden: "مخفي" };
const KIND = { ad: "إعلان 200", commission: "عمولة", challenge: "تحدي YJ" }; // التحدي: صور للتصويت، مش للبيع

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function headers(json) {
  return {
    Authorization: `Bearer ${process.env.NOTION_TOKEN}`,
    "Notion-Version": VERSION,
    ...(json ? { "Content-Type": "application/json" } : {}),
  };
}

// طلب لـ Notion مع timeout، وإعادة محاولة على 429/5xx (مرتين بالكتير)
async function notion(path, method = "GET", body, { timeout = 8000, retries = 2 } = {}) {
  for (let attempt = 0; ; attempt++) {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), timeout);
    let r, data;
    try {
      r = await fetch(base() + path, { method, headers: headers(!!body), body: body ? JSON.stringify(body) : undefined, signal: ctl.signal });
      data = await r.json().catch(() => ({}));
    } catch (e) {
      clearTimeout(t);
      if (attempt < retries) { await sleep(400 * (attempt + 1)); continue; }
      const err = new Error(`notion ${method} ${path} → ${e.name === "AbortError" ? "timeout" : e.message}`);
      err.status = 0;
      throw err;
    }
    clearTimeout(t);
    if (r.ok) return data;
    if ((r.status === 429 || r.status >= 500) && attempt < retries) {
      const wait = Math.min(2000, (Number(r.headers.get("retry-after")) || 0.6 * (attempt + 1)) * 1000);
      await sleep(wait + Math.random() * 700); // وقت عشوائي زيادة، علشان الطلبات اللي اترفضت سوا ماترجعش سوا
      continue;
    }
    const err = new Error(`notion ${method} ${path} → ${r.status} ${(data && data.code) || ""}`);
    err.status = r.status;
    err.detail = data;
    throw err;
  }
}

// ---------- أي data source؟ ----------
const NEEDED = [P.code, P.photos, P.site, P.siteData];
const isCrm = (ds) => !!(ds && ds.properties && NEEDED.every((k) => ds.properties[k]));
let dsPromise = null;
function dataSourceId() {
  if (!dsPromise) dsPromise = resolveDataSource().catch((e) => { dsPromise = null; throw e; });
  return dsPromise;
}
async function resolveDataSource() {
  const raw = String(process.env.NOTION_DB_ID || "").trim();
  const m = raw.match(/[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}/i);
  const candidates = [];
  if (m) {
    const id = m[0];
    try {
      const db = await notion(`/databases/${id}`, "GET", null, { retries: 1, timeout: 4000 });
      (db.data_sources || []).forEach((d) => d && d.id && candidates.push(d.id));
    } catch (e) { /* مش داتابيز — يمكن هو نفسه data source */ }
    candidates.push(id);
  }
  candidates.push(DEFAULT_DS);
  const tried = new Set();
  for (const c of candidates) {
    const key = c.replace(/-/g, "").toLowerCase();
    if (tried.has(key)) continue;
    tried.add(key);
    try {
      const ds = await notion(`/data_sources/${c}`, "GET", null, { retries: 1, timeout: 4000 });
      if (isCrm(ds)) return ds.id || c;
    } catch (e) { /* جرّب اللي بعده */ }
  }
  throw new Error("CRM data source not found (check NOTION_TOKEN access / NOTION_DB_ID)");
}

// ---------- الصور: رفع ملف لـ Notion (File Upload API) ----------
async function uploadImage(buf, filename) {
  const fu = await notion("/file_uploads", "POST", { mode: "single_part", filename, content_type: "image/jpeg" });
  const fd = new FormData();
  fd.append("file", new Blob([buf], { type: "image/jpeg" }), filename);
  for (let attempt = 0; ; attempt++) {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 20000);
    try {
      const r = await fetch(`${base()}/file_uploads/${fu.id}/send`, { method: "POST", headers: headers(false), body: fd, signal: ctl.signal });
      const data = await r.json().catch(() => ({}));
      clearTimeout(t);
      if (r.ok && data.status === "uploaded") return data.id || fu.id;
      if ((r.status === 429 || r.status >= 500) && attempt < 2) { await sleep(600 * (attempt + 1)); continue; }
      const err = new Error(`notion upload send → ${r.status} ${(data && data.code) || data.status || ""}`);
      err.status = r.status;
      throw err;
    } catch (e) {
      clearTimeout(t);
      if (e.status !== undefined || attempt >= 2) throw e;
      await sleep(600 * (attempt + 1));
    }
  }
}
const getUpload = (id) => notion(`/file_uploads/${id}`, "GET");

// ---------- إشعار لصاحب الموقع: كومنت فيه منشن → إشعار على موبايله من تطبيق Notion ----------
// (مش secret: ID المستخدم بتاع يوسف في Notion — ويتغيّر من NOTION_NOTIFY_USER_ID لو احتاج)
const OWNER_ID = () => String(process.env.NOTION_NOTIFY_USER_ID || "1d7d872b-594c-8193-958f-000239bfd7a2").trim();
async function notifyOwner(pageId, text) {
  const rich = [
    { type: "mention", mention: { type: "user", user: { id: OWNER_ID() } } },
    { type: "text", text: { content: " " + String(text).slice(0, 1800) } },
  ];
  try {
    await notion("/comments", "POST", { parent: { page_id: pageId }, rich_text: rich }, { timeout: 5000, retries: 1 });
    return "comment";
  } catch (e) {
    // الـ integration مالهاش صلاحية كومنتات؟ → منشن جوه الصفحة نفسها (برضه بيعمل إشعار)
    try {
      await notion(`/blocks/${pageId}/children`, "PATCH", { children: [{ object: "block", type: "paragraph", paragraph: { rich_text: rich } }] }, { timeout: 5000, retries: 1 });
      return "block";
    } catch (e2) {
      console.warn("[notify] failed", e.message, "|", e2.message);
      return "";
    }
  }
}

// ---------- helpers ----------
const plain = (arr) => (arr || []).map((t) => t.plain_text || (t.text && t.text.content) || "").join("");
const chunks = (s, n = 1900) => { const out = []; s = String(s || ""); for (let i = 0; i < s.length; i += n) out.push(s.slice(i, i + n)); return out.length ? out : [""]; };
const richText = (s) => ({ rich_text: chunks(s).slice(0, 100).map((c) => ({ type: "text", text: { content: c } })) });

module.exports = { notion, dataSourceId, uploadImage, getUpload, notifyOwner, plain, richText, P, SITE, KIND, DEFAULT_DS };
