// /admin/challenge — القرعة + أصوات الواتساب. الموافقة على البايكات من نوشن. نفس مفتاح الأدمن.
(function () {
  const KEY_NAME = "yj_admin_key";
  const $ = (s) => document.querySelector(s);
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (iso) => new Date(iso).toLocaleString("ar-EG-u-nu-latn", { timeZone: "Africa/Cairo", weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" });
  const ROUND = (s) => (s <= 4 ? `ربع النهائي ${s}` : s <= 6 ? `نص النهائي ${s - 4}` : "النهائي");
  const STATUS = { "مراجعة": ["warn", "مستني"], "منشور": ["ok", "منشور"], "مخفي": ["bad", "مخفي"] };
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
    const w = D.week, t = Date.parse(D.now); if (!D.voting) return `<div class="empty">القرعة والتصويت لسه مش متفعّلين. شغّل ملف supabase/challenge.sql في Supabase.</div>`; if (!w) return `<div class="empty">مفيش تحدي شغال. القرعة بتتعمل لوحدها قبل الميعاد بيوم، لأول 8 متوافق عليهم. عايز تختارهم بنفسك؟ اعملها من تحت قبلها.</div>`;
    const E = (id) => w.entries.find((e) => e.id === id), ms = w.matches.filter((x) => !x.winner && Date.parse(x.starts) <= t && t < Date.parse(x.ends));
    if (Date.parse(w.starts) > t) return `<div class="cbox"><h2>القرعة اتعملت</h2><p>أول ماتش: <b>${esc(fmt(w.starts))}</b></p><ol>${w.matches.slice(0, 4).map((x) => `<li><bdi>${esc(full(E(x.a)))}</bdi> ضد <bdi>${esc(full(E(x.b)))}</bdi></li>`).join("")}</ol><button class="btn btn-no" type="button" data-undraw="${w.id}">${Date.parse(w.starts) - t <= 864e5 ? "اعمل القرعة تاني" : "الغي القرعة"}</button></div>`;
    if (!ms.length) return `<div class="empty">التحدي خلص${D.champ ? `. الكسبان: <b><bdi>${esc(full(D.champ))}</bdi></b>` : ""}.</div>`;
    const side = (id, n) => { const e = E(id); return `<label><input type="radio" name="entry" value="${id}" /><img src="${esc(e.photo)}" alt="" /><b><bdi>${esc(full(e))}</bdi></b><small>كود ${e.ref} · ${n} صوت</small></label>`; };
    return ms.map((m) => `<form class="form cbox waForm" data-match="${m.id}"><h2>${ROUND(m.slot)} شغال</h2><p>بيقفل ${esc(fmt(m.ends))}. أصوات الواتساب اللي اتسجلت: <b>${D.wa[m.id] || 0}</b></p>
      <div class="cvs">${side(m.a, m.va)}${side(m.b, m.vb)}</div>
      <label>أرقام اللي صوّتوا له على الواتساب (كل رقم في سطر)<textarea name="phones" dir="ltr" inputmode="tel" placeholder="+20 10 1234 5678" required></textarea></label>
      <button class="btn btn-primary" type="submit">سجّل الأصوات</button></form>`).join("");
  }

  function render() {
    $("#login").hidden = true; $("#dash").hidden = false;
    $("#lastSync").textContent = `شاركوا للتحديات الجاية: ${D.joined}`;
    $("#now").innerHTML = now();
    const P = D.people.filter((e) => e.site === "مراجعة"), R = D.pool, open = (e, t) => (e.url ? `<a href="${esc(e.url)}" target="_blank" rel="noopener">${t}</a>` : "");
    $("#pendN").textContent = P.length; $("#readyN").textContent = R.length;
    $("#pending").innerHTML = P.length ? `<div class="empty">غيّر «الموقع» لـ منشور في نوشن: ${P.map((e) => open(e, `<bdi>${esc(e.model)}</bdi>`) || esc(e.model)).join("، ")}</div>` : `<div class="empty">مفيش حد مستني.</div>`;
    $("#ready").innerHTML = R.map((e, i) => `<label><input type="checkbox" value="${e.id}"${i < 8 ? " checked" : ""} /><img src="${esc(e.photo)}" alt="" loading="lazy" /><b><bdi>${esc(full(e))}</bdi></b><small>${e.code ? `كود ${e.code} <button class="lnk" type="button" data-remove="${e.id}">شيله</button>` : esc((D.people.find((x) => x.ref === e.ref) || {}).name || "")}</small></label>`).join("") || `<div class="empty">لسه مفيش بايكات متوافق عليها.</div>`;
    $("#all").innerHTML = D.people.map((e) => { const s = STATUS[e.site] || ["bad", e.site || "—"]; return `<tr><td>${e.ref}</td><td class="e">${esc(e.model)}</td><td>${esc(e.name)}</td><td class="e">${e.phone ? `<a href="https://wa.me/2${esc(e.phone)}" target="_blank" rel="noopener">${esc(e.phone)}</a>` : "—"}</td><td><span class="tag ${s[0]}">${esc(s[1])}</span>${e.may_sell ? " · ممكن يبيع" : ""}</td><td>${open(e, "نوشن")}</td></tr>`; }).join("");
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
    const b = ev.target.closest("[data-remove], [data-undraw]"); if (!b) return;
    if (b.dataset.undraw) return confirm("تلغي القرعة دي؟ لو فاضل على الميعاد أقل من يوم، هتتعمل قرعة جديدة لوحدها.") && act({ action: "undraw", week: Number(b.dataset.undraw) }, "القرعة اتلغت");
    ev.preventDefault(); if (confirm("تشيل البايك ده من التحدي؟")) act({ action: "remove", id: Number(b.dataset.remove) }, "خرج من التحدي");
  });
  $("#dash").addEventListener("submit", async (ev) => {
    ev.preventDefault(); const f = ev.target;
    if (f.id === "drawForm") act({ action: "draw", ids: picked(), start: cairoToIso(f.start.value) }, "القرعة اتعملت");
    if (f.id === "addForm") { if (await act({ action: "add", code: Number(f.code.value) }, (d) => `${d.model} دخل القايمة`)) f.code.value = ""; }
    if (f.classList.contains("waForm")) {
      if (!f.entry.value) return msg("اختار البايك الأول.", true);
      act({ action: "wa", match: Number(f.dataset.match), entry: Number(f.entry.value), phones: f.phones.value }, (d) => `اتسجّل ${d.added}${d.dup ? `، و${d.dup} مصوّت قبل كده` : ""}${d.bad.length ? `، و${d.bad.length} رقم غلط: ${d.bad.join("، ")}` : ""}`);
    }
  });
  if (key) load(); else showLogin();
})();
