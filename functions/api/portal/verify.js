import { json } from "../../_lib.js";
import { ensurePortalSchema, lc, sha, randomToken, clubsForEmail, sessionCookie, sessionMs, SESSION_DAYS } from "../../_portal.js";

// Step 2 of sign-in: check the code and open a session.
export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: "The database is not connected yet." }, 503);
  await ensurePortalSchema(env.DB);
  const { email: raw, code: rawCode } = await request.json().catch(() => ({}));
  const email = lc(raw), code = String(rawCode || "").replace(/\D/g, "");
  const row = await env.DB.prepare("SELECT * FROM ac_codes WHERE email = ?").bind(email).first();
  if (!row || row.expires_at < Date.now()) return json({ error: "This code has expired. Ask for a new one." }, 400);
  if (row.attempts >= 5) return json({ error: "Too many wrong tries. Ask for a new code." }, 429);
  if (code.length !== 6 || (await sha(email + ":" + code)) !== row.code_hash) {
    await env.DB.prepare("UPDATE ac_codes SET attempts = attempts + 1 WHERE email = ?").bind(email).run();
    return json({ error: "That code isn't right. Check the email and try again." }, 400);
  }
  await env.DB.prepare("DELETE FROM ac_codes WHERE email = ?").bind(email).run();
  const clubs = await clubsForEmail(env.DB, email);
  if (!clubs.length) return json({ error: "This email isn't on any registration anymore." }, 404);
  const token = randomToken(), now = Date.now();
  await env.DB.prepare("DELETE FROM ac_sessions WHERE expires_at < ?").bind(now).run();
  await env.DB.prepare("INSERT INTO ac_sessions (token_hash, email, reg_id, expires_at, created_at) VALUES (?, ?, ?, ?, ?)")
    .bind(await sha(token), email, clubs.length === 1 ? clubs[0].id : null, now + sessionMs(), now).run();
  return json({ ok: true, pick: clubs.length > 1 }, 200, { "set-cookie": sessionCookie(token, SESSION_DAYS * 86400) });
}
