import { requireAdmin, json } from "../../../_lib.js";
import { ensurePortalSchema, contacts, validEmail, lc } from "../../../_portal.js";
import { portalOpenEmail, sendMany } from "../../../_email.js";

// One-time "Your club portal is open" email to every registered club (all its emails).
// { preview: "me@x.com" } sends one sample to that address only.
export async function onRequestPost({ request, env }) {
  const { admin, error } = await requireAdmin(request, env);
  if (error) return error;
  const db = env.DB;
  await ensurePortalSchema(db);
  const b = await request.json().catch(() => ({}));
  if (b.preview) {
    const to = lc(b.preview);
    if (!validEmail(to)) return json({ error: "Enter a valid email address." }, 400);
    const sample = await db.prepare("SELECT * FROM africonnect WHERE is_test = 1 ORDER BY id LIMIT 1").first() || { club: "Demo Club Cairo (test)", country: "Egypt" };
    const { html, text } = portalOpenEmail(sample, true);
    const r = await sendMany(env, [{ to, subject: "AfriConnect: your club portal is open (preview)", html, text }]);
    return r.ok ? json({ ok: true, sent: 1 }) : json({ error: r.error }, 502);
  }
  const prev = await db.prepare("SELECT value FROM ac_meta WHERE key = 'announce'").first();
  if (prev && !b.again) return json({ error: "The announcement was already sent.", announce: JSON.parse(prev.value) }, 409);
  const { results } = await db.prepare("SELECT * FROM africonnect WHERE is_test = 0 ORDER BY id").all();
  const seen = new Set(), messages = [];
  for (const reg of results) {
    const { html, text } = portalOpenEmail(reg, false);
    for (const to of contacts(reg)) {
      if (seen.has(to + "|" + reg.id)) continue;
      seen.add(to + "|" + reg.id);
      messages.push({ to, subject: "AfriConnect: your club portal is open", html, text });
    }
  }
  if (messages.length > 95) return json({ error: `That's ${messages.length} emails, more than the 100 a day Resend's free plan allows. Contact us to split it.` }, 400);
  const r = await sendMany(env, messages);
  const info = { at: new Date().toISOString(), by: admin.name, clubs: results.length, emails: r.sent, ok: r.ok };
  if (r.sent) await db.prepare("INSERT INTO ac_meta (key, value) VALUES ('announce', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").bind(JSON.stringify(info)).run();
  return r.ok ? json({ ok: true, announce: info }) : json({ error: r.error, announce: info }, 502);
}
