// Saves website form requests ("اخترلي بايك" / "دوّرلي على بايك") as potential customers
// in the Notion Motorcycle CRM — as an UPSERT on the phone number:
//   - same person (same phone, any format) submits again → update the existing row
//   - new phone → create a new row (exactly like before)
// Needs the NOTION_TOKEN environment variable in Vercel (a Notion internal integration
// that has access to the Motorcycle CRM database).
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

// ---------- handler ----------
module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ ok: false });
  if (!process.env.NOTION_TOKEN) return res.status(500).json({ ok: false, error: "missing token" });

  let b = req.body || {};
  if (typeof b === "string") { try { b = JSON.parse(b); } catch { b = {}; } }

  if (b.website) return res.status(200).json({ ok: true }); // bot filled the hidden field
  const name = String(b.name || "").trim().slice(0, 60);
  const rawPhone = String(b.phone || "").trim();
  const phone = normalizePhone(rawPhone);
  if (!name || !isEgyptMobile(phone)) return res.status(400).json({ ok: false, error: "invalid" });

  const line = (label, v) => (v ? `${label}: ${String(v).slice(0, 200)}` : null);
  const notes = [
    line("من", b.source),
    line("النوع", b.type || "—"),
    line("الميزانية", b.budget || "—"),
    line("الخبرة", b.experience),
    line("الاستخدام", b.use || "—"),
    line("المحافظة", b.city || "—"),
    line("محتاج", b.needs),
    line("اترشحله", b.picks),
  ].filter(Boolean).join("\n");
  const sourceVal = b.source ? `الموقع — ${String(b.source).slice(0, 40)}` : "الموقع";
  const modelVal = b.model || `${b.type || ""} — ${b.budget || ""}`;
  // موافقة التسويق اختيارية — بنسجّلها بس لو العميل علّم عليها (ووقتها بوقت السيرفر)
  const consent = b.marketing_consent === true || b.marketing_consent === "1" || b.marketing_consent === "true";
  const consentProps = consent ? { [P.consent]: { checkbox: true }, [P.consentAt]: { date: { start: new Date().toISOString() } } } : {};

  try {
    const { rows, via } = await findByPhone(phone, rawPhone.replace(/[^\d+]/g, ""));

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
    return res.status(200).json({ ok: true, result: "created" });
  } catch (e) {
    console.error("[lead] notion error", e.message, JSON.stringify(e.detail || {}));
    return res.status(502).json({ ok: false });
  }
};

module.exports.normalizePhone = normalizePhone;
