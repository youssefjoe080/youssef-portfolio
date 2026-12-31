// تقرير «تحدي YJ» اليومي: مين كسب، مين بيلعب دلوقتي، والأيام اللي لسه محتاجة 8 بايكات.
//   node tools/ch-report.mjs [رابط الموقع]  →  JSON: { title, day, md, chat, rows, missing }
// بيقرا الرد العام بتاع الموقع بس (مفيهوش أسماء ولا أرقام). rows لجدول «كل الماتشات» في نوشن (صف لنهائي كل يوم)، ومفتاحه: d<رقم الجولة>.
const BASE = process.argv[2] || "https://www.yj-motor.space", DAY = 864e5, TZ = "Africa/Cairo";
const d = (t, o = { weekday: "long", day: "numeric", month: "long" }) => new Date(t).toLocaleDateString("ar-EG-u-nu-latn", { timeZone: TZ, ...o }).replace("،", "");
const iso = (t) => new Date(t).toLocaleDateString("sv-SE", { timeZone: TZ });
const votes = (n) => (n === 0 ? "من غير أصوات" : n === 1 ? "صوت واحد" : n === 2 ? "صوتين" : n <= 10 ? `${n} أصوات` : `${n} صوت`);
const txt = (e) => `${e.model}${e.year && !e.model.includes(String(e.year)) ? " " + e.year : ""} (#${e.ref})`;
// بايك من نوشن: منشن على صفحته (بيعرض الاسم لوحده، فالكود بعده). بايك من الملف الثابت: لينك صفحته على الموقع
const link = (e) => { const p = String(e.photo || "").match(/[?&]p=([0-9a-f]{32})/); return p ? `<mention url="https://app.notion.com/p/${p[1]}">${e.model}</mention> (#${e.ref})` : e.code ? `[${txt(e)}](https://www.yj-motor.space/b/${e.code})` : `**${txt(e)}**`; };

export function build(s) {
  const now = Date.parse(s.now), title = `تقرير ${d(now)}`, out = [], say = [], rows = [], todo = [];
  const add = (h, L, C) => { if (!L.length) return; out.push(`### ${h}`, "", ...L.map((x) => `- ${x}`), ""); if (C !== null) say.push(`**${h}**`, ...(C || L).map((x) => `- ${x}`), ""); };
  const of = (day, id) => day.bikes.find((e) => e.id === id), names = (day, f) => day.bikes.filter((e) => !e.out).map(f).join("، ");
  const row = (day, status) => { const a = of(day, day.a), b = of(day, day.b), w = day.winner && of(day, day.winner); return { key: `d${day.id}`, title: `نهائي ${d(day.ends)}: ${txt(a)} ضد ${txt(b)}`, cup: d(day.starts), round: "النهائي", date: iso(day.ends), a: txt(a), va: a.v2, b: txt(b), vb: b.v2, status, winner: w ? txt(w) : "", meets: w ? "بطل واي جي" : "" }; };

  // آخر نهائي بالنظام القديم (مرة واحدة، 1 يناير 2027): صفه في الجدول مفتاحه 1-7، والبايك 1 فيه هو 696
  const old = s.champs.find((e) => Date.parse(e.since) === Date.parse("2027-01-01T19:00:00Z"));
  if (old && now - Date.parse(old.since) < DAY) {
    const line = (f) => `${f(old)} كسب آخر نهائي بالنظام القديم: ${old.v} ضد ${old.vs}. ده أول بطل واي جي`;
    add("البطل", [line(link)], [line(txt)]);
    rows.push({ key: "1-7", status: "خلص", winner: txt(old), meets: "بطل واي جي", va: old.ref === 696 ? old.v : old.vs, vb: old.ref === 696 ? old.vs : old.v });
  }
  const L = s.last && now - Date.parse(s.last.ends) < DAY ? s.last : null;
  if (L) {
    const w = L.winner && of(L, L.winner), l = w && of(L, L.winner === L.a ? L.b : L.a), res = (f) => (w ? `${f(w)} كسب ${f(l)}: ${votes(w.v2)} ضد ${votes(l.v2)}${w.v2 === l.v2 ? " (تعادل، والكسبان حسب قاعدة التعادل)" : ""}` : "محدش صوّت في الجولة دي، فمفيش بطل");
    add("البطل", [res(link)], [res(txt)]);
    add("أصوات الجولة الأولى", [...L.bikes].sort((x, y) => y.v1 - x.v1).map((e) => `${link(e)}: ${votes(e.v1)}${e.id === L.a || e.id === L.b ? "، دخل النهائي" : ""}`), null);
    if (L.a) rows.push(row(L, "خلص"));
  }
  const D = s.day;
  if (D && now < Date.parse(D.cut)) add(`بيلعبوا دلوقتي، لحد ${d(D.cut)} الساعة 7 بالليل`, D.bikes.map((e) => link(e) + (e.out ? " (خرج)" : e.v1 ? `: ${votes(e.v1)}` : "")), [names(D, txt)]);
  else if (D && D.a) { const f2 = (f) => `${f(of(D, D.a))} (${votes(of(D, D.a).v2)}) ضد ${f(of(D, D.b))} (${votes(of(D, D.b).v2)})`; add("النهائي شغال لحد 9 بالليل", [f2(link)], [f2(txt)]); rows.push(row(D, "شغال دلوقتي")); }

  // الـ3 أيام الجاية: مختارة ولا لسه؟ أول جولة = النهارده لو الساعة لسه ما جتش 9، وإلا بكره
  const hour = Number(new Date(now).toLocaleString("en-US", { timeZone: TZ, hour: "numeric", hourCycle: "h23" })), first = Date.parse(iso(now) + "T12:00:00Z") + (hour >= 21 ? DAY : 0), missing = [];
  add("اللي جايين", [0, 1, 2].map((i) => { const t = first + i * DAY, n = s.next.find((x) => iso(x.starts) === iso(t)); if (!n) missing.push(iso(t)); return `${d(t)}: ${n ? names(n, link) : "لسه ما اخترتش الـ8"}`; }), null);
  if (missing[0] === iso(first)) todo.push(`اختار الـ8 بتوع ${d(first)} من صفحة الأدمن قبل 9 بالليل، وإلا مفيش جولة`);
  else if (missing.length) todo.push(`اختار الـ8 بتوع ${missing.map((x) => d(x + "T12:00:00Z")).join(" و")} من صفحة الأدمن`);
  if (L && L.winner) todo.push("نزّل كارت البطل استوري (دوس على البايك في صفحة التحدي)");
  add("المطلوب منك", todo);
  return { title, day: iso(now), md: [`## ${title}`, "", ...out].join("\n").trim(), chat: say.join("\n").trim(), rows, missing };
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const r = await fetch(`${BASE}/api/mech?op=ch-state&t=${Date.now()}`), s = await r.json();
  if (!r.ok || !s.ok) { console.error("الموقع مارجّعش بيانات التحدي", r.status); process.exit(1); }
  if (!s.daily) { console.error("التحدي اليومي مش شغال: ملف supabase/challenge-daily.sql ما اتشغّلش، أو النسخة الجديدة ما اترفعتش"); process.exit(1); }
  console.log(JSON.stringify(build(s), null, 1));
}
