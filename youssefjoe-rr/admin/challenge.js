// /admin/challenge — يوسف بيختار الـ8 بتوع كل يوم من بايكات الموقع، وبيتابع الأصوات. نفس مفتاح الأدمن.
(function () {
  const KEY_NAME = "yj_admin_key";
  const $ = (s) => document.querySelector(s);
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (iso) => new Date(iso).toLocaleString("ar-EG-u-nu-latn", { timeZone: "Africa/Cairo", weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" });
  const STATUS = { "مراجعة": ["warn", "مستني"], "منشور": ["ok", "منشور"], "مخفي": ["bad", "مخفي"] };
  const full = (e) => `${e.model}${e.year && !e.model.includes(e.year) ? " " + e.year : ""}`;
  const cairo = (t, o) => new Date(t).toLocaleString("ar-EG-u-nu-latn", { timeZone: "Africa/Cairo", ...o }).replace("،", "");
  const dateOf = (t) => new Date(t).toLocaleDateString("sv-SE", { timeZone: "Africa/Cairo" }); // 2027-01-04
  // بايكات الموقع: الثابتة + اللي من نوشن. c<كود>. والمسجّلين في التحدي: e<رقمه>
  const SITE = (typeof BIKES === "undefined" ? [] : BIKES).filter((b) => b.status === "available").map((b) => ({ k: "c" + b.code, code: b.code, name: `${b.brand} ${b.model.replace(new RegExp("^" + b.brand + "\\s+", "i"), "")}`, year: b.year, photo: b.photos && b.photos[0] ? b.photos[0] : `/images/bikes/cards/${b.code}.webp` })).sort((a, b) => b.code - a.code);

  let key = "", msgT, D = null, date = "", picks = [], dirty = false; // picks: بالترتيب اللي اختاره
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

  // ---------- الجولة الشغالة ----------
  function now() {
    if (!D.daily) return `<div class="empty">التحدي اليومي لسه مش متفعّل. شغّل ملف supabase/challenge-daily.sql في Supabase.</div>`;
    const d = D.day, t = Date.parse(D.now);
    if (!d) return D.week ? `<div class="empty">آخر نهائي بالنظام القديم شغال لحد ${esc(fmt(D.week.matches[6].ends))}.</div>` : `<div class="empty">مفيش جولة شغالة دلوقتي.</div>`;
    const st = t < Date.parse(d.cut) ? 1 : 2, list = d.bikes.filter((e) => st === 1 || e.id === d.a || e.id === d.b).sort((a, b) => (st === 1 ? b.v1 - a.v1 : b.v2 - a.v2));
    return `<div class="cbox"><h2>${st === 1 ? "الجولة الأولى شغالة" : "النهائي شغال"}</h2><p>بتقفل ${esc(fmt(st === 1 ? d.cut : d.ends))}.</p>
      <ol class="cnow">${list.map((e) => { const v = st === 1 ? e.v1 : e.v2, n = D.nets[e.id] || 0; return `<li class="${e.out ? "gone" : ""}"><img src="${esc(e.photo)}" alt="" /><div><b><bdi>${esc(full(e))}</bdi></b><small>كود ${e.ref}${v ? ` · الأصوات من ${n === 1 ? "شبكة نت واحدة" : n === 2 ? "شبكتين نت" : n + " شبكة نت"}` : ""}</small>${e.out ? "<small>خرج</small>" : e.code ? `<button class="lnk" type="button" data-out="${e.id}">خرّجه من الجولة</button>` : ""}</div><span class="v">${v}</span></li>`; }).join("")}</ol></div>`;
  }

  // ---------- الأيام الجاية ----------
  const nightOf = (x) => D.next.find((d) => dateOf(d.starts) === x);
  const keyOf = (e) => (e.code ? "c" + e.code : "e" + e.id);
  function days() { // 7 أيام من أول جولة لسه ما بدأتش
    const t = Date.parse(D.now), today = dateOf(t), late = Number(new Date(t).toLocaleString("en-US", { timeZone: "Africa/Cairo", hour: "numeric", hourCycle: "h23" })) >= 21;
    return Array.from({ length: 7 }, (_, i) => dateOf(Date.parse(today + "T12:00:00Z") + (i + (late ? 1 : 0)) * 864e5));
  }
  function choose(x) { date = x; const n = nightOf(x); picks = n ? n.bikes.map(keyOf) : []; dirty = false; }
  const label = (x) => cairo(x + "T12:00:00Z", { weekday: "long", day: "numeric", month: "long" });
  function drawDays() {
    $("#days").innerHTML = days().map((x) => { const n = nightOf(x); return `<button type="button" data-day="${x}" class="${n ? "ok" : ""}" aria-pressed="${x === date}">${esc(label(x))}<small>${n ? "الـ8 جاهزين" : "لسه ما اخترتش"}</small></button>`; }).join("");
  }
  function pool() { // المختارين الأول، بعدهم المسجّلين، بعدهم بايكات الموقع
    const have = new Set(SITE.map((b) => b.k)), n = nightOf(date), own = (n ? n.bikes : []).filter((e) => !have.has(keyOf(e))), line = D.line.filter((e) => !own.some((x) => x.id === e.id));
    return [...[...own, ...line].map((e) => ({ k: keyOf(e), code: e.ref, name: e.model, year: e.year, photo: e.photo, line: true })), ...SITE];
  }
  const playedAt = (b) => D.played[b.k[0] === "c" ? b.k.slice(1) : b.k];
  function drawGrid() {
    const q = $("#find").value.trim().toLowerCase(), all = pool(), on = new Set(picks), n = nightOf(date);
    const show = all.filter((b) => !q || `${b.name} ${b.year} ${b.code}`.toLowerCase().includes(q)).sort((a, b) => on.has(b.k) - on.has(a.k));
    $("#grid").innerHTML = show.map((b) => { const p = playedAt(b); return `<label><input type="checkbox" value="${b.k}"${on.has(b.k) ? " checked" : ""} /><img src="${esc(b.photo)}" alt="" loading="lazy" /><b><bdi>${esc(b.name)}${b.year && !b.name.includes(b.year) ? " " + esc(b.year) : ""}</bdi></b><small>كود ${b.code}${b.line ? " · مسجّل في التحدي" : ""}${p ? ` · ${Date.parse(p) > Date.parse(D.now) ? "هيلعب" : "لعب"} ${esc(cairo(p, { day: "numeric", month: "long" }))}` : ""}</small></label>`; }).join("") || `<div class="empty">مفيش بايك بالاسم ده.</div>`;
    count(); $("#clear").hidden = !n;
  }
  function count() { const b = $("#save"), n = picks.length; b.disabled = n !== 8 || !dirty; b.textContent = n !== 8 ? `اختار 8 (${n} لحد دلوقتي)` : dirty ? `احفظ جولة ${cairo(date + "T12:00:00Z", { weekday: "long" })}` : "الـ8 محفوظين"; }

  function render() {
    $("#login").hidden = true; $("#dash").hidden = false;
    const D0 = days(), miss = D.daily && !nightOf(D0[0]);
    $("#lastSync").textContent = D.daily ? (miss ? `جولة ${label(D0[0])} لسه من غير بايكات` : `جولة ${label(D0[0])} جاهزة`) : "";
    $("#now").innerHTML = now(); $("#picker").hidden = !D.daily;
    if (D.daily) { if (!dirty || !D0.includes(date)) choose(D0.includes(date) ? date : D0.find((x) => !nightOf(x)) || D0[0]); drawDays(); drawGrid(); }
    const open = (e, t) => (e.url ? `<a href="${esc(e.url)}" target="_blank" rel="noopener">${t}</a>` : "");
    $("#all").innerHTML = D.people.map((e) => { const s = STATUS[e.site] || ["bad", e.site || "—"]; return `<tr><td>${e.ref}</td><td class="e">${esc(e.model)}</td><td>${esc(e.name)}</td><td class="e">${e.phone ? `<a href="https://wa.me/2${esc(e.phone)}" target="_blank" rel="noopener">${esc(e.phone)}</a>` : "—"}</td><td><span class="tag ${s[0]}">${esc(s[1])}</span>${e.may_sell ? " · ممكن يبيع" : ""}</td><td>${open(e, "نوشن")}</td></tr>`; }).join("");
  }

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
  $("#find").oninput = drawGrid;
  $("#grid").onchange = (ev) => {
    const k = ev.target.value;
    if (ev.target.checked && picks.length === 8) { ev.target.checked = false; return msg("كفاية 8. شيل واحد الأول.", true); }
    picks = ev.target.checked ? [...picks, k] : picks.filter((x) => x !== k); dirty = true; count();
  };
  // بيكمّل على اللي اخترته: المسجّلين بترتيب التسجيل، بعده اللي ما لعبش خالص، بعده اللي لعب من زمان
  $("#auto").onclick = () => {
    const at = (b) => { const p = playedAt(b); return b.line ? -1 : p ? Date.parse(p) : 0; };
    const rest = pool().filter((b) => !picks.includes(b.k)).map((b) => [at(b), b.line ? b.code : Math.random(), b.k]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    if (picks.length === 8) picks = []; // دوسة تانية: 8 غيرهم
    picks = [...picks, ...rest.slice(0, 8 - picks.length).map((x) => x[2])]; dirty = true; $("#find").value = ""; drawGrid();
  };
  $("#save").onclick = async () => { const x = date, b = $("#save"); b.disabled = true; b.textContent = "بنحفظ…"; dirty = false; if (!(await act({ action: "day", date: x, picks }, `جولة ${label(x)} جاهزة`))) { dirty = true; count(); } };
  $("#clear").onclick = () => { if (confirm(`تفضّي جولة ${label(date)}؟`)) { dirty = false; act({ action: "day", date, picks: [] }, "اليوم اتفضّى"); } };
  $("#dash").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-out], [data-day]"); if (!b) return;
    if (b.dataset.out) return confirm("تخرّج البايك ده من الجولة؟ مش هيرجع فيها تاني.") && act({ action: "out", id: Number(b.dataset.out) }, "خرج من الجولة");
    if (dirty && !confirm("اختياراتك في اليوم ده لسه ما اتحفظتش. تسيبها؟")) return;
    choose(b.dataset.day); $("#find").value = ""; drawDays(); drawGrid();
  });
  if (key) load(); else showLogin();
})();
