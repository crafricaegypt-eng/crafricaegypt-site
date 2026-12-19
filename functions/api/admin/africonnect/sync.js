import { requireAdmin, json } from "../../../_lib.js";
import { ensureRegSchema, sheetRow, sendToSheet } from "../../../_africonnect.js";

// Send every registration to the Google Sheet (adds missing rows, refreshes existing ones).
export async function onRequestPost({ request, env }) {
  const { error } = await requireAdmin(request, env);
  if (error) return error;
  await ensureRegSchema(env.DB);
  const { results } = await env.DB.prepare("SELECT * FROM africonnect WHERE is_test = 0 ORDER BY id").all();
  const r = await sendToSheet(env, { action: "replace", rows: results.map(sheetRow) });
  return r.ok ? json({ ok: true, count: results.length }) : json({ error: r.error }, 502);
}
