import { ensureSchema, json } from "../../_lib.js";

// Public: list posts, newest first, with their image URLs. Authors are not shown publicly.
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
