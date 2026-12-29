// ====== «تحدي YJ» (/challenge) ======
// الحالة من /api/mech?op=ch-state. صوت جوجل: challenge_vote في Supabase بحساب صاحبه (الحماية هناك مش هنا).
(function () {
  const root = document.getElementById("ch");
  if (!root) return;
  const board = $("#chBoard"), dlg = $("#chDlg");
  const L = window.YJLogin; // login.js
  const LINK = "https://www.yj-motor.space/challenge";
  const say = (t) => {
    if (dlg.open) { // الشباك بيغطي التوست، فالرسالة بتتكتب جواه
      let n = $("#chNote"); if (!n) { n = document.createElement("p"); n.id = "chNote"; n.className = "ch-note"; n.setAttribute("role", "alert"); dlg.append(n); }
      n.textContent = t; return;
    }
    const el = $("#toast"); el.textContent = t; el.classList.add("show"); clearTimeout(say.t); say.t = setTimeout(() => el.classList.remove("show"), 2600);
  };
  const store = { get: (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* وضع التصفح الخاص */ } } };

  let S = null, skew = 0, mine = {}, results = {}; // results: العدد اللي رجع مع صوتي (أحدث من كاش الصفحة)
  const now = () => Date.now() + skew;
  const cairo = (iso, o) => new Date(iso).toLocaleString("ar-EG-u-nu-latn", { timeZone: "Africa/Cairo", ...o });
  const dayTxt = (iso) => cairo(iso, { weekday: "long", day: "numeric", month: "long" }).replace("،", "");
  const hourTxt = (iso) => { const h = +new Date(iso).toLocaleString("en-US", { timeZone: "Africa/Cairo", hour: "numeric", hourCycle: "h23" }), m = +new Date(iso).toLocaleString("en-US", { timeZone: "Africa/Cairo", minute: "numeric" }); return `${h % 12 || 12}${m ? ":" + String(m).padStart(2, "0") : ""} ${h < 5 || h >= 19 ? "بالليل" : h < 12 ? "الصبح" : h < 17 ? "الضهر" : "المغرب"}`; };
  const full = (e) => `${e.model}${e.year && !e.model.includes(e.year) ? " " + e.year : ""}`;
  // اسم قصير للأماكن الضيقة: من غير الماركة والأقواس
  const short = (e) => e.model.replace(/\s*\([^)]*\)/g, "").replace(/^(honda|yamaha|suzuki|kawasaki|bmw|ktm|benelli|ducati|triumph|harley[- ]davidson|aprilia|sym|bajaj|tvs)\s+(?=\S)/i, "") || e.model;
  const by = (e) => (e.code ? `<a href="/b/${e.code}">معروض للبيع، شوفه</a>` : `كود <span dir="ltr">#${Number(e.ref)}</span>`);
  const ROUND = (slot) => (slot <= 4 ? "ربع النهائي" : slot <= 6 ? "نص النهائي" : "النهائي");
  const votesN = (n) => (n === 1 ? "صوت واحد" : n === 2 ? "صوتين" : n >= 3 && n <= 10 ? `${n} أصوات` : `${n.toLocaleString("en-US")} صوت`);
  const bikesN = (n) => (n === 1 ? "بايك واحد" : n === 2 ? "بايكين" : n <= 10 ? `${n} بايكات` : `${n} بايك`);

  // ---------- الحالة ----------
  async function load() {
    const r = await fetch("/api/mech?op=ch-state"); const d = await r.json();
    if (!d.ok) throw new Error(d.error || "state");
    if (d.configured) { S = d; const at = Date.parse(d.now); if (Math.abs(at - Date.now()) > 90e3) skew = at - Date.now(); }
    return d;
  }
  const entry = (id) => (S.week && S.week.entries.find((e) => e.id === id)) || null;
  const liveNow = () => (S.week ? S.week.matches.filter((m) => !m.winner && Date.parse(m.starts) <= now() && now() < Date.parse(m.ends)) : []); // ربع النهائي: 4 ماتشات مع بعض
  const seen = (m) => !!mine[m.id];
  // الكاش متأخر ثواني عن صوتي؟ منعرضش صفر لحد لسه مصوّت
  const counts = (m) => { const r = results[m.id]; if (r && r.va + r.vb > m.va + m.vb) return r; return mine[m.id] && !(mine[m.id] === m.a ? m.va : m.vb) ? { va: m.va + (mine[m.id] === m.a), vb: m.vb + (mine[m.id] === m.b) } : m; };
  const pct = (m) => { const c = counts(m), t = c.va + c.vb; const a = t ? Math.round((c.va / t) * 100) : 50; return { a, b: 100 - a, va: c.va, vb: c.vb, t, d: Math.abs(c.va - c.vb), top: c.va > c.vb ? "a" : c.vb > c.va ? "b" : "" }; };

  const pic = (e, eager) => `<img src="${esc(e.photo)}" alt="${esc(full(e))}"${eager ? "" : ' loading="lazy"'} decoding="async" />`;
  const cardBtn = (e) => `<button type="button" class="ch-link" data-card="${e.id}">كارت البايك للاستوري</button>`;

  // مفيش جديد؟ منرسمش تاني. النتيجة اتغيرت؟ الصور اللي اتحمّلت بترجع مكانها، علشان متترمّش مع كل صوت
  const put = (el, h) => {
    if (el.chHtml === h) return;
    const old = {}; el.querySelectorAll("img").forEach((i) => { (old[i.src] = old[i.src] || []).push(i); });
    el.innerHTML = el.chHtml = h;
    el.querySelectorAll("img").forEach((i) => { const o = (old[i.src] || []).pop(); if (o) { o.alt = i.alt; i.replaceWith(o); } });
  };

  // ---------- الأماكن ----------
  // الدور كله من السيرفر (اللي اتوافق عليه واللي مكانه محجوز لحد الموافقة)، والمواعيد الفاضية (S.starts): كل 8 تحدي
  const line = () => S.queue || S.pool;
  const cupOn = () => !!S.week && Date.parse(S.week.matches[6].ends) > now();
  const cupOf = (n) => dayTxt((S.starts || [])[Math.floor(n / 8)] || S.next_start);
  const leftN = (n) => `فاضل ${n === 1 ? "مكان واحد" : n === 2 ? "مكانين" : n + " أماكن"}`;
  // التسجيل بيقفل لوحده لما آخر تحدي مفتوح يتملي (S.room من السيرفر: فاضل كام مكان. مش موجود = مفتوح على طول)
  const shut = () => S.room === 0, lastRoom = () => S.room > 0 && S.room <= 8;
  const slots = (got) => `<ol class="ch-slots">${Array.from({ length: 8 }, (_, i) => got[i] && got[i].wait ? `<li class="held"><span>محجوز</span></li>` : got[i]
      ? `<li class="on"><button type="button" data-card="${got[i].id}" aria-label="كارت ${esc(full(got[i]))}">${pic(got[i], true)}<b dir="ltr">${esc(short(got[i]))}</b></button></li>`
      : shut() ? `<li class="off"><span aria-hidden="true">${i + 1}</span></li>` : `<li><a href="#join" aria-label="مكان ${i + 1} فاضي، دخّل بايكك"><span aria-hidden="true">${i + 1}</span></a></li>`).join("")}</ol>`;
  // التحديات اللي بعد اللي على الشاشة: اللي قرعته اتعملت، واللي كمل، واللي لسه بيتجمع
  function nextCups() {
    const sec = $("#chNextSec"), box = (day, note, got) => `<div class="ch-next"><div class="sec-h"><h2>تحدي ${day}</h2></div><p class="ch-lead">${note}</p>${slots(got)}</div>`;
    let h = (S.next || []).map((w) => box(dayTxt(w.starts), "الـ8 كملوا، والقرعة اتعملت.", w.entries)).join("");
    const q = line(), n = q.length;
    if (cupOn() || n >= 8) for (let i = cupOn() ? 0 : 8; i <= n; i += 8) {
      const got = q.slice(i, i + 8), left = 8 - got.length;
      if (shut()) { if (got.length) h += box(cupOf(i), left ? "مكانهم محفوظ. الباقي بيدخل لما التسجيل يفتح تاني." : "اتملى.", got); continue; }
      h += box(cupOf(i), left === 8 ? "الأماكن الـ8 لسه فاضية. احجز مكانك من دلوقتي." : left ? `${leftN(left)}${left === S.room ? "، وبعدهم التسجيل بيقف" : ""}.` : `اتملى. اللي يسجّل دلوقتي يلعب ${cupOf(n)}.`, got)
        + (left && cupOn() ? `<a class="btn btn-primary ch-go" href="#join">احجز مكانك في تحدي ${cupOf(i)}</a>` : ""); // قبل القرعة الزرار موجود فوق
    }
    put(sec, h); sec.hidden = !h;
  }

  // ---------- 1) لسه بنجمع ----------
  function collecting() {
    if (shut() && line().length < 8) return `<div class="ch-box"><h2>التسجيل وقف دلوقتي</h2><p class="ch-lead">التحدي الجاي هيتعلن هنا وعلى تيك توك YJ.</p>${line().length ? slots(line()) : ""}</div>`;
    const n = line().length, got = line().slice(0, 8), left = 8 - got.length, held = got.some((e) => e.wait);
    return `<div class="ch-box">
      <h2>${left ? "لسه بنجمع الـ8 موتوسيكلات" : held ? "الأماكن الـ8 اتحجزت" : "الـ8 موتوسيكلات كملوا"}</h2>
      <p class="ch-lead">${left ? (left === 8 ? "الأماكن الـ8 لسه فاضية. ابعت بايكك وخد مكانك." : `${leftN(left)}${left === S.room ? "، وبعدهم التسجيل بيقف" : ""}.`) : `القرعة بينهم قبل أول ماتش${Date.parse(S.next_start) - now() > 864e5 ? " بيوم" : ""}. ${shut() ? "التسجيل وقف، والأماكن كلها اتملت." : lastRoom() ? `${leftN(S.room)} في تحدي ${cupOf(n)}، وبعدهم التسجيل بيقف.` : `التسجيل لسه مفتوح لتحدي ${cupOf(n)}.`}`}</p>
      <dl class="ch-facts">
        <div><dt>شاركوا لحد دلوقتي</dt><dd>${S.joined ? bikesN(S.joined) : "لسه محدش"}</dd></div>
        <div><dt>التحدي يبدأ</dt><dd>${dayTxt(S.next_start)}<small>الساعة ${hourTxt(S.next_start)}</small></dd></div>
      </dl>
      ${slots(got)}
      ${shut() ? "" : `<a class="btn btn-primary ch-go" href="#join">${left ? "دخّل بايكك التحدي" : `احجز مكانك في تحدي ${cupOf(n)}`}</a>`}
    </div>`;
  }

  // ---------- 2) القرعة اتعملت ولسه ما بدأش ----------
  function upcoming() {
    const es = S.week.matches.slice(0, 4).flatMap((m) => [entry(m.a), entry(m.b)]).filter(Boolean);
    return `<div class="ch-box">
      <div class="ch-line"><b>التحدي يبدأ ${dayTxt(S.week.starts)}، الساعة ${hourTxt(S.week.starts)}</b><span class="ch-clock">فاضل <bdi dir="ltr" data-to="${S.week.starts}"></bdi></span></div>
      <p class="ch-lead">بايكك هنا؟ دوس عليه ونزّل الكارت بتاعه استوري، علشان صحابك يجهزوا يصوّتوا له.</p>
      ${slots(es)}
    </div>`;
  }

  // ---------- 3) الماتشات الشغالة ----------
  function side(m, e, k, mode) {
    if (!e) return `<div class="ch-side"></div>`;
    const p = pct(m), voted = mine[m.id] === e.id;
    return `<div class="ch-side${voted ? " mine" : ""}">
      <div class="ch-pic">${pic(e, [1, 5, 7].includes(m.slot))}${mode && p.top === k ? `<span class="ch-tag ch-win">كسبان دلوقتي</span>` : ""}${voted ? `<span class="ch-tag">صوتك</span>` : ""}</div>
      <b class="ch-name" dir="ltr">${esc(full(e))}</b>
      <small class="ch-by">${by(e)}</small>
      ${mode === "vote" ? `<button type="button" class="btn btn-primary" data-vote="${e.id}">صوّت له</button>` : ""}
      ${cardBtn(e)}
    </div>`;
  }
  // النتيجة قدام الكل، صوّت أو لسه: عدد أصوات كل بايك فوق صورته، والفرق في النص
  const size = (p) => { const n = Math.max(p.va, p.vb); return n > 999 ? " n4" : n > 99 ? " n3" : ""; };
  function score(m) {
    const p = pct(m), cell = (k) => `<div class="${p.top === k ? "top" : ""}"><b>${p["v" + k].toLocaleString("en-US")}</b><small>${p.t ? p[k] : 0}%</small></div>`;
    return `<div class="ch-score${size(p)}" role="group" aria-label="النتيجة دلوقتي">${cell("a")}<span>${p.d ? `فرق ${votesN(p.d)}` : p.t ? "تعادل" : "النتيجة"}</span>${cell("b")}</div>
      <div class="ch-bar" aria-hidden="true">${p.t ? `<i class="${p.top === "a" ? "top" : ""}" style="width:${p.a}%"></i><i class="${p.top === "b" ? "top" : ""}" style="width:${p.b}%"></i>` : ""}</div>`;
  }
  function versus(m) {
    const a = entry(m.a), b = entry(m.b), mode = seen(m) ? "res" : "vote";
    return `${score(m)}<div class="ch-vs">${side(m, a, "a", mode)}<span class="ch-x" aria-hidden="true">ضد</span>${side(m, b, "b", mode)}</div>`;
  }
  function match(m, many) {
    const p = pct(m);
    const note = mine[m.id] ? "صوتك اتسجّل. ابعت الماتش لصحابك قبل ما الوقت يخلص."
      : p.t ? p.d ? "لسه ممكن تتقلب. صوّت قبل ما الوقت يخلص." : "تعادل. صوتك هو اللي هيفرق." : "لسه محدش صوّت. ابدأ إنت.";
    return `<div class="ch-box ch-match" data-m="${m.id}">
      ${many ? `<h3 class="ch-mn">ماتش ${m.slot <= 4 ? m.slot : m.slot - 4}</h3>` : ""}
      ${versus(m)}
      <p class="ch-note">${note}</p>
      <button type="button" class="btn ${seen(m) ? "btn-light" : "btn-ghost"} ch-go" data-share="${m.id}">ابعت الماتش لصحابك</button>
    </div>`;
  }
  function live(ms) {
    const n = ms.length, done = ms.filter(seen).length;
    const lead = n === 1 ? "آخر ماتش. اللي يكسب هو بطل التحدي." : done === n ? `صوّتت في الـ${n} ماتشات. ${ms[0].slot <= 4 ? "نص النهائي" : "النهائي"} يبدأ أول ما الوقت يخلص.` : done ? `صوّتت في ${done} من ${n}. كمّل الباقي.` : `${n === 2 ? "ماتشين" : n + " ماتشات"} مع بعض، وليك صوت في كل ماتش.`;
    return `<div class="ch-now"><div class="ch-line"><h2>${ROUND(ms[0].slot)}</h2><span class="ch-clock">باقي <bdi dir="ltr" data-to="${ms[0].ends}"></bdi></span></div><p class="ch-lead">${lead}</p></div><div class="ch-ms${n > 1 ? " many" : ""}">${ms.map((m) => match(m, n > 1)).join("")}</div>`;
  }

  // ---------- 4) البطل ----------
  function champion(e) {
    return `<div class="ch-box ch-champ"><div class="ch-pic">${pic(e, true)}</div>
      <div><span class="ch-tag">${cupOn() ? "بطل التحدي اللي فات" : "بطل التحدي"}</span><h2 dir="ltr">${esc(full(e))}</h2><p class="ch-by">${by(e)}</p>${cardBtn(e)}</div></div>`;
  }

  function table() {
    const sec = $("#chTableSec"); sec.hidden = !S.week; if (!S.week) return;
    let round = "";
    put($("#chTable"), S.week.matches.map((m) => {
      const a = entry(m.a), b = entry(m.b), on = liveNow().includes(m), done = !!m.winner, p = pct(m), r = ROUND(m.slot), head = r !== round ? `<li class="ch-round">${r}، ${dayTxt(m.starts)}</li>` : "", tag = [m.slot < 7 && `ماتش ${m.slot <= 4 ? m.slot : m.slot - 4}`, on && "شغال دلوقتي"].filter(Boolean).join("، "); round = r;
      const from = { 5: [1, 2], 6: [3, 4], 7: [1, 2] }[m.slot];
      const who = (e, i) => (e ? `<span class="ch-who${m.winner === e.id ? " win" : ""}${done && m.winner !== e.id ? " lost" : ""}">${pic(e)}<b dir="ltr">${esc(short(e))}</b>${on && p.top === (i ? "b" : "a") ? `<small class="lead">كسبان</small>` : done ? `<small>${e.out ? "خرج" : p.t ? p[i ? "b" : "a"] + "%" : "من غير أصوات"}</small>` : ""}</span>`
        : `<span class="ch-who tbd"><i aria-hidden="true"></i><b>كسبان ${m.slot === 7 ? "نص النهائي" : "ماتش"} ${from[i]}</b></span>`);
      return `${head}<li class="ch-row${on ? " on" : ""}">${tag ? `<small>${tag}</small>` : ""}<div>${who(a, 0)}${(on || done) && p.t ? `<em class="ch-res${size(p)}"><b>${p.va}</b><i>-</i><b>${p.vb}</b></em>` : "<em>ضد</em>"}${who(b, 1)}</div></li>`;
    }).join(""));
  }

  // يوم كل دور في الشرح: من ميعاد التحدي نفسه
  function days() {
    const t = Date.parse(cupOn() ? S.week.starts : S.next_start);
    document.querySelectorAll("[data-day]").forEach((el) => { el.textContent = cairo(t + el.dataset.day * 864e5, { weekday: "long" }); });
  }

  function render() {
    const ms = liveNow(), soon = S.week && Date.parse(S.week.starts) > now(), champ = S.champ ? champion(S.champ) : "";
    put(board, ms.length ? live(ms) + champ : soon ? upcoming() + champ : champ + collecting());
    const off = shut() && !sent; $("#chShut").hidden = !off; if (!sent) form.hidden = $("#join > .ch-lead").hidden = off;
    $("#chJoinH").textContent = off ? "التسجيل وقف دلوقتي" : sent ? "بايكك في التحدي" : cupOn() || line().length >= 8 ? `دخّل بايكك تحدي ${cupOf(line().length)}` : "دخّل بايكك التحدي";
    days(); table(); nextCups(); tick();
  }

  // العدّ التنازلي. لما يوصل صفر بنجيب الحالة من جديد
  let asked = 0;
  function tick() {
    document.querySelectorAll("#chBoard [data-to]").forEach((el) => {
      const s = Math.max(0, Math.floor((Date.parse(el.dataset.to) - now()) / 1000)), d = Math.floor(s / 86400), z = (n) => String(n).padStart(2, "0");
      el.textContent = `${z(Math.floor(s / 3600) % 24)}:${z(Math.floor(s / 60) % 60)}:${z(s % 60)}`;
      if (d) el.textContent = `${d === 1 ? "يوم" : d === 2 ? "يومين" : d <= 10 ? d + " أيام" : d + " يوم"} و${el.textContent}`;
      el.dir = d ? "rtl" : "ltr";
      if (!s && now() - asked > 8000) { asked = now(); setTimeout(refresh, 1500); }
    });
  }
  setInterval(tick, 1000);
  const refresh = () => load().then((d) => { if (d.configured && !dlg.open) render(); }).catch(() => {});
  setInterval(() => { if (!document.hidden && S && liveNow().length) refresh(); }, 30000);

  // ---------- التصويت ----------
  const VERR = { not_started: "الماتش لسه ما بدأش.", match_over: "الماتش ده خلص.", google_required: "لازم تدخل بحساب جوجل علشان تصوّت.", bad_match: "الماتش اتغيّر. حدّثنا الصفحة، جرّب تاني." };

  const FAIL = "الدخول بجوجل ما كملش. جرّب تاني.";
  // null = لازم يدخل بجوجل. مشكلة النت بترمي خطأ بعد 3 محاولات (الصوت بيتسجّل مرة واحدة مهما اتكرر الطلب)
  const send = (match, id) => L.again(async () => {
    const c = await L.client(), { data: { session } } = await c.auth.getSession();
    if (!session) return null;
    const { data, error } = await c.rpc("challenge_vote", { p_match: match, p_entry: id });
    if (!error) return { data };
    if (/login_required|JWT/i.test(error.message)) return null;
    const k = Object.keys(VERR).find((x) => String(error.message).includes(x));
    if (k) return { no: VERR[k] };
    throw error;
  });
  let casting = false;
  async function cast(m, id, now) { // now: راجع من جوجل، فالشباك بيظهر على طول
    if (casting) return; casting = true;
    const wait = () => open(`<h2 id="chDlgH">بنسجّل صوتك لـ <bdi dir="ltr">${esc(full(entry(id)))}</bdi></h2><p class="ch-lead">ثواني وهيظهر في النتيجة.</p><div class="ch-load" aria-hidden="true"></div>`);
    const t = setTimeout(wait, now ? 0 : 500); let r;
    try { r = await L.late(send(m.id, id), 40000); }
    catch (e) {
      console.warn("[challenge] vote", e);
      open(`<h2 id="chDlgH">صوتك لسه ما اتسجّلش</h2><p class="ch-lead">النت ضعيف. دوس «كمّل صوتي» وهنجرّب تاني من مكان ما وقفت.</p><button type="button" class="btn btn-light" id="chRetry">كمّل صوتي</button>`);
      $("#chRetry").onclick = () => cast(m, id, true); return;
    } finally { clearTimeout(t); casting = false; }
    if (!r) return ask(m, id, now ? FAIL : "");
    store.set("ch_vote", null);
    if (dlg.open) dlg.close();
    if (r.no) { say(r.no); return refresh(); }
    const data = r.data, match = m.id;
    mine[match] = Number(data.mine); results[match] = { va: Number(data.va), vb: Number(data.vb) };
    render(); sale(entry(mine[match]));
    const next = board.querySelector("[data-vote]");
    say(mine[match] !== id ? "إنت مصوّت للبايك التاني في الماتش ده قبل كده" : next ? "صوتك اتسجّل. فيه ماتش تاني مستنيك" : "صوتك اتسجّل");
    if (next) setTimeout(() => { const m = !dlg.open && board.querySelector("[data-vote]"); if (m) m.closest(".ch-match").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); }, 1600); // يشوف نتيجته، وبعدها الماتش اللي لسه
  }
  function vote(id) {
    const m = liveNow().find((x) => x.a === id || x.b === id); if (!m) return refresh();
    if (L.saved()) return cast(m, id);
    ask(m, id);
  }

  const close = `<button type="button" class="ch-close" data-close aria-label="قفل">×</button>`;
  const open = (h) => { dlg.innerHTML = close + h; if (!dlg.open) dlg.showModal(); };
  function ask(m, id, note) {
    const e = entry(id);
    open(`<h2 id="chDlgH">صوتك لـ <bdi dir="ltr">${esc(full(e))}</bdi></h2>
      <p class="ch-lead">صوت واحد ليك في كل ماتش، علشان محدش يغش.</p>
      ${L.inApp ? `<p class="ch-lead">التصويت بحساب جوجل، وجوجل مش بيفتح من جوه التطبيق ده. دوس <b>•••</b> فوق واختار «افتح في المتصفح»، أو انسخ اللينك وافتحه في كروم أو سفاري.</p><p class="ch-url" dir="ltr">${LINK.slice(12)}</p><button type="button" class="btn btn-light" id="chCopy">انسخ لينك الصفحة</button>`
        : `<a class="btn btn-light" id="chGoogle">${G}<span>صوّت بحساب جوجل</span></a>`}`);
    const g = $("#chGoogle"), cp = $("#chCopy");
    if (note) say(note);
    if (g) L.button(g, "/challenge", say, () => store.set("ch_vote", { m: m.id, e: id, at: Date.now() }));
    if (cp) cp.onclick = () => copy(LINK, cp);
  }
  const G = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.2a5.3 5.3 0 0 1-2.3 3.5v2.9h3.7c2.2-2 3.4-5 3.4-8.6z"/><path fill="#34A853" d="M12 23.5c3.1 0 5.7-1 7.6-2.8l-3.7-2.9a7 7 0 0 1-10.4-3.7H1.7v3A11.5 11.5 0 0 0 12 23.5z"/><path fill="#FBBC05" d="M5.5 14.1a6.9 6.9 0 0 1 0-4.4v-3H1.7a11.5 11.5 0 0 0 0 10.4z"/><path fill="#EA4335" d="M12 5.1c1.7 0 3.2.6 4.4 1.7l3.3-3.3A11.5 11.5 0 0 0 1.7 6.7l3.8 3A6.9 6.9 0 0 1 12 5.1z"/></svg>`;
  async function copy(t, b) {
    try { await navigator.clipboard.writeText(t); }
    catch (e) { // متصفحات التطبيقات بتمنع النسخ العادي
      const i = document.createElement("textarea"); i.value = t; i.readOnly = true; b.before(i); i.select(); i.setSelectionRange(0, t.length); let ok = false;
      try { ok = document.execCommand("copy"); } catch (x) { /* ignore */ } i.remove();
      if (!ok) return say("النسخ مقفول هنا. دوس مطوّل على اللينك وانسخه.");
    }
    b.textContent = "اتنسخ. افتحه في كروم أو سفاري";
  }

  function share(id) {
    const m = liveNow().find((x) => x.id === id); if (!m) return;
    const t = `${full(entry(m.a))} ضد ${full(entry(m.b))} في تحدي YJ. صوّت للأحسن:`;
    if (navigator.share) navigator.share({ text: t, url: LINK }).catch(() => {});
    else location.href = `https://wa.me/?text=${encodeURIComponent(t + "\n" + LINK)}`;
  }

  // ---------- كارت الاستوري (1080×1920) ----------
  const loadPic = (url) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("photo")); i.src = url; });
  async function drawCard(e, champ) {
    const W = 1080, H = 1920, c = document.createElement("canvas"), g = c.getContext("2d"); c.width = W; c.height = H;
    const F = (w, s) => `${w} ${s}px Alexandria, sans-serif`;
    const [im] = await Promise.all([loadPic(e.photo), document.fonts.load(F(800, 60), "تحدي"), document.fonts.load(F(800, 60), "YJ 600"), document.fonts.load(`900 60px "YJ Logo"`, "YJ")]);
    const cover = (x, y, w, h, fy) => { const k = Math.max(w / im.width, h / im.height), iw = im.width * k, ih = im.height * k; g.drawImage(im, x + (w - iw) / 2, y + (h - ih) * fy, iw, ih); };
    const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };
    g.fillStyle = "#0b0b0d"; g.fillRect(0, 0, W, H);
    // خلفية من نفس الصورة، ضبابية وغامقة
    g.save(); if ("filter" in g) { g.filter = "blur(50px) brightness(.32)"; cover(-80, -80, W + 160, H + 160, .5); } g.restore();
    // اللوجو
    g.save(); g.translate(W / 2, 236); g.transform(1, 0, -.12, 1, 0, 0); g.fillStyle = "#e11d2e"; rr(-92, -62, 184, 124, 30); g.fill(); g.restore();
    g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.font = `900 84px "YJ Logo", sans-serif`; g.direction = "ltr";
    { const t = g.measureText("YJ"); g.save(); g.translate(W / 2 + (t.actualBoundingBoxLeft - t.actualBoundingBoxRight) / 2 - .1 * t.actualBoundingBoxAscent, 236 + (t.actualBoundingBoxAscent - t.actualBoundingBoxDescent) / 2); g.transform(1, 0, -.2, 1, 0, 0); g.fillText("YJ", 0, 0); g.restore(); }
    g.textBaseline = "middle";
    // الصورة: البايك العريض بيبان كله
    const x = 60, w = W - 120, h = Math.round(Math.min(900, Math.max(690, (w * im.height) / im.width))), y = 346 + Math.round((900 - h) / 2);
    g.save(); rr(x, y, w, h, 44); g.clip(); cover(x, y, w, h, .5); g.restore();
    // البادج فوق حرف الصورة
    g.direction = "rtl"; g.font = F(700, 42); const tag = champ ? "بطل تحدي YJ" : "مشارك في تحدي YJ", tw = g.measureText(tag).width + 76;
    g.fillStyle = champ ? "#f7c65b" : "#e11d2e"; rr(W / 2 - tw / 2, y + h - 44, tw, 88, 44); g.fill(); g.fillStyle = champ ? "#1a1203" : "#fff"; g.fillText(tag, W / 2, y + h + 2);
    // الموديل: بيصغر لحد ما يكفي السطر
    const name = full(e); let fs = 92; g.direction = "ltr"; do { g.font = F(800, fs); fs -= 4; } while (g.measureText(name).width > W - 130 && fs > 40);
    g.fillStyle = "#fff"; g.fillText(name, W / 2, y + h + 128);
    g.direction = "rtl"; g.fillStyle = "#c9c9d2"; g.font = F(500, 44); if (!e.code) g.fillText(`كود ${e.ref}`, W / 2, y + h + 206);
    g.fillStyle = "#fff"; g.font = F(700, 48); g.fillText(champ ? "كسب التحدي بأصواتكم" : "صوّتولي على", W / 2, 1546);
    g.direction = "ltr"; g.fillStyle = "#ff5261"; g.font = F(700, 46); g.fillText("yj-motor.space/challenge", W / 2, 1614);
    return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("blob"))), "image/jpeg", .92));
  }
  let cardUrl = "";
  async function showCard(id) {
    const e = [...((S.week && S.week.entries) || []), ...(S.next || []).flatMap((w) => w.entries), ...S.pool, ...(S.champ ? [S.champ] : [])].find((x) => x.id === id); if (!e) return;
    open(`<h2 id="chDlgH">كارت <bdi dir="ltr">${esc(full(e))}</bdi></h2><div class="ch-card"><p>بنجهّز الكارت…</p></div>`);
    try {
      const champ = !!S.champ && S.champ.id === id, file = new File([await drawCard(e, champ)], `yj-challenge-${id}.jpg`, { type: "image/jpeg" });
      if (cardUrl) URL.revokeObjectURL(cardUrl); cardUrl = URL.createObjectURL(file);
      const can = !!(navigator.canShare && navigator.canShare({ files: [file] }));
      dlg.querySelector(".ch-card").innerHTML = `<img src="${cardUrl}" width="1080" height="1920" alt="كارت ${esc(full(e))} للاستوري" />
        ${can ? `<button type="button" class="btn btn-primary">نزّله استوري</button>` : ""}<a class="btn btn-ghost" download="yj-challenge-${id}.jpg" href="${cardUrl}">احفظ الصورة</a><p class="ch-note">أو دوس دوسة طويلة على الصورة واحفظها.</p>`;
      const b = dlg.querySelector(".ch-card button"); if (b) b.onclick = () => navigator.share({ files: [file] }).catch(() => {});
    } catch (x) { console.warn("[challenge] card", x); dlg.querySelector(".ch-card").innerHTML = `<p>الكارت ما اتجهّزش. جرّب تاني.</p>`; }
  }

  document.addEventListener("click", (ev) => {
    const t = ev.target.closest("[data-vote], [data-card], [data-close], [data-share]"); if (!t) return;
    if (t.dataset.vote) vote(Number(t.dataset.vote));
    else if (t.dataset.card) showCard(Number(t.dataset.card));
    else if (t.dataset.share) share(Number(t.dataset.share));
    else dlg.close();
  });
  dlg.addEventListener("click", (ev) => { if (ev.target === dlg) dlg.close(); });

  // ---------- بايكات للبيع: شبه اللي صوّت له، وإلا الأحدث ----------
  function sale(like) {
    const live = bikes.filter((b) => b.status === "available"), box = $("#chSale"); if (!live.length) return;
    const words = like ? norm(full(like)).split(" ").filter((w) => w.length > 1 && !/^(19|20)\d\d$/.test(w)) : [];
    const score = (b) => words.reduce((n, w) => n + (b._words.includes(w) ? 2 : b._hay.includes(w) ? 1 : 0), 0);
    const list = live.filter((b) => !like || b.code !== like.code).map((b) => [score(b), b]).sort((x, y) => y[0] - x[0] || y[1].code - x[1].code);
    const near = like && list[0][0] > 0;
    $("#chSaleH").textContent = near ? "عجبك؟ دول شبهه وللبيع" : "بايكات للبيع عندنا";
    box.innerHTML = ""; list.slice(0, 8).forEach(([, b]) => box.appendChild(card(b)));
    $("#chSaleSec").hidden = false;
    if (like) $("#chTableSec").after($("#chSaleSec")); // بعد التصويت: قدامه على طول
  }

  // ---------- الاشتراك: خطوة خطوة زي فورم البيع ----------
  const form = $("#chForm"), err = $("#chErr"), next = $("#cwNext"), prevB = $("#cwBack"), cv = $("#cwCanvas"), cx = cv.getContext("2d");
  const steps = [...form.querySelectorAll(".cw-step")], F = form.elements, IDX = (n) => steps.findIndex((x) => x.dataset.step === n);
  let at = 0, busy = false, sent = false, pic0 = null, boxes = [], drag = null, shotUrl = "", up = null; // pic0: الصورة على canvas. up: { p: وعد الرفع, at }
  const showErr = (t, el) => { err.textContent = t; err.hidden = false; if (el && el.focus) el.focus(); err.scrollIntoView({ block: "nearest" }); };
  function go(i, focus = true) {
    at = i; err.hidden = true; steps.forEach((x, k) => { x.hidden = k !== i; });
    $("#cwN").textContent = `خطوة ${i + 1} من ${steps.length}`; $("#cwBar").style.width = `${((i + 1) / steps.length) * 100}%`;
    prevB.hidden = !i; label();
    if (steps[i].dataset.step === "plate") paint();
    if (!focus) return;
    steps[i].querySelector("h3").focus({ preventScroll: true });
    const r = form.getBoundingClientRect(); if (r.top < 70 || r.bottom > innerHeight - 70) scrollTo({ top: r.top + scrollY - 78, behavior: "smooth" });
  }
  const label = () => { const n = steps[at].dataset.step; next.textContent = n === "you" ? "ابعت بايكي" : n === "plate" ? (boxes.length ? "تمام، كمّل" : "النمرة مش باينة") : "التالي"; };

  // الصورة: بتتصغّر على الموبايل، ومن غير بيانات المكان
  async function choose(input) {
    const f = input.files && input.files[0]; input.value = ""; if (!f) return; err.hidden = true;
    if (!/^image\//.test(f.type) && !/\.(jpe?g|png|webp|heic|heif)$/i.test(f.name)) return showErr("اختار صورة، مش ملف تاني.");
    let src; try { src = await createImageBitmap(f, { imageOrientation: "from-image" }); } catch (e) { const u = URL.createObjectURL(f); src = await loadPic(u).catch(() => null); URL.revokeObjectURL(u); }
    if (!src) return showErr("مقدرناش نقرا الصورة. جرّب صورة تانية.");
    const w = src.width, h = src.height, k = Math.min(1, 1600 / Math.max(w, h));
    if (Math.min(w, h) < 500) return showErr("الصورة صغيرة ومش هتبان حلو. ارفع الصورة الأصلية.");
    pic0 = document.createElement("canvas"); pic0.width = Math.round(w * k); pic0.height = Math.round(h * k);
    const g = pic0.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, pic0.width, pic0.height); g.drawImage(src, 0, 0, pic0.width, pic0.height); if (src.close) src.close();
    boxes = []; up = null; await preview(); go(IDX("plate"));
  }
  const jpg = (c, q) => new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("blob"))), "image/jpeg", q));
  async function preview() {
    if (shotUrl) URL.revokeObjectURL(shotUrl);
    const b = await jpg(covered(), .86); shotUrl = URL.createObjectURL(b);
    $("#chPrev img").src = shotUrl; $("#chPrev").hidden = false; $("#chPhotoAdd").hidden = true; return b;
  }
  form.querySelectorAll('[type="file"]').forEach((x) => { x.onchange = () => choose(x); });

  // طمس النمرة: تصغير جامد وتكبير تاني، فمش بتتقري
  function smudge(g, b) {
    const W = g.canvas.width, H = g.canvas.height, pad = Math.min(b.w * W, b.h * H) * .12, x = Math.max(0, b.x * W - pad), y = Math.max(0, b.y * H - pad), w = Math.min(W - x, b.w * W + 2 * pad), h = Math.min(H - y, b.h * H + 2 * pad);
    const t = document.createElement("canvas"); t.width = Math.max(2, Math.round(w / 22)); t.height = Math.max(2, Math.round(h / 22));
    t.getContext("2d").drawImage(g.canvas, x, y, w, h, 0, 0, t.width, t.height); g.drawImage(t, 0, 0, t.width, t.height, x, y, w, h);
  }
  function covered() { if (!boxes.length) return pic0; const c = document.createElement("canvas"); c.width = pic0.width; c.height = pic0.height; const g = c.getContext("2d"); g.drawImage(pic0, 0, 0); boxes.forEach((b) => smudge(g, b)); return c; }
  function paint() {
    if (!pic0) return;
    const k = Math.min(cv.parentElement.clientWidth / pic0.width, Math.max(190, innerHeight - 470) / pic0.height), r = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(pic0.width * k * r); cv.height = Math.round(pic0.height * k * r); cv.style.width = cv.width / r + "px";
    cx.drawImage(pic0, 0, 0, cv.width, cv.height); boxes.forEach((b) => smudge(cx, b));
    cx.strokeStyle = "#fff"; cx.lineWidth = 2 * r;
    [...boxes, ...(drag && drag.b ? [drag.b] : [])].forEach((b, i) => { cx.setLineDash(i < boxes.length ? [] : [6 * r, 4 * r]); cx.strokeRect(b.x * cv.width, b.y * cv.height, b.w * cv.width, b.h * cv.height); });
    $("#cwUndo").hidden = !boxes.length; label();
  }
  const spot = (e) => { const r = cv.getBoundingClientRect(), z = (v) => Math.min(1, Math.max(0, v)); return { x: z((e.clientX - r.left) / r.width), y: z((e.clientY - r.top) / r.height) }; };
  cv.onpointerdown = (e) => { e.preventDefault(); cv.setPointerCapture(e.pointerId); drag = { a: spot(e) }; };
  cv.onpointermove = (e) => { if (!drag) return; const a = drag.a, b = spot(e); drag.b = { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) }; paint(); };
  cv.onpointerup = cv.onpointercancel = () => { if (!drag) return; const b = drag.b; drag = null; if (b && b.w * cv.clientWidth > 10 && b.h * cv.clientHeight > 6) { boxes.push(b); up = null; } paint(); };
  $("#cwUndo").onclick = () => { boxes.pop(); up = null; paint(); };
  addEventListener("resize", () => { if (steps[at].dataset.step === "plate") paint(); });

  // الرفع بيبدأ في الخلفية وهو بيكمّل باقي الخطوات. رفع نوشن بينتهي بعد ساعة
  const post = async (url, body) => { const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); try { return await r.json(); } catch (e) { return { ok: false, error: "حصلت مشكلة عندنا. جرّب تاني بعد دقيقة." }; } };
  function upload() {
    if (up && Date.now() - up.at < 45 * 60e3) return up.p;
    const job = { at: Date.now() };
    job.p = (async () => {
      let b = await preview(); if (b.size > 2.4 * 1024 * 1024) b = await jpg(covered(), .7);
      const data = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1]); r.onerror = no; r.readAsDataURL(b); });
      const j = await post("/api/sell?step=photo", { data }); if (!j.ok) throw new Error(j.error || "upload"); return j.id;
    })();
    job.p.catch(() => { if (up === job) up = null; }); // فشل؟ بيتجرّب تاني عند الإرسال
    up = job; return job.p;
  }

  const CHECK = {
    photo: () => (pic0 ? "" : ["اختار صورة بايكك الأول."]),
    bike: () => (F.model.value.trim().length < 2 ? ["اكتب موديل البايك.", F.model] : ""),
    sell: () => (F.may_sell.value ? "" : ["اختار إجابة."]),
    you: () => (F.name.value.trim().length < 2 ? ["اكتب اسمك.", F.name] : !F.phone.value.trim() ? ["اكتب رقم موبايلك.", F.phone] : !F.consent.checked ? ["علّم على الموافقة الأول.", F.consent] : ""),
  };
  prevB.onclick = () => { if (!busy) go(at - 1); };
  form.addEventListener("input", () => { err.hidden = true; });
  form.addEventListener("change", (e) => { if (e.target.name === "may_sell") setTimeout(() => { if (steps[at].dataset.step === "sell") go(at + 1); }, 220); });
  form.onsubmit = async (e) => {
    e.preventDefault(); if (busy) return; err.hidden = true;
    const n = steps[at].dataset.step, bad = CHECK[n] && CHECK[n](); if (bad) return showErr(...bad);
    if (n === "plate") upload().catch(() => {});
    if (n !== "you") return go(at + 1);
    busy = true; next.disabled = true;
    const v = (k) => F[k].value.trim(), body = { model: v("model"), year: v("year").replace(/[٠-٩۰-۹]/g, (c) => c.charCodeAt(0) & 15), about: v("about"), name: v("name"), phone: v("phone"), may_sell: F.may_sell.value === "yes", consent: true, website: F.website.value };
    try {
      let j;
      for (let i = 0; i < 2; i++) {
        next.textContent = "بنرفع الصورة…";
        try { body.photo = await upload(); } catch (x) { if (i) return showErr("الصورة ما اترفعتش. اتأكد من النت وجرّب تاني."); continue; }
        next.textContent = "بنبعت بايكك…"; j = await post("/api/mech?op=ch-join", body);
        if (j.code !== "photo") break; up = null; // الصورة محتاجة تترفع تاني
      }
      if (j && j.code === "shut" && S) { S.room = 0; render(); return $("#join").scrollIntoView({ block: "center" }); }
      if (!j || !j.ok) return showErr((j && j.error) || "حصلت مشكلة. جرّب تاني.");
      sent = true; form.hidden = true; $("#join > .ch-lead").hidden = true;
      const done = $("#chDone"), what = `${body.model}${body.year && !body.model.includes(body.year) ? " " + body.year : ""}`;
      done.innerHTML = `<img src="${shotUrl}" alt="صورة بايكك" /><div><h3>بايكك وصل يا ${esc(j.name || body.name.split(" ")[0])}</h3><p><bdi dir="ltr">${esc(what)}</bdi>${j.ref ? ` · كود <b dir="ltr">#${Number(j.ref)}</b>` : ""}</p></div>
        <ol><li>هنراجع الصورة ونوافق على البايك.</li><li>هيظهر في الصفحة دي، وتقدر تنزّل الكارت بتاعه استوري.</li><li>${j.starts ? `مكانك في تحدي ${dayTxt(j.starts)}، والقرعة قبله بيوم.` : "لما الـ8 يكملوا بنعمل القرعة، والماتشات تبدأ."}</li></ol>`;
      done.hidden = false; scrollTo({ top: $("#join").getBoundingClientRect().top + scrollY - 84, behavior: "smooth" }); done.focus({ preventScroll: true });
      if (S) { S.joined++; if (S.queue) S.queue.push({ wait: true }); if (j.room >= 0) S.room = j.room; render(); }
    } catch (x) { console.warn("[challenge] join", x); showErr("حصلت مشكلة. اتأكد من النت وجرّب تاني."); }
    finally { busy = false; next.disabled = false; label(); }
  };
  go(0, false);

  // ---------- البداية ----------
  (async () => {
    try {
      const d = await L.again(() => L.late(load(), 12000));
      if (!d.configured) { board.innerHTML = `<div class="ch-box"><h2>التحدي بيبدأ قريب</h2><p class="ch-lead">لسه بنجهّزه. ارجعلنا قريب.</p></div>`; $("#join").hidden = true; sale(); return; }
      render(); sale();
      const w = store.get("ch_vote"), m = w && Date.now() - w.at < 15 * 60e3 && liveNow().find((x) => x.id === w.m && [x.a, x.b].includes(w.e));
      if (L.failed) { L.clean(); m ? ask(m, w.e, FAIL) : say(FAIL); }
      if (!L.back && !L.saved()) return;
      if (m && !L.failed) await cast(m, w.e, L.back); // رجع من جوجل: صوته بيتسجّل لوحده
      const c = await L.client(), { data: { session } } = await L.late(c.auth.getSession(), 20000);
      if (!session) { if (L.back && !m) say(FAIL); return; }
      const { data } = await c.rpc("challenge_my_votes"); if (data) Object.keys(data).forEach((k) => { mine[k] = Number(data[k]); });
      const voted = liveNow().find((x) => mine[x.id]); render(); if (voted) sale(entry(mine[voted.id]));
      if (L.back && !m) say(board.querySelector("[data-vote]") ? "دخلت بجوجل. دوس «صوّت له» على البايك اللي يعجبك." : "دخلت بجوجل");
    } catch (e) { console.warn("[challenge]", e); if (!S) board.innerHTML = `<div class="ch-box"><h2>التحدي مش راضي يفتح</h2><p class="ch-lead">اتأكد من النت وحدّث الصفحة.</p></div>`; }
  })();
})();