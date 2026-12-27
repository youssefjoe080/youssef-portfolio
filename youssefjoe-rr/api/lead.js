// Saves website form requests ("اخترلي بايك" / "دوّرلي على بايك") as potential customers
// in the Notion Motorcycle CRM — as an UPSERT on the phone number:
//   - same person (same phone, any format) submits again → update the existing row
//   - new phone → create a new row (exactly like before)
// Needs the NOTION_TOKEN environment variable in Vercel (a Notion internal integration
// that has access to the Motorcycle CRM database).
//
// QUIZ_TO_NOTION (متغير بيئة في Vercel) بيتحكم في كويز «اخترلي بايك» بس:
//   فاضي أو on    → الكويز بيتسجل في Notion في الخلفية، وواتساب بيفتح برضه
//   off           → الطلب بيعدّي على نفس الفحص هنا، بس مش بيتكتب في Notion. العميل بيبعت الرسالة بنفسه على واتساب
// فورم «دوّرلي على بايك» مالوش دعوة بالمفتاح ده وبيتسجل دايمًا. وأي تغيير في المفتاح محتاج Redeploy.
const events = require("./_lib/events"); // عدّاد الضغطات والفورمات (click_events)
const { notifyOwner } = require("./_lib/notion"); // إشعار على موبايل يوسف من تطبيق Notion
const DATA_SOURCE_ID = "748e4b91-b0a2-47e3-9b3a-23de564d3213";
const NOTION = "https://api.notion.com/v1";
const HEADERS = () => ({
  Authorization: `Bearer ${process.env.NOTION_TOKEN}`,
  "Notion-Version": "2025-09-03",
  "Content-Type": "application/json",
});

// Property names — used exactly as they are in Notion.
const P = {
  phone: "موبايل",
  status: "الحالة",
  section: "القسم",
  source: "المصدر",
  model: "الموتوسيكل331/الموديل", // ده الاسم الفعلي في نوشن
  notes: "ملاحظات",
  consent: "موافقة تسويق",
  consentAt: "تاريخ الموافقة",
};

const QUIZ = "اخترلي بايك"; // قيمة source اللي quiz.js بيبعتها
const quizToNotion = () => !/^(off|0|false)$/i.test(String(process.env.QUIZ_TO_NOTION || "").trim());

const text = (v) => ({ rich_text: [{ text: { content: String(v || "").slice(0, 500) } }] });

// ---------- phone normalization ----------
// Arabic-Indic / Persian digits → 0-9, keep digits only, then reduce Egyptian numbers to 01XXXXXXXXX.
function normalizePhone(raw) {
  let d = String(raw || "")
    .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x06f0))
    .replace(/\D/g, "");
  if (d.startsWith("0020")) d = d.slice(2);            // 0020 1X... → 20 1X...
  if (d.startsWith("20") && d.length === 12 && d[2] === "1") d = "0" + d.slice(2); // 201X... → 01X...
  if (d.length === 10 && d.startsWith("1")) d = "0" + d; // 1X... → 01X...
  return d;
}
const isEgyptMobile = (d) => /^01[0125]\d{8}$/.test(d);
const mask = (d) => d.slice(0, 3) + "****" + d.slice(-4);

// ---------- Notion helpers ----------
async function notion(path, method, body) {
  const r = await fetch(NOTION + path, { method, headers: HEADERS(), body: body ? JSON.stringify(body) : undefined });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    const err = new Error(`notion ${method} ${path} → ${r.status}`);
    err.detail = data;
    throw err;
  }
  return data;
}

const plain = (arr) => (arr || []).map((t) => t.plain_text || (t.text && t.text.content) || "").join("");
function propIsEmpty(prop) {
  if (!prop) return true;
  switch (prop.type) {
    case "title": return !plain(prop.title).trim();
    case "rich_text": return !plain(prop.rich_text).trim();
    case "select": return !prop.select;
    case "multi_select": return !(prop.multi_select || []).length;
    case "phone_number": return !prop.phone_number;
    default: return false; // unknown type → treat as filled, never overwrite
  }
}

// Find existing rows for this phone. Never compares raw strings — every candidate is normalized.
async function findByPhone(local, raw) {
  const variants = [...new Set([local, "20" + local.slice(1), "+20" + local.slice(1), raw].filter(Boolean))];
  const sorts = [{ timestamp: "created_time", direction: "ascending" }];
  const matches = (rows) => rows.filter((pg) => normalizePhone(pg.properties[P.phone] && pg.properties[P.phone].phone_number) === local);

  // 1) fast path: exact-equals on the common formats
  const fast = await notion(`/data_sources/${DATA_SOURCE_ID}/query`, "POST", {
    filter: { or: variants.map((v) => ({ property: P.phone, phone_number: { equals: v } })) },
    sorts, page_size: 100,
  });
  let found = matches(fast.results || []);
  if (found.length) return { rows: found, via: "filter" };

  // 2) slow path: rows saved in other formats ("+20 114 508 6555", "0114-508-6555"...) → scan & normalize
  let cursor;
  found = [];
  do {
    const page = await notion(`/data_sources/${DATA_SOURCE_ID}/query`, "POST", {
      filter: { property: P.phone, phone_number: { is_not_empty: true } },
      sorts, page_size: 100, ...(cursor ? { start_cursor: cursor } : {}),
    });
    found = found.concat(matches(page.results || []));
    cursor = page.has_more ? page.next_cursor : null;
  } while (cursor);
  return { rows: found, via: "scan" };
}

// Full ملاحظات value (page objects can truncate long rich text) — falls back to the page value.
async function readNotes(page) {
  const prop = page.properties[P.notes];
  if (!prop) return [];
  try {
    let items = [], cursor;
    do {
      const q = cursor ? `?start_cursor=${encodeURIComponent(cursor)}` : "";
      const r = await notion(`/pages/${page.id}/properties/${encodeURIComponent(prop.id)}${q}`, "GET");
      items = items.concat((r.results || []).map((it) => it.rich_text).filter(Boolean));
      cursor = r.has_more ? r.next_cursor : null;
    } while (cursor);
    return items;
  } catch (e) {
    console.warn("[lead] notes read fallback", e.message);
    return prop.rich_text || [];
  }
}

// Turn returned rich text back into writable rich text, keeping formatting, links and mentions.
function writable(rt) {
  const ann = rt.annotations;
  if (rt.type === "text") return { type: "text", text: { content: rt.text.content, link: rt.text.link || null }, ...(ann ? { annotations: ann } : {}) };
  if (rt.type === "mention" || rt.type === "equation") return { type: rt.type, [rt.type]: rt[rt.type], ...(ann ? { annotations: ann } : {}) };
  return { type: "text", text: { content: rt.plain_text || "" } };
}
const chunks = (s, n = 1900) => { const out = []; for (let i = 0; i < s.length; i += n) out.push(s.slice(i, i + n)); return out; };

// ---------- validation ----------
const ALLOWED_ORIGINS = ["https://www.yj-motor.space"];
const PREVIEW_ORIGIN = /^https:\/\/youssefjoe-rr-[a-z0-9-]+-yyjj2054-6316s-projects\.vercel\.app$/; // لينكات الـ preview بتاعتنا
const MAX_BODY = 2048;          // bytes
const MAX_NAME = 60;
const MAX_TEXT = 500;
const DEDUPE_MS = 10 * 60 * 1000; // نفس الرقم خلال 10 دقايق → مفيش ليد جديد
const FIELDS = new Set(["source", "name", "phone", "website", "model", "budget", "experience", "use", "type", "city", "needs", "picks", "marketing_consent", "consent_at"]);
const TEXT_FIELDS = ["source", "model", "budget", "experience", "use", "type", "city", "needs", "picks"];

function originOk(req) {
  const h = req.headers || {};
  let o = h.origin;
  if (!o && h.referer) { try { o = new URL(h.referer).origin; } catch (e) { o = ""; } }
  return !!o && (ALLOWED_ORIGINS.includes(o) || PREVIEW_ORIGIN.test(o));
}
const quizSeen = new Map(); // رقم → آخر مرة اتعدّ (والمفتاح مقفول مفيش Notion نسأله عن التكرار)
const fail = (res, code) => res.status(code).json({ ok: false, error: "حصلت مشكلة، جرّب تاني." }); // رسالة عامة بس

// بترجع { data } لو سليم، أو null لو فيه أي حاجة غلط
function validate(b) {
  if (!b || typeof b !== "object" || Array.isArray(b)) return null;
  for (const k of Object.keys(b)) if (!FIELDS.has(k)) return null;           // أي حقل غريب → رفض
  const out = {};
  const name = typeof b.name === "string" ? b.name.trim() : "";
  if (!name || name.length > MAX_NAME) return null;
  out.name = name;
  const phone = normalizePhone(typeof b.phone === "string" ? b.phone : "");
  if (!/^01[0125][0-9]{8}$/.test(phone)) return null;
  out.phone = phone;
  out.rawPhone = String(b.phone).replace(/[^\d+]/g, "");
  for (const k of TEXT_FIELDS) {
    let v = b[k];
    if (v == null || v === "") continue;
    if (Array.isArray(v)) { if (!v.every((x) => typeof x === "string")) return null; v = v.join("، "); }
    if (typeof v !== "string" && typeof v !== "number") return null;
    v = String(v).trim();
    if (v.length > MAX_TEXT) return null;
    out[k] = v;
  }
  const mc = b.marketing_consent;
  if (mc != null && ![true, false, "1", "0", "true", "false", ""].includes(mc)) return null;
  out.consent = mc === true || mc === "1" || mc === "true";
  if (b.consent_at != null && (typeof b.consent_at !== "string" || b.consent_at.length > 40 || isNaN(Date.parse(b.consent_at)))) return null;
  return out;
}

// ---------- handler ----------
module.exports = async (req, res) => {
  if (req.method === "OPTIONS") { res.statusCode = 204; return res.end(); }
  if (req.method !== "POST") return fail(res, 405);
  if (!originOk(req)) return fail(res, 403);
  const len = Number((req.headers || {})["content-length"] || 0);
  if (len > MAX_BODY) return fail(res, 413);
  if (req.query && req.query.op === "click") return events.handleClick(req, res); // ضغطة واتساب (clicks.js)
  if (req.query && req.query.op === "stats") return events.handleStats(req, res); // صفحة /stats

  let b = req.body || {};
  if (typeof b === "string") { if (Buffer.byteLength(b) > MAX_BODY) return fail(res, 413); try { b = JSON.parse(b); } catch { return fail(res, 400); } }
  else if (Buffer.byteLength(JSON.stringify(b)) > MAX_BODY) return fail(res, 413);

  if (b && b.website) return res.status(200).json({ ok: true }); // honeypot مليان → نرد عادي ومنعملش ليد
  const v = validate(b);
  if (!v) return fail(res, 400);
  const { name, phone } = v;
  // فورم «اخترلي بايك» اتسجل فعلًا؟ → lead_form_submit (التكرار خلال 10 دقايق مش بيتعد)
  const countLead = () => (v.source === QUIZ ? events.logEvent("lead_form_submit", "quiz", events.pathOf(req)) : null);

  if (v.source === QUIZ && !quizToNotion()) {
    const last = quizSeen.get(phone) || 0;
    if (quizSeen.size > 2000) quizSeen.clear();
    quizSeen.set(phone, Date.now());
    if (Date.now() - last > DEDUPE_MS) await countLead();
    console.log(`[lead] QUIZ whatsapp-only phone=${mask(phone)} (QUIZ_TO_NOTION off)`);
    return res.status(200).json({ ok: true, result: "whatsapp_only" });
  }
  if (!process.env.NOTION_TOKEN) { console.error("[lead] NOTION_TOKEN missing"); return fail(res, 500); }

  const line = (label, x) => (x ? `${label}: ${x}` : null);
  const notes = [
    line("من", v.source),
    line("النوع", v.type || "—"),
    line("الميزانية", v.budget || "—"),
    line("الخبرة", v.experience),
    line("الاستخدام", v.use || "—"),
    line("المحافظة", v.city || "—"),
    line("محتاج", v.needs),
    line("اترشحله", v.picks),
  ].filter(Boolean).join("\n");
  const sourceVal = v.source ? `الموقع — ${v.source.slice(0, 40)}` : "الموقع";
  const modelVal = v.model || `${v.type || ""} — ${v.budget || ""}`;
  // موافقة التسويق اختيارية — بنسجّلها بس لو العميل علّم عليها (ووقتها بوقت السيرفر)
  const consent = v.consent;
  const consentProps = consent ? { [P.consent]: { checkbox: true }, [P.consentAt]: { date: { start: new Date().toISOString() } } } : {};

  // إشعار مع كل عميل علشان ما يتنسيش (التكرار خلال 10 دقايق مش بيوصله). لو الإشعار فشل، الليد متسجل عادي
  const ping = (id, again) => notifyOwner(id, `🔔 ${again ? "عميل رجع يسأل تاني" : "عميل جديد"}: ${[name, phone, v.budget, v.type, v.city].filter(Boolean).join(" — ")}. كلّمه دلوقتي على واتساب.${v.picks ? ` اترشحله: ${v.picks}` : ""}`);

  try {
    const { rows, via } = await findByPhone(phone, v.rawPhone);

    // نفس الرقم اتعمله/اتحدّثله ليد من أقل من 10 دقايق → منعملش حاجة جديدة
    if (rows.some((pg) => Date.now() - Date.parse(pg.last_edited_time || pg.created_time || 0) < DEDUPE_MS)) {
      console.log(`[lead] DUPLICATE within 10 min phone=${mask(phone)} — skipped`);
      return res.status(200).json({ ok: true, result: "duplicate" });
    }

    if (rows.length) {
      // ---------- UPDATE (never touches الحالة) ----------
      const page = rows[0]; // oldest match
      const props = {};
      const titleKey = Object.keys(page.properties).find((k) => page.properties[k].type === "title");
      if (propIsEmpty(page.properties[titleKey])) props.title = { title: [{ text: { content: name } }] };
      if (propIsEmpty(page.properties[P.model])) props[P.model] = text(modelVal);
      if (propIsEmpty(page.properties[P.source])) props[P.source] = text(sourceVal);
      if (propIsEmpty(page.properties[P.section])) props[P.section] = text("عميل محتمل");

      const date = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Cairo" }); // YYYY-MM-DD
      const existing = await readNotes(page);
      const hasOld = plain(existing).trim().length > 0;
      const block = `— فورم الموقع (${date}):\n${notes}`;
      let rich = hasOld
        ? existing.map(writable).concat(chunks("\n\n" + block).map((c) => ({ type: "text", text: { content: c } })))
        : chunks(notes).map((c) => ({ type: "text", text: { content: c } }));
      if (rich.length > 100) { // Notion limit: 100 rich-text items → keep all text, drop formatting
        rich = chunks(plain(existing) + "\n\n" + block).map((c) => ({ type: "text", text: { content: c } }));
      }
      props[P.notes] = { rich_text: rich };
      Object.assign(props, consentProps); // موافقة جديدة بتتسجل، وعدم التعليم مش بيلغي موافقة قديمة

      await notion(`/pages/${page.id}`, "PATCH", { properties: props });
      console.log(`[lead] UPDATED existing row ${page.id} phone=${mask(phone)} via=${via} matches=${rows.length} filled=[${Object.keys(props).filter((k) => k !== P.notes).join(", ")}] + appended notes`);
      await Promise.all([countLead(), ping(page.id, true)]);
      return res.status(200).json({ ok: true, result: "updated" });
    }

    // ---------- CREATE (same as before, phone stored as 01XXXXXXXXX) ----------
    const created = await notion("/pages", "POST", {
      parent: { type: "data_source_id", data_source_id: DATA_SOURCE_ID },
      properties: {
        title: { title: [{ text: { content: name } }] },
        [P.phone]: { phone_number: phone },
        [P.section]: text("عميل محتمل"),
        [P.status]: { select: { name: "جديد" } },
        [P.source]: text(sourceVal),
        [P.model]: text(modelVal),
        [P.notes]: text(notes),
        [P.consent]: { checkbox: consent },
        ...(consent ? { [P.consentAt]: consentProps[P.consentAt] } : {}),
      },
    });
    console.log(`[lead] CREATED new row ${created.id} phone=${mask(phone)}`);
    await Promise.all([countLead(), ping(created.id)]);
    return res.status(200).json({ ok: true, result: "created" });
  } catch (e) {
    console.error("[lead] notion error", e.message, (e.detail && e.detail.code) || "");
    return fail(res, 502);
  }
};

module.exports.normalizePhone = normalizePhone;
