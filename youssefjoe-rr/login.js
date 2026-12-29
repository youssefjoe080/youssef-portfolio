// ====== الدخول بجوجل: مكان واحد للتحدي و«حسابي» وتقييم الميكانيكي ======
// زرار جوجل لينك عادي، فبيفتح حتى لو مكتبة Supabase ما نزلتش. المكتبة لازمة بعد الرجوع من جوجل بس.
// الرابط والمفتاح عامّين (نفس DEFAULTS في api/config.js). لو مشروع Supabase اتغيّر، غيّرهم في الملفين.
(function () {
  const SB = "https://ekazjzznphxcyevtigac.supabase.co", KEY = "sb_publishable_YOhzyVw_vyplciXRWiQPzA_gcrHp3rX";
  const LIBS = ["/vendor/supabase-2.58.0.min.js", "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.58.0/dist/umd/supabase.min.js"];
  const UA = navigator.userAgent;
  // جوجل بيرفض الدخول من المتصفح اللي جوه التطبيقات: أندرويد بيكتب «wv»، وآيفون من غير «Safari/» (إلا لو الموقع نفسه على الشاشة الرئيسية)
  const inApp = /Instagram|FBAN|FBAV|FB_IAB|musical_ly|trill_|BytedanceWebview|TikTok|Snapchat|; wv\)/i.test(UA) || (/iPhone|iPad|iPod/.test(UA) && !/Safari\//.test(UA) && !navigator.standalone);

  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const late = (p, ms) => Promise.race([p, wait(ms).then(() => { throw new Error("timeout"); })]); // مفيش انتظار من غير نهاية
  const again = async (fn, n = 3) => { for (let i = 1; ; i++) { try { return await fn(); } catch (e) { if (i >= n) throw e; await wait(700 * i); } } };

  let libP = null;
  const lib = () => (window.supabase ? Promise.resolve() : (libP = libP || new Promise((ok, no) => {
    let left = LIBS.length, second = false;
    const add = (src) => { const s = document.createElement("script"); s.src = src; s.onload = () => (window.supabase ? ok() : s.onerror()); s.onerror = () => { if (!--left) no(new Error("lib")); else other(); }; document.head.appendChild(s); };
    const other = () => { if (!second && !window.supabase) { second = true; add(LIBS[1]); } };
    add(LIBS[0]); setTimeout(other, 6000); setTimeout(() => no(new Error("lib timeout")), 25000);
  }).catch((e) => { libP = null; throw e; })));
  // كل طلب ليه 12 ثانية (رفع الملفات من غير حد)
  const quick = (u, o = {}) => { if (/\/storage\//.test(String(u)) || o.signal) return fetch(u, o); const a = new AbortController(), t = setTimeout(() => a.abort(), 12000); return fetch(u, { ...o, signal: a.signal }).finally(() => clearTimeout(t)); };

  // ---------- الرجوع من جوجل ----------
  const h = new URLSearchParams(location.hash.slice(1)), q = new URLSearchParams(location.search);
  let token = h.get("access_token") && h.get("refresh_token") ? { access_token: h.get("access_token"), refresh_token: h.get("refresh_token") } : null;
  const back = !!token, failed = !back && (h.has("error") || q.has("error"));
  function clean() { ["error", "error_code", "error_description"].forEach((k) => q.delete(k)); history.replaceState(null, "", location.pathname + (String(q) ? "?" + q : "")); }

  let sb = null, enter = null, entered = false;
  async function client() {
    await lib();
    // من غير قفل بين التابات: تاب متجمّد كان بيوقف الدخول في باقي التابات
    if (!sb) sb = window.supabase.createClient(SB, KEY, { auth: { detectSessionInUrl: false, lock: (_n, _t, fn) => fn() }, global: { fetch: quick } });
    if (token) await (enter = enter || again(async () => {
      const { error } = await sb.auth.setSession(token);
      if (error && !(error.status >= 400 && error.status < 500 && error.status !== 429)) throw error; // نت: المفتاح بيفضل في اللينك، والتحديث بيكمّل
      token = null; entered = !error; clean();
    }).finally(() => { enter = null; }));
    return sb;
  }
  // entered: متصفح قافل التخزين، فالدخول عايش لحد ما الصفحة تتقفل
  const saved = () => { if (entered) return true; try { return Object.keys(localStorage).some((k) => /^sb-.+-auth-token$/.test(k) && localStorage.getItem(k)); } catch (e) { return false; } };

  // ---------- زرار جوجل ----------
  // الدوس المتكرر على نت ضعيف كان بيبدأ الفتح من الأول كل مرة
  function button(a, path, note, before) {
    const label = a.querySelector("span"), text = label.textContent; let busy = false, t;
    const reset = () => { busy = false; clearTimeout(t); label.textContent = text; a.removeAttribute("aria-busy"); };
    a.href = `${SB}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(location.origin + path)}`;
    a.onclick = (e) => {
      if (busy) return e.preventDefault();
      if (navigator.onLine === false) { e.preventDefault(); return note("مفيش نت دلوقتي. شغّل النت ودوس تاني."); }
      if (before) before();
      busy = true; note(""); label.textContent = "بنفتح جوجل…"; a.setAttribute("aria-busy", "true");
      t = setTimeout(() => { reset(); note("جوجل اتأخر في الفتح. دوس تاني، ولو فضل كده غيّر النت وجرّب."); }, 9000);
    };
    addEventListener("pageshow", (e) => { if (e.persisted) reset(); }); // رجع بزرار الرجوع
  }

  window.YJLogin = { inApp, back, failed, clean, saved, client, button, late, again };
})();
