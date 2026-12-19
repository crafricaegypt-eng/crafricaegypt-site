import { json } from "../../_lib.js";
import { ensurePortalSchema, lc, validEmail, sha, clubsForEmail } from "../../_portal.js";
import { codeEmail, sendEmail } from "../../_email.js";

// Step 1 of sign-in: email a 6-digit code to a representative's or president's email.
export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: "The database is not connected yet." }, 503);
  await ensurePortalSchema(env.DB);
  const { email: raw } = await request.json().catch(() => ({}));
  const email = lc(raw);
  if (!validEmail(email)) return json({ error: "Enter a valid email address." }, 400);
  const clubs = await clubsForEmail(env.DB, email);
  if (!clubs.length) return json({ error: "We couldn't find this email on any AfriConnect registration. Use the representative's or the president's email from your club's form." }, 404);

  const now = Date.now();
  const prev = await env.DB.prepare("SELECT * FROM ac_codes WHERE email = ?").bind(email).first();
  if (prev && now - prev.sent_at < 45 * 1000) return json({ error: "We just sent a code. Please wait a minute before asking for a new one." }, 429);
  const inHour = prev && now - prev.hour_start < 3600 * 1000;
  if (inHour && prev.sends_hour >= 5) return json({ error: "Too many codes asked for this email. Please try again in an hour." }, 429);

  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, "0");
  const { html, text } = codeEmail(code, clubs.length === 1 ? clubs[0].club : "");
  const r = await sendEmail(env, { to: [email], subject: `${code} is your AfriConnect sign-in code`, html, text });
  if (!r.ok) return json({ error: "We couldn't send the code just now. Please try again in a few minutes." }, 502);
  await env.DB.prepare(`INSERT INTO ac_codes (email, code_hash, expires_at, attempts, sent_at, sends_hour, hour_start) VALUES (?, ?, ?, 0, ?, 1, ?)
    ON CONFLICT(email) DO UPDATE SET code_hash = excluded.code_hash, expires_at = excluded.expires_at, attempts = 0, sent_at = excluded.sent_at,
      sends_hour = ?, hour_start = ?`)
    .bind(email, await sha(email + ":" + code), now + 10 * 60 * 1000, now, now, inHour ? prev.sends_hour + 1 : 1, inHour ? prev.hour_start : now).run();
  return json({ ok: true });
}
