import { json } from "../../../_lib.js";
import { requireClub, fileResponse, deleteFile } from "../../../_portal.js";

async function own(request, env, params) {
  const r = await requireClub(request, env);
  if (r.error) return r;
  const file = await env.DB.prepare("SELECT * FROM ac_files WHERE id = ? AND reg_id = ?").bind(Number(params.id), r.reg.id).first();
  return file ? { ...r, file } : { error: json({ error: "File not found." }, 404) };
}
export async function onRequestGet({ request, env, params }) {
  const { file, error } = await own(request, env, params);
  if (error) return error;
  return fileResponse(env.DB, file, new URL(request.url).searchParams.has("download"));
}
// A club can remove its own file only until we've reviewed it.
export async function onRequestDelete({ request, env, params }) {
  const { file, error } = await own(request, env, params);
  if (error) return error;
  if (file.status !== "received") return json({ error: "Files we've already reviewed can't be removed. Upload a new version instead." }, 400);
  await deleteFile(env.DB, file.id);
  return json({ ok: true });
}
