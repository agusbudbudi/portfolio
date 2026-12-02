// Best-effort Telegram ping to the admin. Never throws: a failed or
// unconfigured notification must not fail the user's request. Messages carry
// no names, emails or user content.
const TIMEOUT_MS = 3000;

export async function notifyAdmin(text: string): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_ADMIN_CHAT_ID;
  if (!token || !chatId) return;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) console.error(`Telegram notify failed: HTTP ${res.status}`);
  } catch (err) {
    // The error can embed the request URL (which holds the bot token), so log its name only.
    console.error(`Telegram notify failed: ${err instanceof Error ? err.name : 'unknown'}`);
  }
}
