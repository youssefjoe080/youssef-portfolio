// ====== سباق التحدي (/challenge) ======
// طريق واحد، وكل بايك ليه حارة. كل صوت بيقدّم البايك ناحية خط النهاية، واللي فوق هو الأول. العرض بس: الأصوات والمواعيد من challenge.js.
window.YJRace = function ({ el, pic, full, short, votesN }) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  let at = "", lanes = {}, old = {}, first = 0, until = 0, want = null, newsT = 0, flushT = 0;
  // الأول بيتحرك لقدام مع كل صوت ومابيوصلش خط النهاية قبل الميعاد. والباقيين بنسبة أصواتهم من أصواته، فالمسافة بينهم حقيقية.
  const lead = (top) => (.94 * top) / (top + 6);
  const PLACE = ["الأول", "التاني", "التالت", "الرابع", "الخامس", "السادس", "السابع", "التامن"];

  function build(r) {
    at = r.key; lanes = {}; old = {}; first = 0; clearTimeout(newsT);
    el.innerHTML = `<div class="rc-head"><h2>${r.title}</h2><span class="ch-clock">باقي <bdi dir="ltr" data-to="${r.to}"></bdi></span></div>
      <p class="rc-news" role="status"></p><p class="rc-hint"></p>
      <div class="rc-road${r.bikes.length === 2 ? " rc-duo" : ""}" style="--n:${r.bikes.length}"><i class="rc-fin" aria-hidden="true"></i><ol>${r.bikes.map(([e]) => `<li><button type="button" class="rc-lane" data-bike="${e.id}">
        <span class="rc-run"><i class="rc-tail"></i><span class="rc-bike"><span class="rc-in"><i class="rc-beam"></i>${pic(e, true)}<b></b></span></span></span>
        <span class="rc-name"><i hidden>صوتك</i><span dir="ltr">${esc(short(e))}</span></span></button></li>`).join("")}</ol></div>`;
    el.querySelectorAll(".rc-lane").forEach((b) => { lanes[b.dataset.bike] = b; });
    void el.offsetWidth; // نقطة البداية بتترسم الأول، علشان يبان إنهم انطلقوا
  }

  const play = (n, frames, ms) => (calm.matches || !n.animate ? null : n.animate(frames, { duration: ms, easing: "cubic-bezier(.2,.8,.2,1)" }));
  // صوت جديد: البايك بياخد دفعة لقدام، والنور اللي وراه بيشدّ
  function push(b, k) {
    play(b.querySelector(".rc-in"), [{ transform: "none" }, { transform: "translateY(-16px) scale(1.14)", offset: .35 }, { transform: "none" }], 1100);
    play(b.querySelector(".rc-tail"), [{ opacity: 1, filter: "brightness(2.2)" }, {}], 1400);
    if (calm.matches) return;
    const p = document.createElement("span"); p.className = "rc-plus"; p.dir = "ltr"; p.textContent = `+${k}`; b.querySelector(".rc-bike").append(p); setTimeout(() => p.remove(), 1500);
  }

  function flush() {
    const r = want; if (!r) return;
    if (r.key !== at) build(r);
    const on = r.bikes.filter(([e]) => !e.out), rank = [...on].sort((a, b) => b[1] - a[1]), top = rank.length ? rank[0][1] : 0, all = on.reduce((n, x) => n + x[1], 0);
    const place = (n) => on.filter((x) => x[1] > n).length; // المتعادلين ليهم نفس المركز
    let moved = [];
    r.bikes.forEach(([e, n]) => {
      const b = lanes[e.id], pl = place(n), go = r.win(e, n);
      b.style.setProperty("--p", top && !e.out ? (lead(top) * n / top).toFixed(4) : 0);
      b.classList.toggle("go", go); b.classList.toggle("mine", r.mine === e.id); b.classList.toggle("out", !!e.out); b.querySelector(".rc-name i").hidden = r.mine !== e.id;
      b.querySelector("b").textContent = e.out ? "خرج" : n.toLocaleString("en-US");
      b.setAttribute("aria-label", `${full(e)}، ${e.out ? "خرج" : votesN(n) + (n ? `، المركز ${PLACE[pl]}` : "")}. افتح صورته${r.mine || e.out ? "" : " وصوّت له"}`);
      if (first && !e.out && n > old[e.id]) { push(b, n - old[e.id]); moved.push([e, n, n - old[e.id], pl === 0 && old.top !== e.id]); }
      old[e.id] = n;
    });
    const solo = top && rank.filter((x) => x[1] === top).length === 1, was = old.top; old.top = solo ? rank[0][0].id : 0;
    const nm = (e) => `<bdi dir="ltr">${esc(short(e))}</bdi>`, news = el.querySelector(".rc-news");
    const calmTxt = !all ? "كله على خط البداية. أول صوت هيحرّك أول بايك." : solo ? `${nm(rank[0][0])} في الأول، بفرق ${votesN(top - (rank[1] ? rank[1][1] : 0))}` : "تعادل على المركز الأول";
    const write = (t) => { if (news.dataset.t !== t) { news.dataset.t = t; news.innerHTML = t; } };
    clearTimeout(newsT); newsT = 0;
    const up = solo && was !== old.top && moved.find(([e]) => e.id === old.top), best = up || [...moved].sort((a, b) => b[2] - a[2])[0];
    write(!best ? calmTxt : up ? `${nm(up[0])} عدّى وبقى الأول` : `${nm(best[0])} خد ${best[2] === 1 ? "صوت" : votesN(best[2])} واتقدّم`);
    if (best) newsT = setTimeout(() => write(calmTxt), 6000);
    el.querySelector(".rc-hint").textContent = r.hint; first = 1;
  }

  return {
    draw(r) { want = r; el.hidden = false; clearTimeout(flushT); const w = until - Date.now(); if (w > 0) flushT = setTimeout(flush, w); else flush(); },
    hide() { want = null; at = ""; el.hidden = true; el.innerHTML = ""; clearTimeout(newsT); clearTimeout(flushT); },
    // بعد صوتي: نطلع للسباق ونستنى لحد ما يبان، وبعدها البايك يتحرك. بترجّع الوقت اللي محتاجه المشهد كله
    watch() {
      if (el.hidden || calm.matches) return 0;
      const b = el.getBoundingClientRect(), seen = b.top > 40 && b.top < innerHeight * .3;
      if (!seen) el.scrollIntoView({ behavior: "smooth", block: "start" });
      const w = seen ? 150 : 650; until = Date.now() + w; return w + 1500;
    },
  };
};
