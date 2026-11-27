import { requireAdmin, json, ADMINS } from "../../../_lib.js";

const MAX_IMAGES = 10;
const MAX_IMAGE_BYTES = 1_800_000; // D1 rows stay under 2 MB
const OK_TYPES = ["image/webp", "image/jpeg", "image/png", "image/gif"];
const nameOf = (email) => (email ? ADMINS[email] || email : null);

// Admin: all posts, including who posted and who last edited them.
export async function onRequestGet({ request, env }) {
  const { error } = await requireAdmin(request, env);
  if (error) return error;
  const { results: posts } = await env.DB.prepare(
    "SELECT id, title, description, created_at, author, edited_by FROM posts ORDER BY created_at DESC, id DESC"
  ).all();
  const { results: imgs } = await env.DB.prepare("SELECT id, post_id FROM images ORDER BY post_id, position").all();
  const byPost = {};
  for (const i of imgs) (byPost[i.post_id] ||= []).push(`/media/${i.id}`);
  return json({
    posts: posts.map((p) => ({
      ...p,
      author_name: nameOf(p.author),
      edited_by_name: nameOf(p.edited_by),
      images: byPost[p.id] || [],
    })),
  });
}

// Admin: create a post from multipart form data (title, description, images[]).
export async function onRequestPost({ request, env }) {
  const { admin, error } = await requireAdmin(request, env);
  if (error) return error;

  let form;
  try { form = await request.formData(); } catch { return json({ error: "The upload could not be read." }, 400); }
  const title = String(form.get("title") || "").trim().slice(0, 200);
  const description = String(form.get("description") || "").trim().slice(0, 5000);
  const files = form.getAll("images").filter((f) => f && typeof f === "object" && f.size > 0);

  if (!title) return json({ error: "Add a title." }, 400);
  if (files.length > MAX_IMAGES) return json({ error: `Add up to ${MAX_IMAGES} images.` }, 400);
  for (const f of files) {
    if (!OK_TYPES.includes(f.type)) return json({ error: `${f.name || "An image"} is not a supported image type.` }, 400);
    if (f.size > MAX_IMAGE_BYTES) return json({ error: `${f.name || "An image"} is too large.` }, 400);
  }

  const row = await env.DB.prepare(
    "INSERT INTO posts (title, description, created_at, author) VALUES (?, ?, ?, ?) RETURNING id"
  ).bind(title, description, new Date().toISOString(), admin.email).first();

  let pos = 0;
  for (const f of files) {
    await env.DB.prepare("INSERT INTO images (post_id, position, mime, data) VALUES (?, ?, ?, ?)")
      .bind(row.id, pos++, f.type, await f.arrayBuffer()).run();
  }
  return json({ id: row.id }, 201);
}
