// دخل الإعلانات: أول ما «الموقع» يبقى «منشور» لإعلان مدفوع، بيتسجل صف في «المبيعات» بالمبلغ اللي البياع دفعه.
// - الصف منفصل عن صف البايك: لو البايك اتمسح بعد ما اتباع، الدخل يفضل متسجل.
// - خانة «اتسجل في المبيعات» على صف البايك = خلصنا منه. طول ما هي متعلّمة مش بنسجّله تاني (حتى لو مسحت صف المبيعات).
// - لو العمود ده مش موجود في نوشن، الميزة دي كلها واقفة.
// - السيرفر بيشتغل منه كذا نسخة، ونوشن مفيهوش قفل: ممكن نسختين يسجّلوا نفس البايك في نفس اللحظة.
//   فمنعلّمش الخانة غير لما الصف يعدّي عليه دقيقتين، وساعتها لو فيه نسخة زيادة بتتشال وبيفضل الأقدم.
const { notion, dataSourceId, plain, richText, P, SITE, KIND } = require("./notion");
const { currentPrice } = require("./ad-price");

const SECTION = "بيع/صفقة"; // فلتر «المبيعات» في نوشن بيدوّر على النص ده بالظبط
const STATUS = "قفلت (بيع)";
const SETTLE = Number(process.env.SALES_SETTLE_MS) || 2 * 60 * 1000;
const sourceOf = (code) => `إعلان الموقع — كود ${code}`; // مش بيبدأ بـ«ويب» علشان مايتحسبش على حد الـ3 إعلانات في sell.js
const txt = (pr, k) => plain(pr[k] && pr[k].rich_text);
const sel = (pr, k) => (pr[k] && pr[k].select && pr[k].select.name) || "";
const codeOf = (pr) => pr[P.code] && pr[P.code].unique_id && pr[P.code].unique_id.number;

function isPending(page) {
  const pr = (page && page.properties) || {}, box = pr[P.recorded];
  return !!box && box.checkbox === false && sel(pr, P.kind) === KIND.ad && sel(pr, P.site) === SITE.live && !!codeOf(pr) && txt(pr, P.section) !== "اختبار";
}
// المبلغ اللي البياع دفعه فعلًا (مكتوب في الملاحظات وقت الطلب). لو اتمسح: سعر يوم ما البايك اتسجل
function amountOf(page) {
  const pr = page.properties;
  const m = /نوع العرض: إعلان (\d+) جنيه/.exec(txt(pr, P.notes)) || /الـ(\d+) جنيه وصلت/.exec(txt(pr, P.next));
  const n = m ? Number(m[1]) : 0;
  return n > 0 && n <= 5000 ? n : currentPrice(Date.parse(page.created_time) || Date.now());
}
function saleProps(page) {
  const pr = page.properties, code = codeOf(pr), amount = amountOf(page);
  const bike = plain(pr[P.title] && pr[P.title].title).trim() || `بايك كود ${code}`;
  const name = ((/^- الاسم:\s*(.+)$/m.exec(txt(pr, P.notes)) || [])[1] || "").trim() || bike;
  const phone = pr[P.phone] && pr[P.phone].phone_number, txn = txt(pr, P.txn);
  return {
    [P.title]: { title: [{ type: "text", text: { content: name.slice(0, 200) } }] },
    [P.section]: richText(SECTION),
    [P.status]: { select: { name: STATUS } },
    [P.model]: richText(`إعلان على الموقع: ${bike} (كود ${code})`),
    [P.profit]: richText(String(amount)),
    [P.source]: richText(sourceOf(code)),
    [P.notes]: richText(`دخل إعلان مدفوع: ${amount} جنيه. اتسجل لوحده لما البايك كود ${code} اتنشر على الموقع.`),
    ...(phone ? { [P.phone]: { phone_number: phone } } : {}),
    ...(txn ? { [P.txn]: richText(txn) } : {}),
  };
}

const created = new Map(); // كود → وقت ما النسخة دي سجّلته (نوشن ممكن يتأخر ثواني قبل ما الصف يظهر في البحث)
async function salesOf(code, ds) {
  const r = await notion(`/data_sources/${ds}/query`, "POST", {
    filter: { and: [{ property: P.section, rich_text: { equals: SECTION } }, { property: P.source, rich_text: { equals: sourceOf(code) } }] },
    page_size: 20,
  }, { timeout: 6000, retries: 1 });
  return (r.results || []).sort((a, b) => Date.parse(a.created_time) - Date.parse(b.created_time) || (a.id < b.id ? -1 : 1));
}
async function recordOne(page, ds, turn) {
  const code = codeOf(page.properties);
  let rows = await salesOf(code, ds);
  if (!rows.length) {
    if (Date.now() - (created.get(code) || 0) < SETTLE) return "waiting";
    // كل نسخة تستنى وقت مختلف (لحد 8 ثواني) وتبص تاني قبل ما تسجّل: التانية هتلاقي الصف موجود
    if (!turn.waited) { turn.waited = true; await new Promise((ok) => setTimeout(ok, Math.random() * SETTLE / 15)); rows = await salesOf(code, ds); if (rows.length) return "waiting"; }
    created.set(code, Date.now());
    await notion("/pages", "POST", { parent: { type: "data_source_id", data_source_id: ds }, properties: saleProps(page) }, { timeout: 15000, retries: 0 }); // من غير إعادة: علشان مفيش صف مكرر
    console.log(`[sales] RECORDED code=${code} amount=${amountOf(page)}`);
    return "created";
  }
  if (Date.now() - Date.parse(rows[0].created_time) < SETTLE) return "waiting";
  for (const extra of rows.slice(1)) {
    await notion(`/pages/${extra.id}`, "PATCH", { in_trash: true }, { timeout: 6000, retries: 1 });
    console.warn(`[sales] duplicate removed code=${code}`);
  }
  await notion(`/pages/${page.id}`, "PATCH", { properties: { [P.recorded]: { checkbox: true } } }, { timeout: 6000, retries: 1 });
  return "done";
}

let running = null;
async function run(pending) {
  const ds = await dataSourceId(), out = [], turn = {};
  for (const page of pending.slice(0, 10)) {
    try { out.push(await recordOne(page, ds, turn)); } catch (e) { out.push("error"); console.error("[sales] code", codeOf(page.properties), e.message, (e.detail && e.detail.message) || ""); }
  }
  return out;
}
// بتتنادى مع كل قراية جديدة للبايكات المنشورة. مش بتعطّل الصفحة، ومش بترمي أي خطأ
function recordSales(pages) {
  try {
    const pending = (pages || []).filter(isPending);
    if (!pending.length || running) return running;
    running = run(pending).catch((e) => { console.error("[sales]", e.message); return []; }).finally(() => { running = null; });
    // على Vercel: السيرفر يكمّل الشغل ده بعد ما الرد يتبعت
    const ctx = globalThis[Symbol.for("@vercel/request-context")], c = ctx && ctx.get && ctx.get();
    if (c && c.waitUntil) c.waitUntil(running);
    return running;
  } catch (e) { console.error("[sales]", e.message); return null; }
}

module.exports = { recordSales, isPending, amountOf, saleProps, sourceOf };
