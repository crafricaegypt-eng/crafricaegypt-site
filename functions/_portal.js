// AfriConnect club portal: teams, status, files, club sign-in.
// Everything lives in the same D1 database (DB). Files are stored in 1 MB pieces
// because a D1 row can't hold more than 2 MB.
import { json } from "./_lib.js";
import { ensureRegSchema } from "./_africonnect.js";
import { STEPS, STEP_HEADLINES, statusEmail, sendEach } from "./_email.js";

export const FILE_KINDS = { baseline: "Baseline", progress: "Progress update", report: "Final report", proof: "Proof item", other: "Other" };
export const MAX_FILE = 10 * 1024 * 1024;
const CHUNK = 1000 * 1000;
const DAY = 24 * 3600 * 1000;

// Test clubs so the team can try the portal. Emails only go to the team's own addresses.
const TEST_CLUBS = [
  { club: "Demo Club Cairo (test)", country: "Egypt", district: "2451", rep_name: "Youssef Aziz", rep_email: "youssef.aziz@aol.com", pres_name: "Youssef Aziz", pres_email: "ya467899@gmail.com", track: "stronger", focus: "Member engagement" },
  { club: "Demo Club Nairobi (test)", country: "Kenya", district: "9212", rep_name: "Youssef Aziz", rep_email: "ya467899@gmail.com", pres_name: "Youssef Aziz", pres_email: "youssef.aziz@aol.com", track: "stronger", focus: "Member engagement" },
];

let schemaReady = false;
export async function ensurePortalSchema(db) {
  if (schemaReady) return;
  await ensureRegSchema(db);
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS ac_teams (
      id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL DEFAULT '', step INTEGER NOT NULL DEFAULT 2,
      note TEXT NOT NULL DEFAULT '', next_due TEXT NOT NULL DEFAULT '', next_date TEXT NOT NULL DEFAULT '',
      updated_at TEXT, updated_by TEXT, created_at TEXT NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS ac_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT, team_id INTEGER, reg_id INTEGER, text TEXT NOT NULL, by TEXT, created_at TEXT NOT NULL)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS ac_events_team ON ac_events(team_id)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS ac_events_reg ON ac_events(reg_id)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS ac_files (
      id INTEGER PRIMARY KEY AUTOINCREMENT, reg_id INTEGER NOT NULL, kind TEXT NOT NULL, name TEXT NOT NULL, mime TEXT NOT NULL,
      size INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'received', admin_note TEXT NOT NULL DEFAULT '',
      uploaded_by TEXT, created_at TEXT NOT NULL, reviewed_at TEXT, reviewed_by TEXT)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS ac_files_reg ON ac_files(reg_id)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS ac_file_chunks (file_id INTEGER NOT NULL, idx INTEGER NOT NULL, data BLOB NOT NULL, PRIMARY KEY (file_id, idx))`),
    db.prepare(`CREATE TABLE IF NOT EXISTS ac_codes (email TEXT PRIMARY KEY, code_hash TEXT NOT NULL, expires_at INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, sent_at INTEGER NOT NULL, sends_hour INTEGER NOT NULL DEFAULT 1, hour_start INTEGER NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS ac_sessions (token_hash TEXT PRIMARY KEY, email TEXT NOT NULL, reg_id INTEGER, expires_at INTEGER NOT NULL, created_at INTEGER NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS ac_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)`),
  ]);
  const seeded = await db.prepare("SELECT value FROM ac_meta WHERE key = 'test_clubs'").first();
  if (!seeded) {
    const now = new Date().toISOString();
    for (const c of TEST_CLUBS) {
      await db.prepare(`INSERT INTO africonnect (club, country, district, rep_name, rep_role, rep_email, pres_name, pres_email, track, focus, challenge, members, partner, is_test, created_at)
        VALUES (?, ?, ?, ?, 'Test', ?, ?, ?, ?, ?, 'Test club for trying the portal.', '10', 'need', 1, ?)`)
        .bind(c.club, c.country, c.district, c.rep_name, c.rep_email, c.pres_name, c.pres_email, c.track, c.focus, now).run();
    }
    await db.prepare("INSERT INTO ac_meta (key, value) VALUES ('test_clubs', ?)").bind(now).run();
  }
  // Third test club, added later for Mohamed.
  const seeded2 = await db.prepare("SELECT value FROM ac_meta WHERE key = 'test_clubs_2'").first();
  if (!seeded2) {
    const now = new Date().toISOString();
    await db.prepare(`INSERT INTO africonnect (club, country, district, rep_name, rep_role, rep_email, pres_name, pres_email, track, focus, challenge, members, partner, is_test, created_at)
      VALUES ('Demo Club Lagos (test)', 'Nigeria', '9110', 'Mohamed El-Etreby', 'Test', 'mohamedelatreby24@gmail.com', 'Mohamed El-Etreby', 'mohamedelatreby24@gmail.com', 'stronger', 'Member engagement', 'Test club for trying the portal.', '10', 'need', 1, ?)`).bind(now).run();
    await db.prepare("INSERT INTO ac_meta (key, value) VALUES ('test_clubs_2', ?)").bind(now).run();
  }
  schemaReady = true;
}

export const lc = (s) => String(s || "").trim().toLowerCase();
export const validEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s || "");
export async function sha(s) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
export function randomToken(bytes = 32) {
  const a = crypto.getRandomValues(new Uint8Array(bytes));
  return btoa(String.fromCharCode(...a)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// Every email a club gave on its form: representative, president, club email.
export function contacts(reg) {
  return [...new Set([reg.rep_email, reg.pres_email, reg.club_email].map(lc).filter(validEmail))];
}

// Clubs that can sign in with this email (representative or president).
export async function clubsForEmail(db, email) {
  const { results } = await db.prepare(
    "SELECT id, club, country FROM africonnect WHERE lower(trim(rep_email)) = ? OR lower(trim(pres_email)) = ? ORDER BY club").bind(email, email).all();
  return results;
}

/* ---------- sessions ---------- */
const COOKIE = "ac_session";
export function sessionCookie(token, maxAgeSec) {
  return `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAgeSec}`;
}
function readCookie(request) {
  const m = (request.headers.get("cookie") || "").match(new RegExp(`(?:^|; )${COOKIE}=([^;]+)`));
  return m ? m[1] : "";
}
// Returns { session, reg } for a signed-in club, or { error } response.
export async function requireClub(request, env, { needClub = true } = {}) {
  if (!env.DB) return { error: json({ error: "The database is not connected yet." }, 503) };
  await ensurePortalSchema(env.DB);
  const token = readCookie(request);
  if (!token) return { error: json({ error: "Please sign in.", signin: true }, 401) };
  const session = await env.DB.prepare("SELECT * FROM ac_sessions WHERE token_hash = ?").bind(await sha(token)).first();
  if (!session || session.expires_at < Date.now()) return { error: json({ error: "Your sign-in expired. Please sign in again.", signin: true }, 401) };
  if (!needClub) return { session };
  if (!session.reg_id) return { error: json({ error: "Pick your club first.", pick: true }, 409) };
  const reg = await env.DB.prepare("SELECT * FROM africonnect WHERE id = ?").bind(session.reg_id).first();
  // The email must still be on this club's form.
  if (!reg || ![lc(reg.rep_email), lc(reg.pres_email)].includes(session.email)) return { error: json({ error: "This email can't open that club anymore. Please sign in again.", signin: true }, 401) };
  return { session, reg, token };
}
export const SESSION_DAYS = 30;
export const sessionMs = () => SESSION_DAYS * DAY;

/* ---------- teams ---------- */
export async function teamClubs(db, teamId) {
  const { results } = await db.prepare("SELECT * FROM africonnect WHERE team_id = ? ORDER BY club").bind(teamId).all();
  return results;
}
export async function addEvent(db, { team_id = null, reg_id = null, text, by = "" }) {
  await db.prepare("INSERT INTO ac_events (team_id, reg_id, text, by, created_at) VALUES (?, ?, ?, ?, ?)")
    .bind(team_id, reg_id, text, by, new Date().toISOString()).run();
}
export function teamLabel(team) { return team.name ? `Team ${team.name.replace(/^team\s+/i, "")}` : "your team"; }

// Email every contact of every club in a team, one email each.
export async function notifyTeam(env, team, clubs, { note, signedBy, subjectExtra = "" }) {
  const emails = [...new Set(clubs.flatMap(contacts))];
  const [headline, em] = STEP_HEADLINES[team.step] || STEP_HEADLINES[2];
  const greet = team.name ? teamLabel(team) : clubs.map((c) => c.club).join(", ");
  const { html, text } = statusEmail({
    greet, step: team.step, headline, headlineEm: em,
    lead: team.step === 2 ? "your clubs are now one AfriConnect team." : "we've moved your team forward.",
    clubs: clubs.map((c) => [c.club, c.country]), note, signedBy,
    nextDue: team.next_due, nextDate: team.next_date, test: clubs.every((c) => c.is_test),
  });
  const subject = `AfriConnect: ${headline} ${em}${subjectExtra}`;
  const r = await sendEach(env, emails, { subject, html, text });
  return { ...r, total: emails.length };
}

/* ---------- files ---------- */
export function sniffType(bytes) {
  const b = bytes.subarray(0, 8);
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46) return "application/pdf";
  return "";
}
export async function saveFile(db, { reg_id, kind, name, bytes, mime, by }) {
  const now = new Date().toISOString();
  const r = await db.prepare("INSERT INTO ac_files (reg_id, kind, name, mime, size, uploaded_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .bind(reg_id, kind, name, mime, bytes.length, by, now).run();
  const id = r.meta.last_row_id;
  const stmts = [];
  for (let i = 0, n = 0; i < bytes.length; i += CHUNK, n++) {
    stmts.push(db.prepare("INSERT INTO ac_file_chunks (file_id, idx, data) VALUES (?, ?, ?)").bind(id, n, bytes.slice(i, i + CHUNK).buffer));
  }
  try { for (const s of stmts) await s.run(); }
  catch (e) { await deleteFile(db, id); throw e; }
  return id;
}
export async function deleteFile(db, id) {
  await db.batch([db.prepare("DELETE FROM ac_file_chunks WHERE file_id = ?").bind(id), db.prepare("DELETE FROM ac_files WHERE id = ?").bind(id)]);
}
export async function fileResponse(db, file, download) {
  const { results } = await db.prepare("SELECT data FROM ac_file_chunks WHERE file_id = ? ORDER BY idx").bind(file.id).all();
  const parts = results.map((r) => new Uint8Array(r.data));
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
  const safe = file.name.replace(/[^\w.\- ()]+/g, "_");
  return new Response(out, { headers: {
    "content-type": file.mime, "cache-control": "private, no-store", "x-content-type-options": "nosniff",
    "content-disposition": `${download ? "attachment" : "inline"}; filename="${safe}"`,
    "content-security-policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; plugin-types application/pdf",
  } });
}

// Remove a club and everything that belongs to it.
export async function deleteClub(db, id) {
  const { results } = await db.prepare("SELECT id FROM ac_files WHERE reg_id = ?").bind(id).all();
  for (const f of results) await deleteFile(db, f.id);
  await db.batch([
    db.prepare("DELETE FROM ac_sessions WHERE reg_id = ?").bind(id),
    db.prepare("DELETE FROM ac_events WHERE reg_id = ?").bind(id),
    db.prepare("DELETE FROM africonnect WHERE id = ?").bind(id),
  ]);
}

export const stepName = (n) => STEPS[(Number(n) || 1) - 1];
export function clubStep(reg, team) { return team ? team.step : 1; }
