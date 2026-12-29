// بيعدّ الضغطات على أزرار واتساب YJ (whatsapp_click) ومكان الزرار — من غير ما يغيّر الزرار أو اللينك أو الرسالة.
// أرقام أصحاب البايكات والميكانيكية مش بتتعد هنا (دول مش بيكلموا YJ).
(function () {
  var YJ = ["201041322971", "201065173490"];
  var PAGES = { home: "home", bikes: "bikes_list", parts: "parts", sell: "sell" };

  function isYJ(href) {
    var m = /^https:\/\/(?:wa\.me\/|api\.whatsapp\.com\/send\?phone=)(\d+)/.exec(href || "");
    return !!m && YJ.indexOf(m[1]) > -1;
  }
  function whereOf(el) {
    if (/^\/b\//.test(location.pathname)) return "bike_page";
    if (el && el.closest) {
      if (el.closest("#quiz")) return "quiz";
      if (el.closest("#modal, #modalCta")) return "bike_page"; // تفاصيل البايك المفتوحة فوق الليستة
    }
    var page = document.body.getAttribute("data-page") || location.pathname.split("/")[1] || "other";
    return PAGES[page] || String(page).toLowerCase().replace(/[^a-z_]/g, "_").slice(0, 30);
  }
  // الرسالة نفسها بتقول البايك أنهي («بايك كود 545») أو إن القطعة شكمان — علشان /stats تقدر تفصّلهم
  function textOf(el) { try { return new URL(el.href).searchParams.get("text") || ""; } catch (e) { return ""; } }
  function hit(el) {
    try {
      var w = whereOf(el), t = textOf(el), m = /بايك كود (\d{1,6})/.exec(t);
      if (w === "parts" && /شكمان/.test(t)) w = "exhausts";
      var h = /^\/b\//.test(location.pathname) ? "" : m ? "#bike-" + m[1] : /^#bike-\d+$/.test(location.hash) ? location.hash : "";
      var body = JSON.stringify({ where: w, path: location.pathname + h });
      var blob = new Blob([body], { type: "application/json" });
      if (navigator.sendBeacon && navigator.sendBeacon("/api/lead?op=click", blob)) return;
      fetch("/api/lead?op=click", { method: "POST", headers: { "Content-Type": "application/json" }, body: body, keepalive: true }).catch(function () {});
    } catch (e) { /* العدّ عمره ما يوقف الواتساب */ }
  }

  var last = 0; // آخر ضغطة لينك اتعدّت
  function onClick(e) {
    if (e.type === "auxclick" && e.button !== 1) return;
    var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    if (!a || !isYJ(a.href) || a.closest("#waFallback")) return; // waFallback: نفس المحاولة اتعدّت خلاص
    last = Date.now();
    hit(a);
  }
  // على window علشان يسبق معالج send-wa.js اللي على document
  window.addEventListener("click", onClick, true);
  window.addEventListener("auxclick", onClick, true);

  // عدّاد مشاهدات كل بايك: صفحة /b/كود، أو تفاصيل البايك اللي بتفتح فوق الليستة (app.js بيحط الكود في yjViews)
  function view(code) {
    try {
      var body = JSON.stringify({ code: Number(code) });
      if (navigator.sendBeacon && navigator.sendBeacon("/api/lead?op=view", new Blob([body], { type: "application/json" }))) return;
      fetch("/api/lead?op=view", { method: "POST", headers: { "Content-Type": "application/json" }, body: body, keepalive: true }).catch(function () {});
    } catch (e) { /* العدّ عمره ما يوقف الصفحة */ }
  }
  var bp = /^\/b\/(\d+)\/?$/.exec(location.pathname);
  if (bp) view(bp[1]);
  (window.yjViews || []).forEach(view);
  window.yjViews = { push: view };

  // الفورمات اللي بتفتح واتساب بنفسها (sendWA في send-wa.js): بنعدّ وبعدين بننده نفس الدالة زي ما هي
  if (typeof window.sendWA === "function") {
    var open = window.sendWA;
    window.sendWA = function (phone) {
      var q = document.getElementById("quiz");
      if (YJ.indexOf(String(phone)) > -1 && Date.now() - last > 1000) hit(q && q.classList.contains("open") ? q : null);
      return open.apply(this, arguments);
    };
  }
})();
