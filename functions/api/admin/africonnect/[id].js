import { requireAdmin, json } from "../../../_lib.js";
import { ensureRegSchema } from "../../../_africonnect.js";

export async function onRequestDelete({ request, env, params }) {
  const { error } = await requireAdmin(request, env);
  if (error) return error;
  await ensureRegSchema(env.DB);
  await env.DB.prepare("DELETE FROM africonnect WHERE id = ?").bind(Number(params.id)).run();
  return json({ ok: true });
}
