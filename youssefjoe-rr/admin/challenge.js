// /admin/challenge — موافقة على بايكات التحدي + القرعة + أصوات الواتساب. نفس مفتاح الأدمن.
(function () {
  const KEY_NAME = "yj_admin_key";
  const $ = (s) => document.querySelector(s);
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (iso) => new Date(iso).toLocaleString("ar-EG-u-nu-latn", { timeZone: "Africa/Cairo", weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" });
  const ROUND = (s) => (s <= 4 ? `ربع النهائي ${s}` : s <= 6 ? `نص النهائي ${s - 4}` : "النهائي");
  const STATUS = { pending: ["warn", "مستني"], approved: ["ok", "متوافق عليه"], rejected: ["bad", "مرفوض"], removed: ["bad", "خرج"] };
  const full = (e) => `${e.model}${e.year ? " " + e.year : ""}`;
  // «2027-01-01T21:00» بتوقيت القاهرة ← UTC (وبيحسب الصيفي لوحده)
  const cairoWall = (ms) => new Date(ms).toLocaleString("sv-SE", { timeZone: "Africa/Cairo" }).replace(" ", "T").slice(0, 16);
  const cairoToIso = (v) => { let t = Date.parse(v + "Z"); for (let i = 0; i < 2; i++) t -= Date.parse(cairoWall(t) + "Z") - Date.parse(v + "Z"); return new Date(t).toISOString(); };

  let key = "", msgT, D = null;
  try { key = localStorage.getItem(KEY_NAME) || sessionStorage.getItem(KEY_NAME) || ""; } catch (e) { key = ""; }
  function msg(t, bad) { const m = $("#msg"); m.textContent = t; m.className = "adm-msg" + (bad ? " err" : ""); m.hidden = false; clearTimeout(msgT); msgT = setTimeout(() => (m.hidden = true), 4500); }
  async function api(method, body) {
    try {
      const r = await fetch("/api/admin-mech?sec=challenge", { method, cache: "no-store", headers: { "x-admin-key": key, ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined });
      return { status: r.status, d: await r.json() };
    } catch (e) { return { status: 0, d: { ok: false, error: "النت ضعيف. جرّب تاني." } }; }
  }
  function showLogin(err) { $("#dash").hidden = true; $("#login").hidden = false; const e = $("#loginErr"); e.textContent = err || ""; e.hidden = !err; }
  function saveKey(k, remember) { key = k; try { localStorage.removeItem(KEY_NAME); sessionStorage.removeItem(KEY_NAME); if (k) (remember ? localStorage : sessionStorage).setItem(KEY_NAME, k); } catch (e) { /* ignore */ } }

  function now() {
    const w = D.week, t = Date.parse(D.now); if (!w) return `<div class="empty">مفيش أسبوع شغال. اختار 8 بايكات من تحت واعمل القرعة.</div>`;
    const E = (id) => w.entries.find((e) => e.id === id), m = w.matches.find((x) => !x.winner && Date.parse(x.starts) <= t && t < Date.parse(x.ends));
    if (Date.parse(w.starts) > t) return `<div class="cbox"><h2>القرعة اتعملت</h2><p>أول ماتش: <b>${esc(fmt(w.starts))}</b></p><ol>${w.matches.slice(0, 4).map((x) => `<li><bdi>${esc(full(E(x.a)))}</bdi> ضد <bdi>${esc(full(E(x.b)))}</bdi></li>`).join("")}</ol><button class="btn btn-no" type="button" data-undraw="${w.id}">الغي القرعة</button></div>`;
    if (!m) return `<div class="empty">الأسبوع خلص${D.champ ? `. الكسبان: <b><bdi>${esc(full(D.champ))}</bdi></b>` : ""}. اعمل قرعة جديدة.</div>`;
    const side = (id, n) => { const e = E(id); return `<label><input type="radio" name="entry" value="${id}" /><img src="${esc(e.photo)}" alt="" /><b><bdi>${esc(full(e))}</bdi></b><small>بايك رقم ${id} · ${n} صوت</small></label>`; };
    return `<form class="form cbox" id="waForm" data-match="${m.id}"><h2>${ROUND(m.slot)} شغال</h2><p>بيقفل ${esc(fmt(m.ends))}. أصوات الواتساب اللي اتسجلت: <b>${D.wa[m.id] || 0}</b></p>
      <div class="cvs">${side(m.a, m.va)}${side(m.b, m.vb)}</div>
      <label>أرقام اللي صوّتوا له على الواتساب (كل رقم في سطر)<textarea name="phones" dir="ltr" inputmode="tel" placeholder="+20 10 1234 5678" required></textarea></label>
      <button class="btn btn-primary" type="submit">سجّل الأصوات</button></form>`;
  }

  function render() {
    $("#login").hidden = true; $("#dash").hidden = false;
    $("#lastSync").textContent = `شاركوا للأسبوع الجاي: ${D.joined}`;
    $("#now").innerHTML = now();
    const P = D.all.filter((e) => e.status === "pending").reverse(), R = D.all.filter((e) => e.waiting).reverse();
    $("#pendN").textContent = P.length; $("#readyN").textContent = R.length;
    $("#pending").innerHTML = P.length ? P.map((e) => `<article class="req" data-id="${e.id}">
        <a class="req-proof" href="${esc(e.photo)}" target="_blank" rel="noopener"><img src="${esc(e.photo)}" alt="صورة البايك" loading="lazy" /></a>
        <div class="req-main"><b>${esc(full(e))}</b><div class="req-data"><span>${esc(e.name)} · <a class="ltr" dir="ltr" href="https://wa.me/2${esc(e.phone)}" target="_blank" rel="noopener">${esc(e.phone)}</a></span>${e.about ? `<span>${esc(e.about)}</span>` : ""}</div>
        <div class="req-meta">${e.may_sell ? `<span class="tag ok">ممكن يبيع لو جاله عرض</span>` : ""}<span>افتح الصورة واتأكد إن النمرة مش باينة</span></div></div>
        <div class="req-actions"><button class="btn btn-ok" type="button" data-act="approve">وافق</button><button class="btn btn-no" type="button" data-act="reject">ارفض</button></div></article>`).join("") : `<div class="empty">مفيش حد مستني.</div>`;
    $("#ready").innerHTML = R.map((e) => `<label><input type="checkbox" value="${e.id}" /><img src="${esc(e.photo)}" alt="" loading="lazy" /><b><bdi>${esc(full(e))}</bdi></b><small>${e.code ? `كود ${e.code}` : esc(e.name)}</small></label>`).join("") || `<div class="empty">لسه مفيش بايكات متوافق عليها.</div>`;
    $("#all").innerHTML = D.all.map((e) => `<tr data-id="${e.id}"><td>${e.id}</td><td class="e">${esc(full(e))}</td><td>${esc(e.name)}</td><td class="e">${esc(e.phone || "—")}</td><td><span class="tag ${STATUS[e.status][0]}">${STATUS[e.status][1]}</span>${e.may_sell ? " · ممكن يبيع" : ""}</td><td>${e.status === "approved" ? `<button class="btn btn-no" type="button" data-act="remove">خرّجه</button>` : ""}</td></tr>`).join("");
    const f = $("#drawForm"); if (!f.start.value) f.start.value = cairoWall(Date.parse(D.next_start)); pick();
  }
  const picked = () => [...document.querySelectorAll("#ready input:checked")].map((x) => Number(x.value));
  function pick() { const n = picked().length, b = $("#drawBtn"); b.disabled = n !== 8; b.textContent = n === 8 ? "اعمل القرعة" : `اختار 8 بايكات (${n} لحد دلوقتي)`; }

  async function load() {
    const { status, d } = await api("GET");
    if (status === 401) { saveKey(""); return showLogin(d.error); }
    if (!d.ok) return $("#dash").hidden ? showLogin(d.error) : msg(d.error, true);
    D = d; render();
  }
  async function act(body, done) { const { d } = await api("POST", body); if (!d.ok) { msg(d.error, true); return false; } msg(typeof done === "function" ? done(d) : done); await load(); return true; }

  $("#loginForm").onsubmit = (e) => { e.preventDefault(); saveKey(e.target.key.value.trim(), e.target.remember.checked); e.target.key.value = ""; load(); };
  $("#logout").onclick = () => { saveKey(""); showLogin(); };
  $("#reload").onclick = load;
  $("#ready").onchange = pick;
  $("#dash").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-act], [data-undraw]"); if (!b) return;
    if (b.dataset.undraw) return confirm("تلغي القرعة؟ البايكات هترجع للقايمة.") && act({ action: "undraw", week: Number(b.dataset.undraw) }, "القرعة اتلغت");
    const id = Number(b.closest("[data-id]").dataset.id), a = b.dataset.act;
    if (a === "reject" && !confirm("ترفض البايك ده؟ صورته هتتمسح.")) return;
    if (a === "remove" && !confirm("تخرّج البايك ده؟ لو في ماتش، اللي قصاده يكسب.")) return;
    act({ action: a, id }, { approve: "اتوافق عليه وظهر في الصفحة", reject: "اترفض", remove: "خرج من التحدي" }[a]);
  });
  $("#dash").addEventListener("submit", async (ev) => {
    ev.preventDefault(); const f = ev.target;
    if (f.id === "drawForm") act({ action: "draw", ids: picked(), start: cairoToIso(f.start.value) }, "القرعة اتعملت");
    if (f.id === "addForm") { if (await act({ action: "add", code: Number(f.code.value) }, (d) => `${d.model} دخل القايمة`)) f.code.value = ""; }
    if (f.id === "waForm") {
      if (!f.entry.value) return msg("اختار البايك الأول.", true);
      act({ action: "wa", match: Number(f.dataset.match), entry: Number(f.entry.value), phones: f.phones.value }, (d) => `اتسجّل ${d.added}${d.dup ? `، و${d.dup} مصوّت قبل كده` : ""}${d.bad.length ? `، و${d.bad.length} رقم غلط: ${d.bad.join("، ")}` : ""}`);
    }
  });
  if (key) load(); else showLogin();
})();
