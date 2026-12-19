import { requireAdmin, json } from "../../../../_lib.js";
import { ensurePortalSchema, fileResponse, deleteFile, addEvent, contacts, FILE_KINDS } from "../../../../_portal.js";
import { statusEmail, sendEach } from "../../../../_email.js";

async function load(request, env, params) {
  const r = await requireAdmin(request, env);
  if (r.error) return r;
  await ensurePortalSchema(env.DB);
  const file = await env.DB.prepare("SELECT * FROM ac_files WHERE id = ?").bind(Number(params.id)).first();
  return file ? { ...r, file } : { error: json({ error: "File not found." }, 404) };
}
export async function onRequestGet({ request, env, params }) {
  const { file, error } = await load(request, env, params);
  if (error) return error;
  return fileResponse(env.DB, file, new URL(request.url).searchParams.has("download"));
}
// Approve a file, or ask the club for changes (optionally emailing the club).
export async function onRequestPatch({ request, env, params }) {
  const { admin, file, error } = await load(request, env, params);
  if (error) return error;
  const b = await request.json().catch(() => ({}));
  if (!["approved", "changes", "received"].includes(b.status)) return json({ error: "Unknown status." }, 400);
  const note = String(b.note || "").slice(0, 1000);
  const db = env.DB;
  await db.prepare("UPDATE ac_files SET status = ?, admin_note = ?, reviewed_at = ?, reviewed_by = ? WHERE id = ?")
    .bind(b.status, note, new Date().toISOString(), admin.name, file.id).run();
  const reg = await db.prepare("SELECT * FROM africonnect WHERE id = ?").bind(file.reg_id).first();
  const what = `${FILE_KINDS[file.kind] || "File"} “${file.name}”`;
  const text = b.status === "approved" ? `${what} was approved.` : b.status === "changes" ? `${what} needs changes.${note ? "\n" + note : ""}` : `${what} is back to “received”.`;
  await addEvent(db, { reg_id: file.reg_id, text, by: admin.name });
  let mail = null;
  if (b.notify && reg && b.status !== "received") {
    const team = reg.team_id ? await db.prepare("SELECT * FROM ac_teams WHERE id = ?").bind(reg.team_id).first() : null;
    const [h, em] = b.status === "approved" ? ["Your file was", "approved"] : ["Your file needs", "a few changes"];
    const { html, text: t } = statusEmail({
      greet: reg.club, step: team ? team.step : 1, headline: h, headlineEm: em, eyebrow: "AFRICONNECT · YOUR FILES",
      lead: b.status === "approved" ? `we've approved ${what}.` : `please take another look at ${what}.`,
      note: note || (b.status === "approved" ? "Thank you, nothing else is needed for this file." : "Please upload a new version on your dashboard."),
      signedBy: admin.name, clubs: [[reg.club, reg.country]], clubsTitle: "YOUR CLUB", test: !!reg.is_test,
    });
    mail = await sendEach(env, contacts(reg), { subject: `AfriConnect: ${h} ${em}`, html, text: t });
  }
  return json({ ok: true, mail });
}
export async function onRequestDelete({ request, env, params }) {
  const { file, error } = await load(request, env, params);
  if (error) return error;
  await deleteFile(env.DB, file.id);
  return json({ ok: true });
}
