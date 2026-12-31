// ملف التقويم بتاع «تذكير الصيانة» (account.js → openRemind):
//   GET /api/mech?op=ics&t=<رقم النوع>&d=<ميعاد الصيانة>&r=<يوم التذكير>&b=<اسم الموتوسيكل>&u=<id>
// لازم ييجي من السيرفر: كروم على الآيفون بيفتح ملفات التقويم من رابط حقيقي بس.
// الميعاد نفسه محطوط في وقت التذكير (10 الصبح بتوقيت الموبايل) ومعاه تنبيه، ومفيش حاجة بتتخزن هنا.
// TYPES نفس الترتيب اللي في account.js
const TYPES = ["تغيير زيت", "فلتر", "فرامل", "تجديد رخصة", "كاوتش", "جنزير", "بطارية", "صيانة عامة"];
const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
const day = (v) => { const s = String(v || ""); if (!/^20\d\d-\d\d-\d\d$/.test(s)) return ""; const d = new Date(s + "T00:00:00Z"); return !isNaN(d) && d.toISOString().slice(0, 10) === s ? s : ""; };
const text = (s) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
// السطر في ملف التقويم أقصاه 75 بايت، والباقي بيكمّل في سطر جديد أوله مسافة
function fold(line) {
  const out = []; let cur = "", n = 0;
  for (const ch of line) { const b = Buffer.byteLength(ch); if (n + b > 74) { out.push(cur); cur = " "; n = 1; } cur += ch; n += b; }
  return out.concat(cur).join("\r\n");
}
module.exports = (req, res) => {
  const q = req.query || {}, due = day(q.d), at = day(q.r), type = /^\d$/.test(String(q.t)) ? TYPES[Number(q.t)] : "";
  if (!due || !at || at > due || !type) { res.statusCode = 400; res.setHeader("Content-Type", "text/plain; charset=utf-8"); return res.end("الرابط ناقص. ارجع لصفحة «بايكي» ودوس «فكّرني» تاني."); }
  const bike = String(q.b || "").replace(/[^\p{L}\p{N} .+-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 60);
  const uid = /^[a-z0-9]{4,12}$/.test(String(q.u)) ? q.u : "x", ymd = at.replace(/-/g, ""), [y, m, d] = due.split("-").map(Number);
  const title = `${type}${bike ? `: ${bike}` : ""}`, when = `الميعاد ${d} ${MONTHS[m - 1]} ${y}`;
  const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//YJ MOTORCYCLES//Garage//AR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "BEGIN:VEVENT",
    `UID:${uid}@yj-motor.space`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`, `DTSTART:${ymd}T100000`, `DTEND:${ymd}T103000`,
    `SUMMARY:${text(title)}`, `DESCRIPTION:${text(`${when}. لما تعملها سجّلها هنا: https://www.yj-motor.space/account`)}`, "URL:https://www.yj-motor.space/account",
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${text(title)}`, "TRIGGER:PT0S", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].map(fold).join("\r\n") + "\r\n";
  res.statusCode = 200;
  res.setHeader("Content-Type", "text/calendar; charset=utf-8");
  res.setHeader("Content-Disposition", 'inline; filename="yj-reminder.ics"');
  res.setHeader("Cache-Control", "private, no-store");
  res.end(body);
};
