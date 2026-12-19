import { requireAdmin, json } from "../../../_lib.js";
import { ensureRegSchema, FIELDS, LABELS } from "../../../_africonnect.js";

// List AfriConnect registrations (JSON), or ?format=csv for a spreadsheet download.
export async function onRequestGet({ request, env }) {
  const { error } = await requireAdmin(request, env);
  if (error) return error;
  await ensureRegSchema(env.DB);
  let { results } = await env.DB.prepare("SELECT * FROM africonnect ORDER BY id DESC").all();
  if (new URL(request.url).searchParams.get("format") !== "csv") return json({ registrations: results });
  results = results.filter((r) => !r.is_test);
  const cols = [...FIELDS.map((f) => f[0]), "created_at"];
  const cell = (v) => {
    let s = String(v ?? "");
    if (/^[=+\-@]/.test(s)) s = "'" + s; // stop spreadsheet formulas
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = "﻿" + [cols.map((c) => LABELS[c] || c).join(","), ...results.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\r\n");
  return new Response(csv, { headers: {
    "content-type": "text/csv; charset=utf-8", "cache-control": "no-store",
    "content-disposition": `attachment; filename="africonnect-registrations-${new Date().toISOString().slice(0, 10)}.csv"`,
  } });
}
