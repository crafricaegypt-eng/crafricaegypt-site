import { json } from "../../_lib.js";
import { requireClub, sessionCookie } from "../../_portal.js";

export async function onRequestPost({ request, env }) {
  const { session } = await requireClub(request, env, { needClub: false });
  if (session) await env.DB.prepare("DELETE FROM ac_sessions WHERE token_hash = ?").bind(session.token_hash).run();
  return json({ ok: true }, 200, { "set-cookie": sessionCookie("", 0) });
}
