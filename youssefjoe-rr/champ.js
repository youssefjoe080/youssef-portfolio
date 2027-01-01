// ====== «بطل YJ» ======
// 1) شريط البطل فوق في الرئيسية وصفحة التحدي: أبطال آخر يومين (القايمة بتيجي جاهزة من ch-state).
// 2) الشارة على صفحة البايك (/b/<كود>) وفي شباك البايك جوه الموقع.
// 3) صفحة /champions: كل اللي كسبوا بالتاريخ.
(function () {
  var esc = function (v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var full = function (e) { return e.model + (e.year && e.model.indexOf(e.year) < 0 ? " " + e.year : ""); };
  // اسم قصير للأماكن الضيقة: من غير الماركة والأقواس والسنة
  var short = function (e) { return e.model.replace(/\s*\([^)]*\)/g, "").replace(/^(honda|yamaha|suzuki|kawasaki|bmw|ktm|benelli|ducati|triumph|harley[- ]davidson|aprilia|sym|bajaj|tvs)\s+(?=\S)/i, "") || e.model; };
  var cairo = function (iso, o) { o.timeZone = "Africa/Cairo"; return new Date(iso).toLocaleDateString("ar-EG-u-nu-latn", o).replace("،", ""); };
  var CUP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 5H4.5v1.5A3.5 3.5 0 0 0 8 10M16 5h3.5v1.5A3.5 3.5 0 0 1 16 10M12 13v4M8.5 20h7M10 17h4v3h-4z"/></svg>';
  // البايك معروض للبيع دلوقتي؟ (القايمة من app.js، ومش موجودة في /b)
  var onSale = function (e) { try { return !!e.code && bikes.some(function (b) { return b.code === e.code && b.status === "available"; }); } catch (x) { return false; } };
  var href = function (e) { return onSale(e) ? "/b/" + e.code : "/champions"; };
  var img = function (e, lazy) { return '<img src="' + esc(e.photo) + '" alt="' + esc(full(e)) + '" decoding="async"' + (lazy ? ' loading="lazy"' : "") + " />"; };
  // صورة بايك اتشال من الموقع: مكانها كاس، مش علامة مكسورة
  document.addEventListener("error", function (ev) { var i = ev.target; if (i.tagName === "IMG" && i.closest(".champs, .cl-pic, .ch")) { var s = document.createElement("span"); s.className = "no-pic"; s.innerHTML = CUP; i.replaceWith(s); } }, true);

  function strip(el, list) {
    if (!el) return;
    el.hidden = !list.length;
    var h = list.slice(0, 2).map(function (e) {
      return '<a href="' + href(e) + '"><span class="cm-pic">' + img(e) + '<em aria-hidden="true">1</em></span><span class="cm-txt"><small>بطل <bdi translate="no">YJ</bdi><i> ' + cairo(e.since, { weekday: "long" }) + '</i></small><b dir="ltr">' + esc(list.length > 1 ? short(e) : full(e)) + "</b></span></a>";
    }).join("");
    if (el.chHtml !== h) { el.innerHTML = el.chHtml = h; el.className = "champs" + (list.length > 1 ? " two" : ""); }
  }

  var all; // كل الأبطال، مرة واحدة في الصفحة
  function load() { return all || (all = fetch("/api/mech?op=ch-champs").then(function (r) { return r.json(); }).then(function (d) { if (!d.ok) throw new Error(d.error); return d.items || []; }).catch(function (e) { all = null; throw e; })); }
  function badge(code, put) {
    load().then(function (items) {
      var won = items.filter(function (e) { return e.code === code; }); if (!won.length) return;
      var a = document.createElement("a"); a.className = "champ-badge"; a.href = "/champions"; a.title = "كسب تحدي YJ يوم " + cairo(won[0].since, { day: "numeric", month: "long", year: "numeric" });
      a.innerHTML = CUP + '<span>بطل <bdi translate="no">YJ</bdi>' + (won.length > 1 ? " ×" + won.length : "") + "</span>"; put(a);
    }).catch(function () { /* من غير شارة، الصفحة عادية */ });
  }
  window.YJChamp = { strip: strip };

  // صفحة البايك لوحدها
  var page = /^\/b\/(\d+)/.exec(location.pathname), chips = document.querySelector(".info .chips");
  if (page && chips) badge(Number(page[1]), function (a) { chips.before(a); });
  // شباك البايك جوه الموقع (app.js بيرسمه من جديد مع كل بايك)
  var info = document.getElementById("mInfo");
  if (info) new MutationObserver(function () {
    var p = info.querySelector(".pill-code"), h = info.querySelector("h2"); if (!p || !h || h.champ) return; h.champ = 1;
    badge(Number(p.textContent.replace("#", "")), function (a) { if (h.isConnected) h.before(a); });
  }).observe(info, { childList: true });

  // صفحة الأبطال: الأحدث الأول، وكل شهر لوحده
  var L = document.getElementById("champList");
  if (L) load().then(function (items) {
    if (!items.length) { L.innerHTML = '<div class="ch-box"><h2>لسه مفيش أبطال</h2><p class="ch-lead">أول بطل بيتعلن أول ما نهائي التحدي يخلص الساعة 9 بالليل.</p><a class="btn btn-primary ch-go" href="/challenge">صوّت في التحدي</a></div>'; return; }
    var month = "";
    L.innerHTML = items.map(function (e, i) {
      var m = cairo(e.since, { month: "long", year: "numeric" }), head = m !== month ? (month ? "</ol>" : "") + "<h2>" + m + '</h2><ol class="cl">' : ""; month = m;
      return head + "<li" + (i ? "" : ' class="last"') + '><div class="cl-pic">' + img(e, i > 2) + '</div><div class="cl-txt"><time datetime="' + esc(e.since) + '">' + cairo(e.since, { weekday: "long", day: "numeric", month: "long" }) + '</time><h3 dir="ltr">' + esc(full(e)) + "</h3><p>" + (e.v + e.vs ? "كسب النهائي " + e.v + " مقابل " + e.vs : "كسب بأصوات الجولة الأولى") + "</p>" + (onSale(e) ? '<a href="/b/' + e.code + '">معروض للبيع، شوف سعره</a>' : "") + "</div></li>";
    }).join("") + "</ol>";
  }).catch(function () { L.innerHTML = '<div class="ch-box"><h2>القايمة مش راضية تفتح</h2><p class="ch-lead">اتأكد من النت وحدّث الصفحة.</p></div>'; });
})();
