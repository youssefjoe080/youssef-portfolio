// ====== الرئيسية: اشتري / ابيع + الجديد + اللي سعره نزل ======
(function () {
  const root = document.getElementById("home");
  if (!root) return;
  const buy = document.getElementById("heroSearch"), sell = document.getElementById("hmSell"), q = document.getElementById("q"), n = document.getElementById("hmN");
  const modes = root.querySelectorAll("[data-hm]"), chips = root.querySelectorAll("[data-b]");

  modes.forEach((b) => (b.onclick = () => {
    const isBuy = b.dataset.hm === "buy";
    modes.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    buy.hidden = !isBuy; sell.hidden = isBuy;
  }));

  // العدد على الزرار بيتغير مع البحث والميزانية
  const count = () => { Object.assign(state, { q: q.value.trim().slice(0, 60) }); const l = filtered(); n.textContent = l.length; buy.querySelector(".hm-go").classList.toggle("none", !l.length); };
  q.addEventListener("input", count);
  chips.forEach((c) => (c.onclick = () => {
    const on = state.budget !== c.dataset.b;
    state.budget = on ? c.dataset.b : "";
    chips.forEach((x) => x.setAttribute("aria-pressed", String(on && x === c)));
    count();
  }));
  buy.addEventListener("submit", (e) => {
    e.preventDefault();
    const p = new URLSearchParams();
    if (state.budget) p.set("budget", state.budget);
    if (q.value.trim()) p.set("q", q.value.trim().slice(0, 60));
    location.href = "/bikes" + (p.toString() ? "?" + p : "");
  });
  // من غير موديل: «بايكي يساوي كام؟» بيفتح الحاسبة فاضية
  sell.addEventListener("submit", (e) => {
    e.preventDefault();
    const p = new URLSearchParams();
    ["model", "year", "km"].forEach((k) => { const v = sell.elements[k].value.trim(); if (v) p.set(k, v); });
    location.href = "/sell" + (p.toString() ? "?" + p : "");
  });

  const live = bikes.filter((b) => b.status === "available").sort((a, b) => b.code - a.code);
  const row = (id, list) => { const box = document.getElementById(id); list.forEach((b) => box.appendChild(card(b))); };
  row("hmNew", live.slice(0, 10));
  const drop = live.filter((b) => b.old);
  if (drop.length) { row("hmDrop", drop.slice(0, 10)); document.getElementById("hmDropSec").hidden = false; }
  // رجوع من صفحة تانية: الخانات بتفضل مكتوبة، فنعدّ عليها
  window.addEventListener("pageshow", count);
  count();
})();
