import { requireAdmin, json } from "../../../../_lib.js";
import { ensurePortalSchema, teamClubs, addEvent, notifyTeam, stepName } from "../../../../_portal.js";

// Change a team's status / note / due date, add or remove clubs, and optionally email everyone in it.
export async function onRequestPatch({ request, env, params }) {
  const { admin, error } = await requireAdmin(request, env);
  if (error) return error;
  const db = env.DB;
  await ensurePortalSchema(db);
  const id = Number(params.id);
  const team = await db.prepare("SELECT * FROM ac_teams WHERE id = ?").bind(id).first();
  if (!team) return json({ error: "This team no longer exists. Reload the page." }, 404);
  const b = await request.json().catch(() => ({}));
  const step = b.step == null ? team.step : Math.min(6, Math.max(2, Number(b.step) || team.step));
  const note = b.note == null ? team.note : String(b.note).slice(0, 1500);
  const next_due = b.next_due == null ? team.next_due : String(b.next_due).slice(0, 60);
  const next_date = b.next_date == null ? team.next_date : String(b.next_date).slice(0, 30);
  const name = b.name == null ? team.name : String(b.name).replace(/\s+/g, " ").trim().replace(/^team\s+/i, "").slice(0, 40);
  const now = new Date().toISOString();
  for (const rid of (b.add || []).map(Number)) {
    const r = await db.prepare("SELECT club, team_id FROM africonnect WHERE id = ?").bind(rid).first();
    if (r && !r.team_id) { await db.prepare("UPDATE africonnect SET team_id = ? WHERE id = ?").bind(id, rid).run(); await addEvent(db, { team_id: id, text: `${r.club} joined the team.`, by: admin.name }); }
  }
  for (const rid of (b.remove || []).map(Number)) {
    const r = await db.prepare("SELECT club FROM africonnect WHERE id = ? AND team_id = ?").bind(rid, id).first();
    if (r) { await db.prepare("UPDATE africonnect SET team_id = NULL WHERE id = ?").bind(rid).run(); await addEvent(db, { team_id: id, text: `${r.club} left the team.`, by: admin.name }); }
  }
  await db.prepare("UPDATE ac_teams SET step = ?, note = ?, next_due = ?, next_date = ?, name = ?, updated_at = ?, updated_by = ? WHERE id = ?")
    .bind(step, note, next_due, next_date, name, now, admin.name, id).run();
  const changes = [];
  if (step !== team.step) changes.push(`Status: ${stepName(step)}`);
  if (note !== team.note && note) changes.push(`Note: ${note}`);
  if ((next_due !== team.next_due || next_date !== team.next_date) && next_due) changes.push(`Next due: ${next_due}${next_date ? ", " + next_date : ""}`);
  if (name !== team.name) changes.push(`Team name: ${name ? "Team " + name : "removed"}`);
  if (changes.length) await addEvent(db, { team_id: id, text: changes.join("\n"), by: admin.name });
  const updated = await db.prepare("SELECT * FROM ac_teams WHERE id = ?").bind(id).first();
  const clubs = await teamClubs(db, id);
  let mail = null;
  if (b.notify && clubs.length) mail = await notifyTeam(env, updated, clubs, { note: updated.note, signedBy: admin.name });
  return json({ ok: true, mail });
}

// Break up a team: its clubs go back to "no team yet".
export async function onRequestDelete({ request, env, params }) {
  const { error } = await requireAdmin(request, env);
  if (error) return error;
  const db = env.DB;
  await ensurePortalSchema(db);
  const id = Number(params.id);
  await db.batch([
    db.prepare("UPDATE africonnect SET team_id = NULL WHERE team_id = ?").bind(id),
    db.prepare("DELETE FROM ac_events WHERE team_id = ?").bind(id),
    db.prepare("DELETE FROM ac_teams WHERE id = ?").bind(id),
  ]);
  return json({ ok: true });
}
