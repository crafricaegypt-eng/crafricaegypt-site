// Registration closes 18 Dec 2026, 1:00 am Cairo time (UTC+2).
export const CLOSES_AT = Date.parse("2026-12-17T23:00:00Z");

// AfriConnect registrations: fields and table.
// [name, max length, required]
export const FIELDS = [
  ["club", 120, true], ["country", 60, true], ["district", 10, true], ["city", 60, false],
  ["members", 4, true], ["instagram", 60, false],
  ["rep_name", 80, true], ["rep_role", 80, true], ["rep_email", 120, true], ["rep_phone", 40, true],
  ["pres_name", 80, true], ["pres_email", 120, true],
  ["track", 10, true], ["focus", 60, true],
  ["challenge", 500, true], ["baseline", 300, false],
  ["partner", 10, false], ["partner_club", 120, false], ["partner_country", 60, false],
  ["club_email", 120, false], // added later: kept last so the sheet's columns stay in place
];

export const LABELS = {
  club: "Club", country: "Country", district: "District", city: "City", members: "Active members", instagram: "Instagram", club_email: "Club email",
  rep_name: "Representative", rep_role: "Role", rep_email: "Rep email", rep_phone: "WhatsApp",
  pres_name: "President", pres_email: "President email", track: "Track", focus: "Focus area",
  challenge: "Challenge", baseline: "Baseline", partner: "Partner", partner_club: "Partner club", partner_country: "Partner country",
  created_at: "Registered",
};

export async function ensureRegSchema(db) {
  await db.prepare(`CREATE TABLE IF NOT EXISTS africonnect (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ${FIELDS.map(([k]) => `${k} TEXT NOT NULL DEFAULT ''`).join(",\n    ")},
    created_at TEXT NOT NULL
  )`).run();
  // Columns added after the table was first made.
  const { results } = await db.prepare("PRAGMA table_info(africonnect)").all();
  const have = new Set(results.map((c) => c.name));
  for (const [k] of FIELDS) if (!have.has(k)) await db.prepare(`ALTER TABLE africonnect ADD COLUMN ${k} TEXT NOT NULL DEFAULT ''`).run();
  // Club portal: which team the club is in, and test clubs (kept out of the sheet, CSV and announcements).
  if (!have.has("team_id")) await db.prepare("ALTER TABLE africonnect ADD COLUMN team_id INTEGER").run();
  if (!have.has("is_test")) await db.prepare("ALTER TABLE africonnect ADD COLUMN is_test INTEGER NOT NULL DEFAULT 0").run();
}

// Google Sheet sync. The sheet's Apps Script web app receives rows and adds or updates them by ID.
// Set SHEET_WEBHOOK_URL and SHEET_TOKEN in Cloudflare Pages > Settings > Variables and secrets.
export const SHEET_COLS = ["id", "created_at", ...FIELDS.map((f) => f[0])];
const TRACK = { stronger: "Stronger Clubs", smarter: "Smarter Clubs" };
export function sheetRow(r) {
  return SHEET_COLS.map((k) => {
    const v = r[k] ?? "";
    if (k === "track") return TRACK[v] || v;
    if (k === "partner") return v === "have" ? "Has a partner" : "Needs pairing";
    if (k === "created_at") return new Date(v).toLocaleString("en-GB", { timeZone: "Africa/Cairo" });
    if (k === "instagram" && v) return "@" + v;
    return String(v);
  });
}
export async function sendToSheet(env, body) {
  if (!env.SHEET_WEBHOOK_URL || !env.SHEET_TOKEN) return { ok: false, error: "Google Sheet sync isn't set up yet." };
  try {
    const res = await fetch(env.SHEET_WEBHOOK_URL, {
      method: "POST", headers: { "content-type": "application/json" }, redirect: "follow",
      body: JSON.stringify({ token: env.SHEET_TOKEN, ...body }),
    });
    const d = await res.json().catch(() => ({}));
    return d.ok ? { ok: true, ...d } : { ok: false, error: d.error || `Google Sheet answered ${res.status}.` };
  } catch (e) { return { ok: false, error: "Couldn't reach the Google Sheet." }; }
}
