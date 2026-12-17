// صفحة الاشتراك (/subscribe): زرار الاشتراك بيبعت رسالة واتساب جاهزة بإيميل الحساب.
// الإيميل بنقراه من جلسة Supabase المحفوظة في المتصفح (من غير ما نحمّل المكتبة).
(function () {
  const box = document.getElementById("spCta");
  if (!box) return;
  const WA = "201041322971";
  const esc = (v) => String(v || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const WA_ICON = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-3.3-.8-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2.1 1-2.4c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.3.5-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.1 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.2.1.7-.1 1.3z"/></svg>`;
  let email = "";
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!/^sb-.+-auth-token$/.test(k)) continue;
      const v = JSON.parse(localStorage.getItem(k) || "null");
      const u = v && (v.user || (v.currentSession && v.currentSession.user));
      if (u && u.email) { email = u.email; break; }
    }
  } catch (e) { /* private mode */ }
  const wa = (t) => `https://wa.me/${WA}?text=${encodeURIComponent(t)}`;
  if (email) {
    box.innerHTML = `<a class="btn btn-wa" target="_blank" rel="noopener" href="${wa(`السلام عليكم، عايز أشترك في اشتراك YJ الشهري (100 ج.م).\nإيميل حسابي: ${email}\nابعتلي رقم التحويل (إنستاباي أو فودافون كاش).`)}">${WA_ICON}<span>اشترك على واتساب</span></a>
      <span class="sp-who">هيتفعّل على حسابك: <b>${esc(email)}</b></span>`;
  } else {
    box.innerHTML = `<a class="btn btn-primary" href="/account">ادخل حسابك بجوجل الأول</a>
      <a class="btn btn-ghost" target="_blank" rel="noopener" href="${wa("السلام عليكم، عندي سؤال عن اشتراك YJ الشهري.")}">${WA_ICON}<span>اسأل على واتساب</span></a>
      <span class="sp-who">الاشتراك بيتربط بحسابك، علشان كده محتاج تدخل الأول.</span>`;
  }
})();
