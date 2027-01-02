// إشعار تليجرام ليوسف — اختياري. لو المتغيرات مش موجودة بيرجع false والصفحة بتكمّل عادي.
//   TELEGRAM_BOT_TOKEN  و  TELEGRAM_CHAT_ID (أو CHAT_ID)
async function notify(text) {
  const token = String(process.env.TELEGRAM_BOT_TOKEN || "").trim();
  const chat = String(process.env.TELEGRAM_CHAT_ID || process.env.CHAT_ID || "").trim();
  if (!token || !chat) return false;
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 4000);
  try {
    const base = process.env.TELEGRAM_API_BASE || "https://api.telegram.org";
    const r = await fetch(`${base}/bot${token}/sendMessage`, {
      method: "POST", signal: ctrl.signal, headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chat, text: String(text).slice(0, 3500), disable_web_page_preview: true }),
    });
    if (!r.ok) console.warn("[telegram]", r.status, (await r.text()).slice(0, 200));
    return r.ok;
  } catch (e) { console.warn("[telegram]", e.message); return false; }
  finally { clearTimeout(t); }
}
module.exports = { notify };
