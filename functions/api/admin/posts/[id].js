import { requireAdmin, json } from "../../../_lib.js";

// Admin: delete a post and its images.
export async function onRequestDelete({ request, env, params }) {
  const { error } = await requireAdmin(request, env);
  if (error) return error;
  const id = Number(params.id);
  if (!Number.isInteger(id)) return json({ error: "Unknown post." }, 404);
  await env.DB.batch([
    env.DB.prepare("DELETE FROM images WHERE post_id = ?").bind(id),
    env.DB.prepare("DELETE FROM posts WHERE id = ?").bind(id),
  ]);
  return json({ deleted: id });
}

// Admin: edit title and description.
export async function onRequestPut({ request, env, params }) {
  const { admin, error } = await requireAdmin(request, env);
  if (error) return error;
  const id = Number(params.id);
  let body = {};
  try { body = await request.json(); } catch {}
  const title = String(body.title || "").trim().slice(0, 200);
  const description = String(body.description || "").trim().slice(0, 5000);
  if (!title) return json({ error: "Add a title." }, 400);
  const res = await env.DB.prepare("UPDATE posts SET title = ?, description = ?, edited_by = ? WHERE id = ?")
    .bind(title, description, admin.email, id).run();
  if (!res.meta.changes) return json({ error: "Unknown post." }, 404);
  return json({ updated: id });
}
