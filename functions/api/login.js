import { checkPassword, sessionCookie, clearCookie, isAdmin, json, notConfigured } from "../_lib.js";

// GET: is this browser signed in?
export async function onRequestGet({ request, env }) {
  return json({ signedIn: await isAdmin(request, env), configured: !!(env.DB && env.ADMIN_PASSWORD) });
}

// POST {password}: sign in
export async function onRequestPost({ request, env }) {
  const missing = notConfigured(env);
  if (missing) return missing;
  let body = {};
  try { body = await request.json(); } catch {}
  if (!(await checkPassword(env, body.password))) {
    await new Promise((r) => setTimeout(r, 800)); // slow down guessing
    return json({ error: "That password is not right." }, 401);
  }
  return json({ signedIn: true }, 200, { "set-cookie": await sessionCookie(env) });
}

// DELETE: sign out
export async function onRequestDelete() {
  return json({ signedIn: false }, 200, { "set-cookie": clearCookie() });
}
