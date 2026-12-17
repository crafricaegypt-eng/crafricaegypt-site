import { json } from "../_lib.js";
import { ensureRegSchema, FIELDS, sheetRow, sendToSheet, CLOSES_AT } from "../_africonnect.js";

// Public AfriConnect registration.
// On *.pages.dev preview links nothing is saved, so test submissions never reach the real list.
export async function onRequestPost({ request, env, waitUntil }) {
  if (Date.now() >= CLOSES_AT) return json({ error: "AfriConnect registration closed on 18 December at 1:00 am (Cairo time)." }, 403);
  let d;
  try { d = await request.json(); } catch { return json({ error: "Invalid request." }, 400); }
  if (d.website) return json({ ok: true }); // honeypot: bots fill the hidden field

  const v = {};
  for (const [k, max, req] of FIELDS) {
    const s = String(d[k] ?? "").trim().slice(0, max);
    if (req && !s) return json({ error: "Please fill in all required fields." }, 400);
    v[k] = s;
  }
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email.test(v.rep_email) || !email.test(v.pres_email) || (v.club_email && !email.test(v.club_email))) return json({ error: "Please check the email addresses." }, 400);
  if (!["stronger", "smarter"].includes(v.track)) return json({ error: "Choose a track." }, 400);
  if (!(+v.members >= 1)) return json({ error: "Enter your number of active members." }, 400);
  if (d.ok_president !== "on" || d.ok_privacy !== "on") return json({ error: "Please tick both confirmations." }, 400);
  v.instagram = v.instagram.replace(/^@+/, "");
  if (v.partner !== "have") { v.partner = "pair"; v.partner_club = ""; v.partner_country = ""; }

  const host = new URL(request.url).hostname;
  if (host.endsWith(".pages.dev") || !env.DB) return json({ ok: true, preview: true });

  await ensureRegSchema(env.DB);
  const dup = await env.DB.prepare("SELECT id FROM africonnect WHERE lower(club)=lower(?) AND lower(country)=lower(?)").bind(v.club, v.country).first();
  if (dup) return json({ error: "This club is already registered. Contact @cregypt_africamdio to change your details." }, 409);
  const keys = FIELDS.map((f) => f[0]);
  const created_at = new Date().toISOString();
  const res = await env.DB.prepare(`INSERT INTO africonnect (${keys.join(",")},created_at) VALUES (${keys.map(() => "?").join(",")},?)`)
    .bind(...keys.map((k) => v[k]), created_at).run();
  const id = res.meta?.last_row_id;
  // Copy to the Google Sheet straight away, without making the club wait for it.
  waitUntil(sendToSheet(env, { action: "upsert", rows: [sheetRow({ ...v, id, created_at })] }));
  return json({ ok: true });
}
