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
];

export const LABELS = {
  club: "Club", country: "Country", district: "District", city: "City", members: "Active members", instagram: "Instagram",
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
}
