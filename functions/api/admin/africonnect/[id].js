import { requireAdmin, json } from "../../../_lib.js";
import { ensureRegSchema, sendToSheet } from "../../../_africonnect.js";

export async function onRequestDelete({ request, env, params, waitUntil }) {
  const { error } = await requireAdmin(request, env);
  if (error) return error;
  await ensureRegSchema(env.DB);
  await env.DB.prepare("DELETE FROM africonnect WHERE id = ?").bind(Number(params.id)).run();
  waitUntil(sendToSheet(env, { action: "delete", id: Number(params.id) }));
  return json({ ok: true });
}
