import { json } from "../../_lib.js";
import { requireClub, addEvent } from "../../_portal.js";

// Any club in a team can pick (or change) the team's name.
export async function onRequestPost({ request, env }) {
  const { session, reg, error } = await requireClub(request, env);
  if (error) return error;
  if (!reg.team_id) return json({ error: "Your club isn't in a team yet." }, 400);
  const { name: raw } = await request.json().catch(() => ({}));
  const name = String(raw || "").replace(/\s+/g, " ").trim().replace(/^team\s+/i, "");
  if (name.length < 2 || name.length > 40) return json({ error: "Use 2 to 40 characters." }, 400);
  await env.DB.prepare("UPDATE ac_teams SET name = ? WHERE id = ?").bind(name, reg.team_id).run();
  await addEvent(env.DB, { team_id: reg.team_id, text: `${reg.club} named the team “Team ${name}”.`, by: session.email });
  return json({ ok: true, name });
}
