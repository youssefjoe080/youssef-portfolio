// فورم «بيع بايكك» — من غير أي خطوة يدوية:
//   POST /api/sell?step=photo  { data: "<base64 jpeg>" }      → رفع صورة لـ Notion → { ok, id }
//   POST /api/sell             { name, phone, ..., photos:[ids] } → تحقق كامل + صف جديد في الـ CRM → { ok, code, status }
// status = "published" (بينزل على الموقع خلال أقل من دقيقة) أو "review" (السعر بعيد عن السوق → مستني مراجعة).
// mode: "ad" = «اعرضه بنفسك» (plan: web بـ100 على الموقع بس / video بـ200 بفيديو): رقم العملية + صورة التحويل، ومش بينزل أبدًا غير لما يوسف يتأكد من التحويل
//   ويغيّر «الموقع» لـ منشور. الاختيار ده للناس الجديدة بس (أي رقم عنده بايك بالعمولة عندنا بيترفض).
//   POST /api/sell?step=check { phone } → { ok, allowed } (علشان البياع يعرف من الأول قبل ما يملا كل حاجة)
const { notion, dataSourceId, uploadImage, getUpload, notifyOwner, plain, richText, P, SITE, KIND } = require("./_lib/notion");
const L = require("./_lib/listing");
const { getLive, invalidate } = require("./_lib/live");
const { planOf, currentPrice, NO_VIDEO } = require("./_lib/ad-price");
const events = require("./_lib/events");

let STATIC = [];
try { STATIC = require("../bikes.js").BIKES || []; } catch (e) { STATIC = []; }

const ALLOWED_ORIGINS = ["https://www.yj-motor.space"];
const PREVIEW_ORIGIN = /^https:\/\/youssefjoe-rr-[a-z0-9-]+-yyjj2054-6316s-projects\.vercel\.app$/;
const TEST_PHONE = "01000000001"; // رقم الاختبار: الصف بيتسجل «مخفي» ومبيظهرش على الموقع
const MAX_PHOTO = 3.2 * 1024 * 1024; // بعد الضغط في المتصفح الصورة ~200–500KB
const MAX_SUBMIT = 16 * 1024;
const PER_PHONE_DAY = 3;

function originOk(req) {
  const h = req.headers || {};
  let o = h.origin;
  if (!o && h.referer) { try { o = new URL(h.referer).origin; } catch (e) { o = ""; } }
  if (process.env.SELL_ALLOW_ORIGIN && o === process.env.SELL_ALLOW_ORIGIN) return true; // للتجربة المحلية بس
  return !!o && (ALLOWED_ORIGINS.includes(o) || PREVIEW_ORIGIN.test(o));
}
const send = (res, code, body) => { res.statusCode = code; res.setHeader("Content-Type", "application/json; charset=utf-8"); res.setHeader("Cache-Control", "no-store"); res.end(JSON.stringify(body)); };
const fail = (res, code, msg) => send(res, code, { ok: false, error: msg || "حصلت مشكلة عندنا — جرّب تاني بعد دقيقة." });
const mask = (d) => String(d).slice(0, 3) + "****" + String(d).slice(-4);

// حماية بسيطة من الإغراق (لكل instance)
const hits = new Map();
function throttled(key, limit, windowMs) {
  const now = Date.now();
  const arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
  arr.push(now);
  hits.set(key, arr);
  if (hits.size > 5000) hits.clear();
  return arr.length > limit;
}
const ipOf = (req) => String((req.headers["x-forwarded-for"] || "").split(",")[0] || req.socket?.remoteAddress || "?").trim();

function parseBody(req) {
  let b = req.body;
  if (typeof b === "string") { try { b = JSON.parse(b); } catch (e) { return null; } }
  if (Buffer.isBuffer(b)) { try { b = JSON.parse(b.toString("utf8")); } catch (e) { return null; } }
  return b && typeof b === "object" && !Array.isArray(b) ? b : null;
}

// ---------- 1) رفع صورة ----------
async function handlePhoto(req, res) {
  const len = Number(req.headers["content-length"] || 0);
  if (len > MAX_PHOTO * 1.4) return fail(res, 413, "الصورة كبيرة أوي.");
  if (throttled("p:" + ipOf(req), 120, 10 * 60 * 1000)) return fail(res, 429, "صور كتير في وقت قصير — استنى دقيقة وجرّب تاني.");
  const b = parseBody(req);
  const data = b && typeof b.data === "string" ? b.data.replace(/^data:image\/jpeg;base64,/, "") : "";
  if (!data || !/^[A-Za-z0-9+/=\s]+$/.test(data)) return fail(res, 400, "الصورة مش سليمة.");
  const buf = Buffer.from(data, "base64");
  if (buf.length < 8 * 1024) return fail(res, 400, "الصورة صغيرة أوي.");
  if (buf.length > MAX_PHOTO) return fail(res, 413, "الصورة كبيرة أوي.");
  if (!(buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff)) return fail(res, 415, "الصورة لازم تكون JPG.");
  try {
    const id = await uploadImage(buf, `yj-${Date.now().toString(36)}.jpg`);
    return send(res, 200, { ok: true, id });
  } catch (e) {
    console.error("[sell] photo upload error", e.message, (e.detail && e.detail.code) || "");
    return fail(res, 502, "الصورة ما اترفعتش — جرّب تاني.");
  }
}

// ---------- 2) تسجيل البايك ----------
const titleOf = (v) => {
  const m = v.model;
  return (m.toLowerCase().includes(v.brand.toLowerCase()) ? `${m} ${v.year}` : `${v.brand} ${m} ${v.year}`).slice(0, 120);
};
function notesOf(v, pub, check, code, ad) {
  const lines = [
    `- الاسم: ${v.name}`,
    `- النوع: ${v.brand} ${v.model} (${v.cc}cc — ${L.TYPES[v.type]})`,
    `- الموديل: ${v.year}`,
    `- العداد: ${v.km} كم`,
    `- مكان المعاينة: ${v.city}`,
    `- الحالة: ${v.opened === "no" ? "مش حالل حاجة" : "حالل — " + v.openedWhat}`,
    `- الرخصة: ${v.license}`,
    `- الدهان: ${L.PAINT[v.painted]}`,
    `- مصاريف: ${v.needs === "no" ? "مش محتاج حاجة" : "محتاج — " + v.needsWhat}`,
    `- السعر النهائي: ${v.price * 1000}`,
    v.extras ? `- تفاصيل: ${v.extras}` : null,
    `- إخفاء اللوحة: ${v.hidePlate === "yes" ? `أيوه — اتطمست في ${v.platesBlurred} من ${v.photos.length} صور (الباقي مفيهوش لوحة)` : "لأ — البياع اختار يسيبها"}`,
    `- موافق أستلم عروض على واتساب: ${v.consent ? "أيوه" : "لأ"}`,
    `- السعر على الموقع: ${pub.price} ألف (نفس سعر البياع)`,
    check.basis === "no-comps" ? "- فحص السعر: مفيش إعلانات مشابهة للمقارنة" : `- فحص السعر: متوسط ${check.n} إعلان مشابه ${check.median} ألف — الفرق ${check.diffPct > 0 ? "+" : ""}${check.diffPct}%${check.ok ? "" : " ⚠️ محتاج مراجعة"}`,
    ad ? `- نوع العرض: إعلان ${ad.price} جنيه — ${ad.video ? "على الموقع وبفيديو على تيك توك وإنستجرام" : NO_VIDEO} — رقمه بيظهر للمشترين، ومفيش عمولة (YJ إعلان مش وسيط)` : "- العمولة: 5000 جنيه بعد البيع",
    ad ? `- رقم التحويل: ${ad.txn}` : null,
    "- اتسجل من فورم «بيع بايكك» على الموقع",
    code ? `Code: ${code}` : null,
  ];
  return lines.filter(Boolean).join("\n");
}

async function recentByPhone(ds, phone) {
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const r = await notion(`/data_sources/${ds}/query`, "POST", {
    filter: { and: [{ property: P.phone, phone_number: { equals: phone } }, { timestamp: "created_time", created_time: { on_or_after: since } }] },
    sorts: [{ timestamp: "created_time", direction: "descending" }],
    page_size: 20,
  }, { timeout: 6000 });
  return r.results || [];
}

// صاحب بايك بالعمولة عندنا (بأي حالة)؟ → اختيار الـ200 مش متاح له
async function commissionSeller(ds, phone) {
  const tail = String(phone).replace(/\D/g, "").slice(-10);
  const r = await notion(`/data_sources/${ds}/query`, "POST", { filter: { property: P.phone, phone_number: { contains: tail } }, page_size: 25 }, { timeout: 6000 });
  return (r.results || []).some((pg) => {
    const pr = pg.properties || {};
    const kind = pr[P.kind] && pr[P.kind].select && pr[P.kind].select.name;
    const sec = plain(pr[P.section] && pr[P.section].rich_text);
    return kind !== KIND.ad && /صاحب موتوسيكل/.test(sec);
  });
}
const COMMISSION_MSG = "الرقم ده عندنا ببايك معروض بالعمولة، فالإعلان المدفوع مش متاح له. كلّمنا على واتساب ونكمّل معاك بالعمولة.";

async function handleCheck(req, res) {
  if (throttled("c:" + ipOf(req), 15, 60 * 60 * 1000)) return fail(res, 429, "محاولات كتير — استنى شوية.");
  const b = parseBody(req);
  const phone = L.normalizePhone ? L.normalizePhone(b && b.phone) : String((b && b.phone) || "").replace(/\D/g, "");
  if (!/^01[0125]\d{8}$/.test(phone)) return send(res, 200, { ok: true, allowed: true }); // الفورم هيقول الرقم غلط
  try {
    const ds = await dataSourceId();
    if (await commissionSeller(ds, phone)) return send(res, 200, { ok: true, allowed: false, error: COMMISSION_MSG });
  } catch (e) { console.warn("[sell] check skipped", e.message); }
  return send(res, 200, { ok: true, allowed: true });
}

async function handleSubmit(req, res) {
  const len = Number(req.headers["content-length"] || 0);
  if (len > MAX_SUBMIT) return fail(res, 413, "البيانات كبيرة أوي.");
  const b = parseBody(req);
  if (!b) return fail(res, 400, "البيانات مش سليمة.");
  if (b.website) return send(res, 200, { ok: true, code: 0, status: "review" }); // honeypot

  const isAd = b.mode === "ad";
  // العمولة متوقفة مؤقتًا: عندنا بايكات كتير شغالين عليها، فبنستقبل الإعلانات المدفوعة بس
  if (!isAd) return send(res, 409, { ok: false, code: "commission_paused", error: `استلام البايكات بالعمولة متوقف مؤقتًا. اعرض بايكك بنفسك بـ${currentPrice()} جنيه.` });
  const chk = L.validate(b);
  let ad = null;
  if (isAd) {
    const errs = chk.ok ? {} : { ...chk.errors };
    if (errs.agree) errs.agree = "لازم توافق على شروط الإعلان.";
    const txn = String(b.txn || "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[\s\u200e\u200f]/g, "").toUpperCase();
    if (!/^[A-Z0-9-]{4,40}$/.test(txn)) errs.txn = "اكتب رقم العملية من إنستاباي (أو آخر 4 أرقام منه).";
    const proof = typeof b.proof === "string" && /^[0-9a-f-]{32,36}$/i.test(b.proof) ? b.proof : "";
    if (!proof) errs.proof = "ارفع سكرين التحويل.";
    if (b.show_phone !== true) errs.show_phone = "لازم توافق إن رقمك يظهر للمشترين — ده الإعلان نفسه.";
    if (Object.keys(errs).length) return send(res, 422, { ok: false, errors: errs });
    ad = { txn, proof, ...planOf(b) };
  } else if (!chk.ok) return send(res, 422, { ok: false, errors: chk.errors });
  const v = chk.v;
  const test = v.phone === TEST_PHONE;
  // بنعدّ بس الطلبات السليمة (شبكات الموبايل في مصر بتشارك نفس الـ IP بين ناس كتير)
  if (throttled("s:" + ipOf(req), 20, 60 * 60 * 1000)) return fail(res, 429, "محاولات كتير — استنى شوية وجرّب تاني.");

  let ds;
  try { ds = await dataSourceId(); } catch (e) { console.error("[sell] data source", e.message); return fail(res, 503); }

  // نفس البايك اتبعت من شوية (ضغطة مرتين / نت فصل)؟ → نرجّع نفس الكود. وحد أقصى 3 إعلانات للرقم في اليوم
  const title = titleOf(v);
  try {
    const recent = await recentByPhone(ds, v.phone);
    const dup = recent.find((pg) => plain(pg.properties[P.title] && pg.properties[P.title].title) === title && Date.now() - Date.parse(pg.created_time) < 30 * 60 * 1000);
    if (dup) {
      const code = dup.properties[P.code] && dup.properties[P.code].unique_id && dup.properties[P.code].unique_id.number;
      const site = dup.properties[P.site] && dup.properties[P.site].select && dup.properties[P.site].select.name;
      console.log(`[sell] DUPLICATE phone=${mask(v.phone)} code=${code}`);
      return send(res, 200, { ok: true, code, status: site === SITE.live ? "published" : "review", duplicate: true });
    }
    const mine = recent.filter((pg) => plain(pg.properties[P.source] && pg.properties[P.source].rich_text).startsWith("ويب"));
    if (!test && mine.length >= PER_PHONE_DAY) return send(res, 429, { ok: false, error: "سجلت 3 بايكات النهارده من نفس الرقم — كلمنا على واتساب لو عندك بايكات تانية." });
  } catch (e) { console.warn("[sell] recent lookup skipped", e.message); }

  // الـ200 للناس الجديدة بس
  if (ad && !test) {
    try { if (await commissionSeller(ds, v.phone)) return send(res, 409, { ok: false, code: "commission_seller", error: COMMISSION_MSG }); }
    catch (e) { console.error("[sell] commission check", e.message); return fail(res, 502); }
  }

  // الصور: لازم تكون اترفعت فعلاً على Notion وصور JPG — مش مجرد IDs
  try {
    const ups = await Promise.all([...v.photos, ...(ad ? [ad.proof] : [])].map((id) => getUpload(id).catch(() => null)));
    const bad = ups.some((u) => !u || u.status !== "uploaded" || !/^image\/jpe?g$/.test(String(u.content_type || "")));
    if (bad) return send(res, 422, { ok: false, code: "photos_expired", errors: { photos: "الصور محتاجة تترفع تاني — ثانية واحدة." } });
  } catch (e) { return fail(res, 502); }

  // عقل السعر: بنقارن السعر اللي هيظهر على الموقع بإعلانات نفس الموديل
  const pub = L.toPublic(v);
  let live = [];
  try { live = await getLive(); } catch (e) { live = []; }
  const check = L.priceCheck(pub, [...STATIC, ...live]);
  // الإعلان المدفوع: دايمًا «مراجعة» لحد ما يوسف يتأكد إن الفلوس وصلت (الدفع قبل النشر)
  const status = ad ? "review" : check.ok ? "published" : "review";
  const site = test ? SITE.hidden : ad ? SITE.review : check.ok ? SITE.live : SITE.review;

  const props = {
    [P.title]: { title: [{ type: "text", text: { content: title } }] },
    [P.phone]: { phone_number: v.phone },
    [P.section]: richText(test ? "اختبار" : ad ? "صاحب موتوسيكل — إعلان 200" : "صاحب موتوسيكل"),
    [P.source]: richText("ويب — فورم بيع بايكك"),
    [P.status]: { select: { name: site === SITE.live ? "متاح بالمخزون" : "جديد" } },
    [P.site]: { select: { name: site } },
    [P.siteData]: richText(JSON.stringify(pub)),
    [P.sitePrice]: richText(String(pub.price)),
    [P.photos]: { files: v.photos.map((id, i) => ({ type: "file_upload", file_upload: { id }, name: `photo-${i + 1}.jpg` })) },
    [P.notes]: richText(notesOf(v, pub, check, null, ad)),
    [P.consent]: { checkbox: v.consent },
    ...(v.consent ? { [P.consentAt]: { date: { start: new Date().toISOString() } } } : {}),
    ...(ad ? {
      [P.kind]: { select: { name: KIND.ad } },
      [P.txn]: richText(ad.txn),
      [P.proof]: { files: [{ type: "file_upload", file_upload: { id: ad.proof }, name: "transfer.jpg" }] },
      [P.next]: richText(`💰 إعلان مدفوع: اتأكد إن الـ${ad.price} جنيه وصلت InstaPay (رقم العملية ${ad.txn}) ← ${ad.video ? "صوّر الفيديو ونزّله على تيك توك وإنستجرام ← حط اللينك في «لينك تيك توك»" : "الإعلان ده على الموقع بس، من غير فيديو"} ← غيّر «الموقع» لـ منشور. لازم يتنشر خلال 48 ساعة من تأكيد التحويل، وإلا الـ${ad.price} بترجع كاملة.`),
    } : {}),
    ...(!ad && site === SITE.review ? { [P.next]: richText(`راجع السعر قبل النشر: ${pub.price} ألف على الموقع، ومتوسط ${check.n} إعلان مشابه ${check.median} ألف (${check.diffPct > 0 ? "+" : ""}${check.diffPct}%). لو تمام غيّر «الموقع» لـ منشور.`) } : {}),
  };

  let page;
  try {
    page = await notion("/pages", "POST", { parent: { type: "data_source_id", data_source_id: ds }, properties: props }, { timeout: 15000, retries: 0 }); // من غير إعادة: علشان مفيش صف مكرر
  } catch (e) {
    console.error("[sell] create error", e.message, (e.detail && (e.detail.code + " " + e.detail.message)) || "");
    if (e.detail && /file_upload/i.test(String(e.detail.message || ""))) return send(res, 422, { ok: false, code: "photos_expired", errors: { photos: "الصور محتاجة تترفع تاني — ثانية واحدة." } });
    if (ad && e.detail && /property|validation/i.test(String(e.detail.code || "") + String(e.detail.message || ""))) return fail(res, 503, "الإعلان المدفوع لسه بيتفعّل — كلّمنا على واتساب ونسجّله معاك.");
    return fail(res, 502);
  }
  const code = page.properties && page.properties[P.code] && page.properties[P.code].unique_id && page.properties[P.code].unique_id.number;
  // سطر «Code: N» في الملاحظات زي باقي الصفوف (مش ضروري — لو فشل الإعلان سليم)
  if (code) await notion(`/pages/${page.id}`, "PATCH", { properties: { [P.notes]: richText(notesOf(v, pub, check, code, ad)) } }, { timeout: 5000, retries: 0 }).catch((e) => console.warn("[sell] notes code patch", e.message));
  // إشعار على موبايل صاحب الموقع (تطبيق Notion) — للإعلانات المدفوعة بس (بطلب يوسف). غير كده بيتسجل في Notion من غير إشعار
  const what = `${v.brand} ${v.model} ${v.year} — ${pub.price} ألف`;
  const note = test ? `🧪 إعلان اختبار #${code} — ${what}`
    : ad ? `💰 إعلان ${ad.price} جنيه ${ad.video ? "(بفيديو)" : "(الموقع بس)"} #${code} — ${what} — اتأكد إن الـ${ad.price} جنيه وصلت (رقم العملية ${ad.txn})، ${ad.video ? "ونزّل الفيديو، وانشره" : "وانشره"} خلال 48 ساعة.`
    : site === SITE.live ? `🏍️ إعلان جديد #${code} — ${what} — اتنشر على الموقع. لو فيه مشكلة غيّر «الموقع» لـ مخفي.`
    : `⚠️ إعلان جديد #${code} — ${what} — مستني مراجعتك: السعر بعيد ${check.diffPct > 0 ? "+" : ""}${check.diffPct}% عن متوسط ${check.median} ألف. لو تمام غيّر «الموقع» لـ منشور.`;
  // العدّ مع الإشعار في نفس الوقت، علشان البياع ما يستناش زيادة (رقم الاختبار مش بيتعد)
  const [notified] = await Promise.all([ad ? notifyOwner(page.id, note) : null, test ? null : events.logEvent("lead_form_submit", "sell", events.pathOf(req))]);
  invalidate();
  console.log(`[sell] notify=${notified || "none"}`);
  console.log(`[sell] CREATED code=${code} mode=${ad ? "ad200" : "commission"} site=${site} phone=${mask(v.phone)} price=${v.price}k→${pub.price}k check=${check.basis}:${check.diffPct ?? "-"}`);
  return send(res, 200, { ok: true, code, status, test: test || undefined });
}

module.exports = async (req, res) => {
  if (req.method === "OPTIONS") { res.statusCode = 204; return res.end(); }
  if (req.method !== "POST") return fail(res, 405, "Method not allowed");
  if (!originOk(req)) return fail(res, 403, "مش مسموح.");
  if (!process.env.NOTION_TOKEN) { console.error("[sell] NOTION_TOKEN missing"); return fail(res, 503); }
  const step = String((req.query && req.query.step) || "");
  if (step === "photo") return handlePhoto(req, res);
  if (step === "check") return handleCheck(req, res);
  return handleSubmit(req, res);
};
