// Shared helpers for the CR Africa Egypt admin API.
// Storage: one D1 database bound as DB.
// Sign-in: Cloudflare Access (email one-time code) protects /admin and /api/admin/*.
// Every admin request is checked again here: the Access token must be valid for this
// app (ACCESS_TEAM + ACCESS_AUD) and its email must be on the list below.

export const ADMINS = {
  "ya467899@gmail.com": "Youssef Aziz",
  "mohamedelatreby24@gmail.com": "Mohamed El-Etreby",
};

export async function ensureSchema(db) {
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS images (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      post_id INTEGER NOT NULL,
      position INTEGER NOT NULL DEFAULT 0,
      mime TEXT NOT NULL,
      data BLOB NOT NULL
    )`),
    db.prepare(`CREATE INDEX IF NOT EXISTS images_post ON images(post_id, position)`),
  ]);
  // Columns added after the first version.
  const { results } = await db.prepare("PRAGMA table_info(posts)").all();
  const cols = results.map((c) => c.name);
  if (!cols.includes("author")) await db.prepare("ALTER TABLE posts ADD COLUMN author TEXT").run();
  if (!cols.includes("edited_by")) await db.prepare("ALTER TABLE posts ADD COLUMN edited_by TEXT").run();
}

export function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra },
  });
}

/* ---------- Cloudflare Access token check ---------- */
const b64url = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(s.length / 4) * 4, "=")), (c) => c.charCodeAt(0));
let certCache = { at: 0, keys: [] };

async function accessKeys(team) {
  if (Date.now() - certCache.at < 10 * 60 * 1000 && certCache.keys.length) return certCache.keys;
  const res = await fetch(`https://${team}.cloudflareaccess.com/cdn-cgi/access/certs`);
  const { keys } = await res.json();
  certCache = { at: Date.now(), keys };
  return keys;
}

async function verifyAccessJwt(token, env) {
  const [h, p, s] = token.split(".");
  if (!h || !p || !s) return null;
  const header = JSON.parse(new TextDecoder().decode(b64url(h)));
  const payload = JSON.parse(new TextDecoder().decode(b64url(p)));
  const jwk = (await accessKeys(env.ACCESS_TEAM)).find((k) => k.kid === header.kid);
  if (!jwk) return null;
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64url(s), new TextEncoder().encode(`${h}.${p}`));
  if (!ok) return null;
  const now = Date.now() / 1000;
  const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!aud.includes(env.ACCESS_AUD) || payload.exp < now) return null;
  if (payload.iss && payload.iss !== `https://${env.ACCESS_TEAM}.cloudflareaccess.com`) return null;
  return payload;
}

// Returns {email, name} for an allowed admin, or null.
export async function currentAdmin(request, env) {
  if (!env.ACCESS_TEAM || !env.ACCESS_AUD) return null;
  const token = request.headers.get("cf-access-jwt-assertion");
  if (!token) return null;
  let payload;
  try { payload = await verifyAccessJwt(token, env); } catch { return null; }
  const email = String(payload?.email || "").toLowerCase();
  return ADMINS[email] ? { email, name: ADMINS[email] } : null;
}

export async function requireAdmin(request, env) {
  if (!env.DB) return { error: json({ error: "The database is not connected yet." }, 503) };
  if (!env.ACCESS_TEAM || !env.ACCESS_AUD) return { error: json({ error: "Email sign-in is not set up yet." }, 503) };
  const admin = await currentAdmin(request, env);
  if (!admin) return { error: json({ error: "This email can't manage the website." }, 403) };
  await ensureSchema(env.DB);
  return { admin };
}
