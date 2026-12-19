import { json } from "../../../_lib.js";
import { requireClub, saveFile, sniffType, addEvent, FILE_KINDS, MAX_FILE } from "../../../_portal.js";

// Upload a PNG, JPG or PDF (up to 10 MB).
export async function onRequestPost({ request, env }) {
  const { session, reg, error } = await requireClub(request, env);
  if (error) return error;
  let form;
  try { form = await request.formData(); } catch { return json({ error: "Choose a file to upload." }, 400); }
  const file = form.get("file"), kind = String(form.get("kind") || "");
  if (!FILE_KINDS[kind]) return json({ error: "Choose what this file is." }, 400);
  if (!file || typeof file === "string" || !file.size) return json({ error: "Choose a file to upload." }, 400);
  if (file.size > MAX_FILE) return json({ error: "That file is over 10 MB. Please make it smaller." }, 413);
  const { count } = await env.DB.prepare("SELECT COUNT(*) AS count FROM ac_files WHERE reg_id = ?").bind(reg.id).first();
  if (count >= 60) return json({ error: "Your club has reached 60 files. Remove old ones or contact us." }, 400);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const mime = sniffType(bytes);
  if (!mime) return json({ error: "Only PNG, JPG and PDF files can be uploaded." }, 415);
  const name = String(file.name || "file").slice(0, 120);
  const id = await saveFile(env.DB, { reg_id: reg.id, kind, name, bytes, mime, by: session.email });
  await addEvent(env.DB, { reg_id: reg.id, text: `${reg.club} uploaded ${FILE_KINDS[kind].toLowerCase()}: ${name}`, by: session.email });
  return json({ ok: true, id });
}
