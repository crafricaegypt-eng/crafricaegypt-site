import { requireAdmin, json } from "../../_lib.js";

// Who is signed in?
export async function onRequestGet({ request, env }) {
  const { admin, error } = await requireAdmin(request, env);
  if (error) return error;
  return json(admin);
}
