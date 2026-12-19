import { json } from "../../_lib.js";
import { requireClub, clubsForEmail, teamClubs, FILE_KINDS } from "../../_portal.js";
import { STEPS } from "../../_email.js";

// Everything the club dashboard shows.
export async function onRequestGet({ request, env }) {
  const r = await requireClub(request, env);
  if (r.error) {
    if (r.error.status === 409) {
      const { session } = await requireClub(request, env, { needClub: false });
      return json({ pick: true, email: session.email, clubs: await clubsForEmail(env.DB, session.email) });
    }
    return r.error;
  }
  const { session, reg } = r;
  const db = env.DB;
  const team = reg.team_id ? await db.prepare("SELECT * FROM ac_teams WHERE id = ?").bind(reg.team_id).first() : null;
  const mates = team ? await teamClubs(db, team.id) : [];
  const { results: files } = await db.prepare("SELECT id, kind, name, mime, size, status, admin_note, uploaded_by, created_at, reviewed_at FROM ac_files WHERE reg_id = ? ORDER BY id DESC").bind(reg.id).all();
  const { results: events } = await db.prepare(
    `SELECT text, by, created_at FROM ac_events WHERE reg_id = ? ${team ? "OR team_id = ?" : ""} ORDER BY id DESC LIMIT 40`)
    .bind(...(team ? [reg.id, team.id] : [reg.id])).all();
  const others = await clubsForEmail(db, session.email);
  return json({
    email: session.email, canSwitch: others.length > 1, steps: STEPS, kinds: FILE_KINDS,
    club: { id: reg.id, club: reg.club, country: reg.country, district: reg.district, track: reg.track, focus: reg.focus, is_test: !!reg.is_test, created_at: reg.created_at },
    team: team && { id: team.id, name: team.name, step: team.step, note: team.note, next_due: team.next_due, next_date: team.next_date, updated_at: team.updated_at,
      clubs: mates.map((c) => ({ club: c.club, country: c.country, you: c.id === reg.id })) },
    step: team ? team.step : 1, files, events,
  });
}
