// بروفايل ميكانيكي (/m/<id>): تقييم الزباين.
// لازم الزبون يدخل بحساب جوجل. تقييم واحد لكل حساب (يقدر يعدّله أو يمسحه). الحماية في Supabase (RLS).
(function () {
  const box = document.getElementById("rvForm");
  if (!box) return;
  const MID = Number(box.dataset.id);
  const SB_LIB = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.58.0/dist/umd/supabase.min.js";
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const starsTxt = (n) => "★★★★★".slice(0, n) + "☆☆☆☆☆".slice(0, 5 - n);
  const toast = (t) => { const el = document.getElementById("toast"); if (!el) return; el.textContent = t; el.classList.add("show"); setTimeout(() => el.classList.remove("show"), 2200); };

  // في جلسة محفوظة؟ (من غير ما نحمّل المكتبة)
  let hasSession = false;
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^sb-.+-auth-token$/.test(k) && localStorage.getItem(k)) { hasSession = true; break; } } } catch (e) { /* ignore */ }

  let sb = null;
  async function client() {
    if (sb) return sb;
    if (!window.supabase) await new Promise((ok, no) => { const s = document.createElement("script"); s.src = SB_LIB; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
    const cfg = await (await fetch("/api/config", { cache: "no-store" })).json();
    if (!cfg.url || !cfg.anonKey) throw new Error("config");
    sb = window.supabase.createClient(cfg.url, cfg.anonKey);
    return sb;
  }

  function loginView() {
    box.innerHTML = `<div class="rv-cta"><b>اتعاملت معاه؟ قيّمه وساعد غيرك</b><small>علشان التقييمات تبقى حقيقية، لازم تدخل بحساب جوجل. تقييم واحد لكل حساب.</small>
      <button type="button" class="btn btn-ghost" id="rvLogin">ادخل بجوجل وقيّم</button></div>`;
    document.getElementById("rvLogin").onclick = async () => {
      try {
        const c = await client();
        const { error } = await c.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + location.pathname } });
        if (error) throw error;
      } catch (e) { console.warn("[mechanic] login", e); toast("الدخول مش شغال دلوقتي — جرّب من «حسابي»"); }
    };
  }

  function formView(user, mine) {
    const meta = user.user_metadata || {};
    const first = String(mine ? mine.reviewer_name : (meta.full_name || meta.name || "")).trim().split(/\s+/)[0] || "";
    let stars = mine ? mine.stars : 0;
    box.innerHTML = `<form class="rv-form" novalidate>
      <b>${mine ? "تقييمك" : "قيّم الميكانيكي ده"}</b>
      <div class="rv-stars" role="radiogroup" aria-label="عدد النجوم">${[1, 2, 3, 4, 5].map((n) => `<button type="button" role="radio" data-n="${n}" aria-label="${n} من 5">★</button>`).join("")}</div>
      <label>اسمك اللي هيظهر<input name="rname" maxlength="40" required value="${esc(first)}" /></label>
      <label>تعليق <small>(اختياري)</small><textarea name="comment" maxlength="300" placeholder="الشغل كان عامل إزاي؟ الأسعار؟ المواعيد؟">${esc(mine ? mine.comment || "" : "")}</textarea></label>
      <div class="rv-actions"><button class="btn btn-primary" type="submit">${mine ? "عدّل تقييمي" : "انشر تقييمي"}</button>${mine ? `<button class="btn btn-ghost rv-del" type="button">امسح تقييمي</button>` : ""}</div>
    </form>`;
    const f = box.querySelector("form"), btns = [...f.querySelectorAll(".rv-stars button")];
    const paint = () => btns.forEach((b) => { const on = Number(b.dataset.n) <= stars; b.classList.toggle("on", on); b.setAttribute("aria-checked", Number(b.dataset.n) === stars ? "true" : "false"); });
    btns.forEach((b) => (b.onclick = () => { stars = Number(b.dataset.n); paint(); }));
    paint();
    f.onsubmit = async (e) => {
      e.preventDefault();
      if (!stars) return toast("اختار عدد النجوم");
      const name = f.rname.value.trim().slice(0, 40), comment = f.comment.value.trim().slice(0, 300) || null;
      if (!name) { f.rname.focus(); return toast("اكتب اسمك"); }
      const sub = f.querySelector('[type="submit"]'); sub.disabled = true;
      try {
        const c = await client();
        const q = mine
          ? c.from("mechanic_reviews").update({ stars, comment, reviewer_name: name, updated_at: new Date().toISOString() }).eq("id", mine.id).select("id, stars, comment, reviewer_name").single()
          : c.from("mechanic_reviews").insert({ mechanic_id: MID, stars, comment, reviewer_name: name }).select("id, stars, comment, reviewer_name").single();
        const { data, error } = await q;
        if (error) throw error;
        showMine(data, true);
        toast("اتنشر تقييمك ✓");
        formView(user, data);
      } catch (x) {
        console.warn("[mechanic] save", x);
        toast(/row-level|policy/i.test(String(x.message || "")) ? "الميكانيكي ده مش متاح للتقييم دلوقتي" : "ما اتحفظش — جرّب تاني");
      } finally { sub.disabled = false; }
    };
    const del = f.querySelector(".rv-del");
    if (del) del.onclick = async () => {
      if (!confirm("تمسح تقييمك؟")) return;
      try { const c = await client(); const { error } = await c.from("mechanic_reviews").delete().eq("id", mine.id); if (error) throw error; const el = document.getElementById("rvMine"); if (el) el.remove(); toast("اتمسح ✓"); formView(user, null); }
      catch (x) { toast("ما اتمسحش — جرّب تاني"); }
    };
  }

  // تقييمك بيظهر فوق القايمة على طول (القايمة العامة بتتحدّث خلال دقيقة)
  function showMine(r, fresh) {
    const list = document.getElementById("rvList"); if (!list) return;
    const empty = list.querySelector(".rv-empty"); if (empty) empty.remove();
    let el = document.getElementById("rvMine");
    if (!el) { el = document.createElement("article"); el.className = "rv rv-mine"; el.id = "rvMine"; list.prepend(el); }
    el.innerHTML = `<div class="rv-top"><b>${esc(String(r.reviewer_name).split(/\s+/)[0])} <small>(تقييمك)</small></b><span class="stars">${starsTxt(r.stars)}</span></div>${r.comment ? `<p>${esc(r.comment)}</p>` : ""}${fresh ? `<small>اتنشر دلوقتي</small>` : ""}`;
  }

  async function start() {
    // راجع من جوجل؟ (التوكن في اللينك) → المكتبة بتسجّل الدخول وتمسحه
    const back = /access_token=|[?&]code=/.test(location.hash + location.search);
    if (!hasSession && !back) return loginView();
    if (back) setTimeout(() => document.getElementById("reviews").scrollIntoView({ behavior: "smooth" }), 400);
    box.innerHTML = `<div class="rv-cta"><small>بنجهّز التقييم…</small></div>`;
    try {
      const c = await client();
      const { data: { session } } = await c.auth.getSession();
      if (!session) return loginView();
      const { data: mine } = await c.from("mechanic_reviews").select("id, stars, comment, reviewer_name").eq("mechanic_id", MID).maybeSingle();
      formView(session.user, mine || null);
    } catch (e) { console.warn("[mechanic] start", e); loginView(); }
  }
  start();
})();
