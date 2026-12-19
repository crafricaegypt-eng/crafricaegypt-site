import { requireAdmin, json } from "../../../_lib.js";
import { ensureRegSchema, sendToSheet } from "../../../_africonnect.js";
import { ensurePortalSchema, deleteClub } from "../../../_portal.js";

export async function onRequestDelete({ request, env, params, waitUntil }) {
  const { error } = await requireAdmin(request, env);
  if (error) return error;
  await ensurePortalSchema(env.DB);
  const reg = await env.DB.prepare("SELECT is_test FROM africonnect WHERE id = ?").bind(Number(params.id)).first();
  await deleteClub(env.DB, Number(params.id));
  if (reg && !reg.is_test) waitUntil(sendToSheet(env, { action: "delete", id: Number(params.id) }));
  return json({ ok: true });
}
