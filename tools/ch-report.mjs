// تقرير تحدي YJ اليومي: مين لعب، مين كسب، ومين هيقابل مين.
//   node tools/ch-report.mjs [رابط الموقع]  →  JSON: { title, day, md, chat, rows }
// بيقرا الرد العام بتاع الموقع بس (مفيهوش أسماء ولا أرقام). rows لجدول «كل الماتشات» في نوشن، ومفتاح كل صف: رقم التحدي-رقم الماتش.
const BASE = process.argv[2] || "https://www.yj-motor.space", DAY = 864e5, TZ = "Africa/Cairo";
const ROUND = (slot) => (slot <= 4 ? "ربع النهائي" : slot <= 6 ? "نص النهائي" : "النهائي");
const LABEL = (slot) => (slot <= 4 ? `ربع ${slot}` : slot <= 6 ? `نص ${slot - 4}` : "النهائي");
const FROM = { 5: [1, 2], 6: [3, 4], 7: [5, 6] }, INTO = { 1: 5, 2: 5, 3: 6, 4: 6, 5: 7, 6: 7 };
const d = (t, o = { weekday: "long", day: "numeric", month: "long" }) => new Date(t).toLocaleDateString("ar-EG-u-nu-latn", { timeZone: TZ, ...o }).replace("،", "");
const iso = (t) => new Date(t).toLocaleString("sv-SE", { timeZone: TZ }).slice(0, 10);
const votes = (n) => (n === 0 ? "من غير أصوات" : n === 1 ? "صوت واحد" : n === 2 ? "صوتين" : n <= 10 ? `${n} أصوات` : `${n} صوت`);

export function build(s) {
  const now = Date.parse(s.now), W = s.week, all = [...((W && W.entries) || []), ...(s.next || []).flatMap((w) => w.entries), ...s.pool, ...(s.champ ? [s.champ] : []), ...((s.last && s.last.entries) || [])];
  const F = s.last ? { ...s.last, slot: 7 } : null; // نهائي التحدي اللي فات، لو التحدي الجديد خد مكانه
  const get = (id) => all.find((e) => e.id === id), txt = (e) => `${e.model}${e.year && !e.model.includes(String(e.year)) ? " " + e.year : ""} (#${e.ref})`;
  // منشن نوشن بيعرض اسم الصفحة لوحده، فالكود بيتكتب بعده
  const link = (e) => { const p = String(e.photo || "").match(/[?&]p=([0-9a-f]{32})/); return p ? `<mention url="https://app.notion.com/p/${p[1]}">${e.model}</mention> (#${e.ref})` : `**${txt(e)}**`; };
  const M = (W && W.matches) || [], at = (slot) => M.find((m) => m.slot === slot), over = (m) => Date.parse(m.ends) <= now, live = (m) => !over(m) && Date.parse(m.starts) <= now;
  // طرف الماتش: البايك لو اتعرف، وإلا «الكسبان من ربع 1»
  const side = (m, k, f) => { const e = get(k ? m.b : m.a); return e ? f(e) : FROM[m.slot] ? `الكسبان من ${LABEL(FROM[m.slot][k])}` : "لسه"; };
  // اللي كسب الماتش ده هيقابل مين في الدور اللي بعده؟
  const meets = (m, f) => { const n = at(INTO[m.slot]); if (!n) return m.winner ? "بطل التحدي" : ""; const k = FROM[n.slot][0] === m.slot ? 1 : 0; return side(n, k, f); };
  const rows = M.map((m) => ({
    key: `${W.id}-${m.slot}`, title: `${LABEL(m.slot)}: ${side(m, 0, txt)} ضد ${side(m, 1, txt)}`, cup: d(W.starts), round: ROUND(m.slot), date: iso(m.starts), a: side(m, 0, txt), b: side(m, 1, txt),
    va: over(m) || live(m) ? m.va : null, vb: over(m) || live(m) ? m.vb : null, status: over(m) ? "خلص" : live(m) ? "شغال دلوقتي" : "لسه", winner: m.winner ? txt(get(m.winner)) : "", meets: m.winner || live(m) ? meets(m, txt) : "",
  }));
  if (F) rows.push({ key: "", title: `النهائي: ${txt(get(F.a))} ضد ${txt(get(F.b))}`, cup: d(Date.parse(F.ends) - 3 * DAY), round: ROUND(7), date: iso(F.starts), a: txt(get(F.a)), b: txt(get(F.b)), va: F.va, vb: F.vb, status: "خلص", winner: txt(get(F.winner)), meets: "بطل التحدي" }); // من غير مفتاح: بيتحدّث بالعنوان
  const title = `تقرير ${d(now)}`, out = [], say = [];
  const add = (h, L, C) => { if (!L.length) return; out.push(`### ${h}`, "", ...L.map((x) => `- ${x}`), ""); say.push(`**${h}**`, ...(C || L).map((x) => `- ${x}`), ""); };
  const res = (m, f) => { const w = get(m.winner), l = get(m.winner === m.a ? m.b : m.a), hi = m.winner === m.a ? m.va : m.vb, lo = m.winner === m.a ? m.vb : m.va; return w && l ? `${f(w)} كسب ${f(l)}: ${votes(hi)} ضد ${votes(lo)}${hi === lo ? " (تعادل، والدور كمّل حسب قاعدة التعادل)" : ""}` : `${LABEL(m.slot)}: من غير كسبان`; };
  const pair = (m, f) => `${LABEL(m.slot)}: ${side(m, 0, f)} ضد ${side(m, 1, f)}`;
  const both = (h, ms, fn) => add(h, ms.map((m) => fn(m, link)), ms.map((m) => fn(m, txt)));
  const done = [...(F ? [F] : []), ...M].filter((m) => over(m) && now - Date.parse(m.ends) < DAY), on = M.filter(live), soon = M.filter((m) => !over(m) && !live(m));

  both("مين كسب", done, (m, f) => res(m, f) + (m.winner && INTO[m.slot] ? `. هيقابل ${meets(m, f)}` : m.winner ? ". ده بطل التحدي" : ""));
  both("بيلعبوا دلوقتي", on, (m, f) => `${pair(m, f)}. لحد ${d(m.ends)} الساعة 9 بالليل`);
  if (s.champ) add("آخر بطل", [link(s.champ)], [txt(s.champ)]);
  if (soon.length) { const t = Math.min(...soon.map((m) => Date.parse(m.starts))), n = soon.filter((m) => Date.parse(m.starts) === t); both(`اللي بعده: ${ROUND(n[0].slot)}، ${d(t)} الساعة 9 بالليل`, n, pair); }
  for (const w of s.next || []) { const L = [0, 2, 4, 6].map((i) => w.entries.slice(i, i + 2)).filter((x) => x.length === 2); add(`تحدي ${d(w.starts)} (القرعة اتعملت)`, L.map(([a, b]) => `${link(a)} ضد ${link(b)}`), L.map(([a, b]) => `${txt(a)} ضد ${txt(b)}`)); }
  // الطابور: كل 8 تحدي
  const q = s.queue || s.pool, Q = [];
  for (let i = 0; i < q.length; i += 8) { const g = q.slice(i, i + 8), wait = g.filter((e) => e.wait).length, L = (f) => `تحدي ${d((s.starts || [])[i / 8] || s.next_start)}، ${g.length} من 8${wait ? ` (${wait} مستني موافقتك)` : ""}: ${g.filter((e) => !e.wait).map(f).join("، ") || "لسه محدش اتوافق عليه"}`; Q.push([L(link), L(txt)]); }
  if ("room" in s) { const t = s.room ? `التسجيل مفتوح، فاضل ${s.room === 1 ? "مكان واحد" : s.room === 2 ? "مكانين" : s.room < 11 ? `${s.room} أماكن` : `${s.room} مكان`} ويقفل لوحده` : "التسجيل قفل، الأماكن كلها اتملت"; Q.push([t, t]); }
  add("الدور", Q.map((x) => x[0]), Q.map((x) => x[1]));
  const todo = [];
  if (on.length) todo.push(`دخّل أصوات الواتساب قبل ${d(on[0].ends)} الساعة 9 بالليل من صفحة إدارة التحدي`);
  if (done.length) todo.push("ابعت للكسبان والخسران النتيجة على الواتساب (رقم كل واحد في صفحته في نوشن)");
  const w = q.filter((e) => e.wait).length; if (w) todo.push(`راجع ${w === 1 ? "بايك واحد مستني" : w === 2 ? "بايكين مستنيين" : `${w} بايكات مستنيين`} موافقتك`);
  add("المطلوب منك", todo);
  return { title, day: iso(now), md: [`## ${title}`, "", ...out].join("\n").trim(), chat: say.join("\n").trim(), rows };
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const r = await fetch(`${BASE}/api/mech?op=ch-state&t=${Date.now()}`), s = await r.json();
  if (!r.ok || !s.ok) { console.error("الموقع مارجّعش بيانات التحدي", r.status); process.exit(1); }
  console.log(JSON.stringify(build(s), null, 1));
}
