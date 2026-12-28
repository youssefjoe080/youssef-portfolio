// بانر «تحدي YJ» في الرئيسية وصفحة البايكات. مابيظهرش غير لما التحدي يكون متفعّل.
(function () {
  // جوجل رجّعه على الرئيسية بدل صفحة التحدي؟ نكمّله لصوته
  try { var v = JSON.parse(localStorage.getItem("ch_vote")); if (v && Date.now() - v.at < 9e5 && /access_token=|[?&]code=/.test(location.hash + location.search)) return location.replace("/challenge" + location.search + location.hash); } catch (e) { /* عادي */ }
  var at = document.querySelector("[data-ch-banner]");
  if (!at) return;
  fetch("/api/mech?op=ch-state").then(function (r) { return r.json(); }).then(function (s) {
    if (!s.ok || !s.configured) return;
    var now = Date.now(), w = s.week, m = w && w.matches.find(function (x) { return !x.winner && Date.parse(x.starts) <= now && now < Date.parse(x.ends); });
    var name = function (id) { return (w.entries.find(function (e) { return e.id === id; }) || {}).model.replace(/\s*\([^)]*\)/g, "").replace(/^(honda|yamaha|suzuki|kawasaki|bmw|ktm|benelli|ducati|triumph|harley[- ]davidson|aprilia|sym|bajaj|tvs)\s+(?=\S)/i, ""); };
    var day = new Date(w && Date.parse(w.starts) > now ? w.starts : s.next_start).toLocaleDateString("ar-EG-u-nu-latn", { timeZone: "Africa/Cairo", weekday: "long", day: "numeric", month: "long" }).replace("،", "");
    var soon = w && Date.parse(w.starts) > now;
    var b = document.createElement("b"), t = document.createElement("small"), a = document.createElement("a"), txt = document.createElement("span");
    if (m) { b.innerHTML = "<bdi></bdi> ضد <bdi></bdi>"; b.children[0].textContent = name(m.a); b.children[1].textContent = name(m.b); t.textContent = "تحدي النهارده. صوّت للأحسن"; }
    else if (soon) { b.textContent = "تحدي YJ يبدأ " + day; t.textContent = "شوف الـ8 موتوسيكلات والجدول"; }
    else { b.textContent = "دخّل بايكك تحدي YJ"; t.textContent = "لسه بنجمع الـ8. أول ماتش " + day; }
    a.className = "strip ch-strip"; a.href = "/challenge"; txt.className = "st-txt"; txt.append(b, t);
    a.innerHTML = '<span class="st-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 5H4.5v1.5A3.5 3.5 0 0 0 8 10M16 5h3.5v1.5A3.5 3.5 0 0 1 16 10M12 13v4M8.5 20h7M10 17h4v3h-4z"/></svg></span><span class="st-go"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></span>';
    a.insertBefore(txt, a.lastChild); at.appendChild(a); at.hidden = false;
  }).catch(function () { /* من غير بانر، الصفحة عادية */ });
})();
