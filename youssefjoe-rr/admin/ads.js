// /admin/ads — «إعلان 200»: المستنية تأكيد التحويل والنشر + المنشورة وكام واحد كلّم صاحبها. نفس مفتاح الأدمن.
(function () {
  const KEY_NAME = "yj_admin_key";
  const $ = (s) => document.querySelector(s);
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (iso) => { try { return new Date(iso).toLocaleString("ar-EG-u-nu-latn", { timeZone: "Africa/Cairo", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }); } catch (e) { return iso || ""; } };
  const hoursSince = (iso) => Math.floor((Date.now() - Date.parse(iso)) / 36e5);
  const safeUrl = (u) => (/^https:\/\//.test(String(u || "")) ? u : "");

  let key = "";
  try { key = localStorage.getItem(KEY_NAME) || sessionStorage.getItem(KEY_NAME) || ""; } catch (e) { key = ""; }
  let msgT;
  function msg(t, bad) { const m = $("#msg"); m.textContent = t; m.className = "adm-msg" + (bad ? " err" : ""); m.hidden = false; clearTimeout(msgT); msgT = setTimeout(() => (m.hidden = true), 3500); }
  function showLogin(err) { $("#dash").hidden = true; $("#login").hidden = false; const e = $("#loginErr"); if (err) { e.textContent = err; e.hidden = false; } else e.hidden = true; }
  function saveKey(k, remember) { key = k; try { localStorage.removeItem(KEY_NAME); sessionStorage.removeItem(KEY_NAME); (remember ? localStorage : sessionStorage).setItem(KEY_NAME, k); } catch (e) { /* ignore */ } }
  function forget() { key = ""; try { localStorage.removeItem(KEY_NAME); sessionStorage.removeItem(KEY_NAME); } catch (e) { /* ignore */ } }

  function row(a, kind) {
    const h = hoursSince(a.created);
    const late = kind === "pending" && h >= 48;
    const notion = safeUrl(a.url), tt = safeUrl(a.tiktok);
    return `<article class="ad-row${late ? " late" : ""}">
      <div class="t"><b dir="auto">#${esc(a.code)} · ${esc(a.title)}</b><span>${esc(a.price)} ألف</span></div>
      <div class="meta">
        ${kind === "pending" ? `<span class="tag ${late ? "bad" : "warn"}">${late ? `بقاله ${h} ساعة — اتأخر` : `بقاله ${h} ساعة`}</span>` : ""}
        ${kind === "live" ? `<span class="tag ok">منشور</span>${tt ? `<span class="tag ok">فيه فيديو</span>` : a.video ? `<span class="tag warn">الفيديو لسه: مفيش لينك تيك توك</span>` : ""}` : ""}
        <span class="tag">${esc(a.paid)} جنيه، ${a.video ? "بفيديو" : "على الموقع بس"}</span>
        ${kind === "old" ? `<span class="tag">${esc(a.site || "—")}${a.status ? " · " + esc(a.status) : ""}</span>` : ""}
        <span class="tag" dir="ltr">${esc(a.phone)}</span>
        ${a.txn ? `<span class="tag">رقم العملية: <span dir="ltr">${esc(a.txn)}</span></span>` : ""}
      </div>
      <small>اتبعت ${esc(fmt(a.created))}</small>
      ${kind !== "pending" ? `<div class="cnt"><div><b>${a.contacts.today}</b><small>كلّموه النهارده</small></div><div><b>${a.contacts.week}</b><small>آخر 7 أيام</small></div><div><b>${a.contacts.total}</b><small>من الأول</small></div></div>` : ""}
      <div class="acts">
        ${notion ? `<a class="btn btn-ghost" href="${esc(notion)}" target="_blank" rel="noopener">افتح في نوشن</a>` : ""}
        ${kind === "live" ? `<a class="btn btn-ghost" href="/b/${esc(a.code)}" target="_blank" rel="noopener">صفحة البايك</a>` : ""}
        ${tt ? `<a class="btn btn-ghost" href="${esc(tt)}" target="_blank" rel="noopener">الفيديو</a>` : ""}
        <a class="btn btn-ghost" href="https://wa.me/2${esc(a.phone)}" target="_blank" rel="noopener">واتساب صاحبه</a>
      </div>
    </article>`;
  }

  async function load() {
    if (!key) return showLogin();
    $("#reload").disabled = true;
    let r, d = {};
    try { r = await fetch("/api/ad?op=stats", { cache: "no-store", headers: { "x-admin-key": key } }); d = await r.json(); } catch (e) { d = { ok: false, error: "النت فصل — جرّب تاني." }; }
    $("#reload").disabled = false;
    if (r && r.status === 401) { forget(); return showLogin("المفتاح غلط."); }
    if (!d.ok) { if ($("#dash").hidden) return showLogin(d.error); return msg(d.error, true); }
    $("#login").hidden = true; $("#dash").hidden = false;
    $("#lastSync").textContent = "آخر تحديث: " + fmt(new Date().toISOString());
    $("#countsWarn").hidden = !!d.countsOk;
    const ads = d.ads || [];
    const live = ads.filter((a) => a.site === "منشور" && !a.archived).sort((x, y) => y.contacts.week - x.contacts.week || y.contacts.total - x.contacts.total);
    const pending = ads.filter((a) => a.site === "مراجعة" && !a.archived).sort((x, y) => Date.parse(x.created) - Date.parse(y.created));
    const old = ads.filter((a) => !live.includes(a) && !pending.includes(a));
    $("#pendN").textContent = pending.length; $("#liveN").textContent = live.length; $("#oldN").textContent = old.length;
    $("#pending").innerHTML = pending.length ? pending.map((a) => row(a, "pending")).join("") : `<div class="empty">مفيش طلبات مستنية ✓</div>`;
    $("#live").innerHTML = live.length ? live.map((a) => row(a, "live")).join("") : `<div class="empty">لسه مفيش إعلانات منشورة</div>`;
    $("#old").innerHTML = old.length ? old.map((a) => row(a, "old")).join("") : `<div class="empty">—</div>`;
  }
  $("#loginForm").onsubmit = (e) => { e.preventDefault(); const f = e.target; saveKey(f.key.value.trim(), f.remember.checked); f.key.value = ""; load(); };
  $("#reload").onclick = load;
  $("#logout").onclick = () => { forget(); showLogin(); };
  load();
})();
