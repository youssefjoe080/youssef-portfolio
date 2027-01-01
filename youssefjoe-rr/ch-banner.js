// «تحدي YJ» بره صفحته: البطل متثبّت فوق في الرئيسية يومين، والبوستر الكبير تحته (الكلام الثابت في index.html)، والشريط في صفحة البايكات.
(function () {
  // جوجل رجّعه على الرئيسية بدل صفحة التحدي؟ نكمّله لصوته (cup: آخر نهائي بالنظام القديم، بيتشال مع ch-cup.js)
  try { var v = JSON.parse(localStorage.getItem("ch_vote")); if (v && Date.now() - v.at < 9e5 && /access_token=|[?&]code=/.test(location.hash + location.search)) return location.replace("/challenge" + location.search + location.hash); } catch (e) { /* عادي */ }
  var at = document.querySelector("[data-ch-banner]"), P = document.querySelector("[data-ch-poster]"), C = document.querySelector("[data-champs]");
  if (!at && !P) return;
  if (P && window.IntersectionObserver) new IntersectionObserver(function (x) { P.classList.toggle("is-off", !x[0].isIntersecting); }).observe(P); // الحركة بتقف والبوستر مش باين
  if (C && Date.now() < Date.parse("2027-01-01T19:00:00Z")) C.hidden = true; // أول بطل لسه ما اتعلنش
  fetch("/api/mech?op=ch-state").then(function (r) { return r.json(); }).then(function (s) {
    if (C) YJChamp.strip(C, s.champs || []);
    if (!s.ok || !s.configured) return;
    var t = Date.parse(s.now), d = s.day, w = s.week, stage = !d || t >= Date.parse(d.ends) ? 0 : t < Date.parse(d.cut) ? 1 : d.a ? 2 : 0;
    var ms = w ? w.matches.filter(function (x) { return !x.winner && Date.parse(x.starts) <= t && t < Date.parse(x.ends); }) : [], m = ms[Math.floor(Math.random() * ms.length)]; // cup
    var duel = m ? { list: w.entries, a: m.a, b: m.b, ends: m.ends, last: ms.length === 1 } : stage === 2 ? { list: d.bikes, a: d.a, b: d.b, ends: d.ends, last: true } : null;
    var bike = function (id) { return duel.list.find(function (e) { return e.id === id; }); };
    var name = function (id) { return short(bike(id).model); }, short = function (x) { return x.replace(/\s*\([^)]*\)/g, "").replace(/^(honda|yamaha|suzuki|kawasaki|bmw|ktm|benelli|ducati|triumph|harley[- ]davidson|aprilia|sym|bajaj|tvs)\s+(?=\S)/i, "") || x; };
    if (P) poster(); else strip();

    function poster() {
      var $ = function (q) { return P.querySelector(q); }, hook = $(".chp-hook"), when = $(".chp-when b"), sub = $(".chp-when span"), go = $(".chp-go");
      if (duel) {
        var box = document.createElement("div"); box.className = "chp-duel"; box.innerHTML = "<figure><img alt='' decoding='async'><figcaption><bdi></bdi></figcaption></figure><figure><img alt='' decoding='async'><figcaption><bdi></bdi></figcaption></figure><b>ضد</b>";
        [duel.a, duel.b].forEach(function (id, i) { var f = box.children[i]; f.querySelector("img").src = bike(id).photo; f.querySelector("bdi").textContent = name(id); });
        P.classList.add("is-live"); $(".chp-art").remove(); P.insertBefore(box, $(".chp-foot"));
        hook.textContent = duel.last ? "النهائي شغال. مين البطل؟" : "التصويت شغال. مين يكمّل؟"; when.textContent = duel.last ? "البطل بيتعلن 9 بالليل" : "التصويت بيقفل 9 بالليل"; sub.textContent = "والناس هي اللي بتختار"; go.textContent = "صوّت دلوقتي";
      } else if (stage === 1) {
        var top = d.bikes.filter(function (e) { return !e.out; }).sort(function (x, y) { return y.v1 - x.v1; }); // المتصدّر دلوقتي، لو في واحد لوحده في الأول
        if (top[1] && top[0].v1 > top[1].v1) { var n = document.createElement("bdi"); n.textContent = short(top[0].model); hook.textContent = " في الأول دلوقتي"; hook.prepend(n); }
        when.textContent = "التصويت بيقفل 7 بالليل"; sub.textContent = "من غير تسجيل"; go.textContent = "صوّت دلوقتي";
      }
    }
    function strip() {
      var b = document.createElement("b"), n = document.createElement("small"), a = document.createElement("a"), txt = document.createElement("span");
      if (duel) { b.innerHTML = "<bdi></bdi> ضد <bdi></bdi>"; b.children[0].textContent = name(duel.a); b.children[1].textContent = name(duel.b); n.textContent = duel.last ? "نهائي تحدي YJ. صوّت للبطل" : "تحدي YJ. صوّت للأحسن"; }
      else if (stage === 1) { b.textContent = "تحدي YJ شغال دلوقتي"; n.textContent = "8 بايكات، صوّت لواحد من غير تسجيل"; }
      else { b.textContent = "تحدي YJ كل يوم 9 بالليل"; n.textContent = "8 بايكات، والناس بتختار البطل"; }
      a.className = "strip ch-strip"; a.href = "/challenge"; txt.className = "st-txt"; txt.append(b, n);
      a.innerHTML = '<span class="st-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 5H4.5v1.5A3.5 3.5 0 0 0 8 10M16 5h3.5v1.5A3.5 3.5 0 0 1 16 10M12 13v4M8.5 20h7M10 17h4v3h-4z"/></svg></span><span class="st-go"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></span>';
      a.insertBefore(txt, a.lastChild); at.appendChild(a); at.hidden = false;
    }
  }).catch(function () { if (C && !C.children.length) C.hidden = true; /* من غير بانر، الصفحة عادية */ });
})();
