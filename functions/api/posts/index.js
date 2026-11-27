import { ensureSchema, isAdmin, json, notConfigured } from "../../_lib.js";

const MAX_IMAGES = 10;
const MAX_IMAGE_BYTES = 1_800_000; // D1 rows stay under 2 MB
const OK_TYPES = ["image/webp", "image/jpeg", "image/png", "image/gif"];

// Public: list posts, newest first, with their image URLs.
export async function onRequestGet({ env }) {
  if (!env.DB) return json({ posts: [] });
  await ensureSchema(env.DB);
  const { results: posts } = await env.DB.prepare(
    "SELECT id, title, description, created_at FROM posts ORDER BY created_at DESC, id DESC LIMIT 50"
  ).all();
  if (!posts.length) return json({ posts: [] }, 200, { "cache-control": "public, max-age=30" });
  const ids = posts.map((p) => p.id);
  const { results: imgs } = await env.DB.prepare(
    `SELECT id, post_id FROM images WHERE post_id IN (${ids.map(() => "?").join(",")}) ORDER BY post_id, position`
  ).bind(...ids).all();
  const byPost = {};
  for (const i of imgs) (byPost[i.post_id] ||= []).push(`/media/${i.id}`);
  return json(
    { posts: posts.map((p) => ({ ...p, images: byPost[p.id] || [] })) },
    200,
    { "cache-control": "public, max-age=30" }
  );
}

// Admin: create a post from multipart form data (title, description, images[]).
export async function onRequestPost({ request, env }) {
  const missing = notConfigured(env);
  if (missing) return missing;
  if (!(await isAdmin(request, env))) return json({ error: "Please sign in again." }, 401);
  await ensureSchema(env.DB);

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

  const created = new Date().toISOString();
  const row = await env.DB.prepare(
    "INSERT INTO posts (title, description, created_at) VALUES (?, ?, ?) RETURNING id"
  ).bind(title, description, created).first();
  const postId = row.id;

  let pos = 0;
  for (const f of files) {
    const buf = await f.arrayBuffer();
    await env.DB.prepare("INSERT INTO images (post_id, position, mime, data) VALUES (?, ?, ?, ?)")
      .bind(postId, pos++, f.type, buf).run();
  }
  return json({ id: postId }, 201);
}
