import { json } from "../../_lib.js";
import { requireClub, clubsForEmail } from "../../_portal.js";

// For an email that is on more than one club's form: choose which club to open.
export async function onRequestPost({ request, env }) {
  const { session, error } = await requireClub(request, env, { needClub: false });
  if (error) return error;
  const { reg_id } = await request.json().catch(() => ({}));
  if (reg_id == null) { // "Switch club": forget the chosen club so the list shows again
    await env.DB.prepare("UPDATE ac_sessions SET reg_id = NULL WHERE token_hash = ?").bind(session.token_hash).run();
    return json({ ok: true });
  }
  const clubs = await clubsForEmail(env.DB, session.email);
  if (!clubs.some((c) => c.id === Number(reg_id))) return json({ error: "This email can't open that club." }, 403);
  await env.DB.prepare("UPDATE ac_sessions SET reg_id = ? WHERE token_hash = ?").bind(Number(reg_id), session.token_hash).run();
  return json({ ok: true });
}
