// «تحدي YJ»: البوستر الكبير في الرئيسية (الكلام الثابت في index.html، وهنا الميعاد والأماكن وماتش النهارده)، والشريط في صفحة البايكات.
(function () {
  // جوجل رجّعه على الرئيسية بدل صفحة التحدي؟ نكمّله لصوته
  try { var v = JSON.parse(localStorage.getItem("ch_vote")); if (v && Date.now() - v.at < 9e5 && /access_token=|[?&]code=/.test(location.hash + location.search)) return location.replace("/challenge" + location.search + location.hash); } catch (e) { /* عادي */ }
  var at = document.querySelector("[data-ch-banner]"), P = document.querySelector("[data-ch-poster]");
  if (!at && !P) return;
  fetch("/api/mech?op=ch-state").then(function (r) { return r.json(); }).then(function (s) {
    if (!s.ok || !s.configured) return;
    var now = Date.now(), w = s.week, ms = w ? w.matches.filter(function (x) { return !x.winner && Date.parse(x.starts) <= now && now < Date.parse(x.ends); }) : [];
    var m = ms[Math.floor(Math.random() * ms.length)]; // كل الماتشات بتاخد فرصتها في الظهور
    var name = function (id) { return (w.entries.find(function (e) { return e.id === id; }) || {}).model.replace(/\s*\([^)]*\)/g, "").replace(/^(honda|yamaha|suzuki|kawasaki|bmw|ktm|benelli|ducati|triumph|harley[- ]davidson|aprilia|sym|bajaj|tvs)\s+(?=\S)/i, ""); };
    var day = new Date(w && Date.parse(w.starts) > now ? w.starts : s.next_start).toLocaleDateString("ar-EG-u-nu-latn", { timeZone: "Africa/Cairo", weekday: "long", day: "numeric", month: "long" }).replace("،", "");
    var soon = w && Date.parse(w.starts) > now;
    var n = (s.queue || s.pool).length, full = !m && (soon || n >= 8), shut = s.room === 0; // اتملى؟ التسجيل للتحدي اللي بعده (الدور والمواعيد من السيرفر)
    var next = function (o) { o.timeZone = "Africa/Cairo"; return new Date((s.starts || [])[Math.floor(n / 8)] || s.next_start).toLocaleDateString("ar-EG-u-nu-latn", o).replace("،", ""); };
    if (P) return poster(s, m, soon, name);
    var b = document.createElement("b"), t = document.createElement("small"), a = document.createElement("a"), txt = document.createElement("span");
    if (m) { b.innerHTML = "<bdi></bdi> ضد <bdi></bdi>"; b.children[0].textContent = name(m.a); b.children[1].textContent = name(m.b); t.textContent = "تحدي النهارده. صوّت للأحسن"; }
    else if (shut) { b.textContent = full ? "تحدي YJ يبدأ " + day : "تحدي YJ"; t.textContent = full ? "8 بايكات، واحد بس يكسب. شوف مين هيلعب" : "شوف الماتشات والبطل"; }
    else if (soon) { b.textContent = "تحدي YJ يبدأ " + day; t.textContent = "التسجيل مفتوح لتحدي " + next({ weekday: "long", day: "numeric", month: "long" }); }
    else if (full) { b.textContent = "احجز مكانك في تحدي YJ"; t.textContent = "التسجيل مفتوح لتحدي " + next({ weekday: "long", day: "numeric", month: "long" }); }
    else { b.textContent = "دخّل بايكك تحدي YJ"; t.textContent = "لسه بنجمع الـ8. أول ماتش " + day; }
    a.className = "strip ch-strip"; a.href = "/challenge"; txt.className = "st-txt"; txt.append(b, t);
    a.innerHTML = '<span class="st-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 5H4.5v1.5A3.5 3.5 0 0 0 8 10M16 5h3.5v1.5A3.5 3.5 0 0 1 16 10M12 13v4M8.5 20h7M10 17h4v3h-4z"/></svg></span><span class="st-go"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></span>';
    a.insertBefore(txt, a.lastChild); at.appendChild(a); at.hidden = false;
    function poster(s, m, soon, name) {
      var $ = function (q) { return P.querySelector(q); }, go = $(".chp-go"), when = $(".chp-when b"), sub = $(".chp-when span");
      var hour = function (iso) { return new Date(iso).toLocaleTimeString("en-US", { timeZone: "Africa/Cairo", hour: "numeric" }).replace(/\s?PM/, " بالليل").replace(/\s?AM/, " الصبح"); };
      var cta = function (t, href) { go.textContent = t; go.href = href; };
      if (m) {
        var en = function (id) { return w.entries.find(function (e) { return e.id === id; }); }, d = document.createElement("div");
        d.className = "chp-duel"; d.innerHTML = "<figure><img alt='' decoding='async'><figcaption><bdi></bdi></figcaption></figure><figure><img alt='' decoding='async'><figcaption><bdi></bdi></figcaption></figure><b>ضد</b>";
        [m.a, m.b].forEach(function (id, i) { var f = d.children[i]; f.querySelector("img").src = en(id).photo; f.querySelector("bdi").textContent = name(id); });
        P.classList.add("is-live"); $(".chp-art").remove(); P.insertBefore(d, $(".chp-foot"));
        $(".chp-hook").textContent = ms.length > 2 ? "ربع النهائي شغال. مين يكمّل؟" : ms.length === 2 ? "نص النهائي شغال. مين يكمّل؟" : "النهائي شغال. مين البطل؟"; when.textContent = "التصويت بيقفل " + hour(m.ends); sub.textContent = "والناس هي اللي بتختار";
        return cta("صوّت دلوقتي", "/challenge");
      }
      var at0 = soon ? w.starts : s.next_start, left = 8 - n;
      when.textContent = "أول ماتش " + day;
      var h = hour(at0).trim() + ". ";
      if (shut) { if (!full) when.textContent = "التسجيل وقف دلوقتي"; sub.textContent = full ? h + "شوف مين هيلعب" : "التحدي الجاي قريب"; return cta("شوف التحدي", "/challenge"); }
      if (full) { sub.textContent = "اتملى. احجز لـ" + next({ day: "numeric", month: "long" }); return cta("احجز مكانك", "/challenge#join"); }
      sub.textContent = h + (left === 1 ? "فاضل مكان واحد" : left === 2 ? "فاضل مكانين" : "فاضل " + left + " أماكن");
    }
  }).catch(function () { /* من غير بانر، الصفحة عادية */ });
})();
