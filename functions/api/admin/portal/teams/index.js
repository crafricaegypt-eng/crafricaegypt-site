import { requireAdmin, json } from "../../../../_lib.js";
import { ensurePortalSchema, teamClubs, addEvent, notifyTeam } from "../../../../_portal.js";

// Put clubs together into a new team (status: Teamed up).
export async function onRequestPost({ request, env }) {
  const { admin, error } = await requireAdmin(request, env);
  if (error) return error;
  const db = env.DB;
  await ensurePortalSchema(db);
  const { reg_ids, notify, note, next_due, next_date } = await request.json().catch(() => ({}));
  const ids = [...new Set((reg_ids || []).map(Number).filter(Boolean))];
  if (ids.length < 2) return json({ error: "Pick at least two clubs." }, 400);
  const { results } = await db.prepare(`SELECT id, club, team_id, is_test FROM africonnect WHERE id IN (${ids.map(() => "?").join(",")})`).bind(...ids).all();
  if (results.length !== ids.length) return json({ error: "One of these clubs no longer exists. Reload the page." }, 400);
  const taken = results.filter((r) => r.team_id);
  if (taken.length) return json({ error: `${taken.map((r) => r.club).join(", ")} ${taken.length > 1 ? "are" : "is"} already in a team.` }, 400);
  if (new Set(results.map((r) => !!r.is_test)).size > 1) return json({ error: "Don't mix test clubs with real clubs." }, 400);
  const now = new Date().toISOString();
  const t = await db.prepare("INSERT INTO ac_teams (step, note, next_due, next_date, updated_at, updated_by, created_at) VALUES (2, ?, ?, ?, ?, ?, ?)")
    .bind(String(note || "").slice(0, 1500), String(next_due || "").slice(0, 60), String(next_date || "").slice(0, 30), now, admin.name, now).run();
  const teamId = t.meta.last_row_id;
  await db.prepare(`UPDATE africonnect SET team_id = ? WHERE id IN (${ids.map(() => "?").join(",")})`).bind(teamId, ...ids).run();
  const team = await db.prepare("SELECT * FROM ac_teams WHERE id = ?").bind(teamId).first();
  const clubs = await teamClubs(db, teamId);
  await addEvent(db, { team_id: teamId, text: `Teamed up: ${clubs.map((c) => c.club).join(", ")}. Pick your team name on your dashboard.`, by: admin.name });
  let mail = null;
  if (notify) mail = await notifyTeam(env, team, clubs, { note: team.note || "Your clubs are now one AfriConnect team. Say hello to each other, then pick your team name together on your dashboard.", signedBy: admin.name });
  return json({ ok: true, id: teamId, mail });
}
