// Public: serve an uploaded image from D1. Images never change once uploaded,
// so they can be cached for a long time.
export async function onRequestGet({ env, params }) {
  const id = Number(params.id);
  if (!env.DB || !Number.isInteger(id)) return new Response("Not found", { status: 404 });
  let row;
  try {
    row = await env.DB.prepare("SELECT mime, data FROM images WHERE id = ?").bind(id).first();
  } catch {
    return new Response("Not found", { status: 404 });
  }
  if (!row) return new Response("Not found", { status: 404 });
  const bytes = row.data instanceof ArrayBuffer ? row.data : new Uint8Array(row.data).buffer;
  return new Response(bytes, {
    headers: { "content-type": row.mime, "cache-control": "public, max-age=31536000, immutable" },
  });
}
