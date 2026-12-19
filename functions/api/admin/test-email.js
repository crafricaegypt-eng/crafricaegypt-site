import { requireAdmin, json } from "../../_lib.js";
import { statusEmail, sendEmail, SAMPLE } from "../../_email.js";

// Sends the AfriConnect status email, filled with sample data, to one address.
export async function onRequestPost({ request, env }) {
  const { error, admin } = await requireAdmin(request, env);
  if (error) return error;
  const { to } = await request.json().catch(() => ({}));
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to || "")) return json({ error: "Enter a valid email address." }, 400);
  const { html, text } = statusEmail(SAMPLE);
  const r = await sendEmail(env, { to: [to], subject: 'AfriConnect: your team is now in "Challenge in progress" (test)', html, text });
  return r.ok ? json({ ok: true }) : json({ error: r.error }, 502);
}
