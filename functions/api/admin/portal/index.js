import { requireAdmin, json } from "../../../_lib.js";
import { ensurePortalSchema, contacts, FILE_KINDS } from "../../../_portal.js";
import { STEPS, STEP_HEADLINES } from "../../../_email.js";

// Everything the admin portal tools show: clubs, teams, files, announcement.
export async function onRequestGet({ request, env }) {
  const { error } = await requireAdmin(request, env);
  if (error) return error;
  const db = env.DB;
  await ensurePortalSchema(db);
  const { results: regs } = await db.prepare("SELECT * FROM africonnect ORDER BY club").all();
  const { results: teams } = await db.prepare("SELECT * FROM ac_teams ORDER BY id DESC").all();
  const { results: files } = await db.prepare("SELECT id, reg_id, kind, name, mime, size, status, admin_note, uploaded_by, created_at, reviewed_at, reviewed_by FROM ac_files ORDER BY id DESC").all();
  const ann = await db.prepare("SELECT value FROM ac_meta WHERE key = 'announce'").first();
  const clubs = regs.map((r) => ({
    id: r.id, club: r.club, country: r.country, district: r.district, track: r.track, focus: r.focus, members: r.members,
    partner: r.partner, partner_club: r.partner_club, team_id: r.team_id, is_test: !!r.is_test, contacts: contacts(r),
  }));
  return json({
    steps: STEPS, headlines: STEP_HEADLINES, kinds: FILE_KINDS, clubs,
    teams: teams.map((t) => ({ ...t, clubs: clubs.filter((c) => c.team_id === t.id).map((c) => c.id) })),
    files, announce: ann ? JSON.parse(ann.value) : null,
  });
}
