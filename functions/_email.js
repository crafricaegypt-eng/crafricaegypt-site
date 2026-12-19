// AfriConnect emails, sent through Resend (https://resend.com).
// Needs RESEND_API_KEY (secret) in Cloudflare Pages; MAIL_FROM is optional.
export const STEPS = ["Registered", "Teamed up", "In progress", "Report", "Review", "Results"];
export const SITE = "https://crafricaegypt.org";
export const PORTAL = SITE + "/africonnect/portal";
export const REPLY_TO = "crafricaegypt@gmail.com";
const FONT = "'Poppins','Segoe UI',Helvetica,Arial,sans-serif";
const SERIF = "Georgia,'Times New Roman',serif";
const e = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// What each step's email headline says.
export const STEP_HEADLINES = {
  1: ["Your club is", "registered"],
  2: ["You've been", "teamed up"],
  3: ["Your challenge has", "started"],
  4: ["It's time for your", "report"],
  5: ["Your report is", "under review"],
  6: ["Your results are", "in"],
};

// Gmail on iPhone flips colours in dark mode. A background-image keeps the dark green as it is,
// and the gw/gd wrappers (only active inside Gmail) flip the text colours back.
const DARK = "background-color:#13302b;background-image:linear-gradient(#13302b,#13302b)";
const keep = (inner) => `<div class="gw"><div class="gd">${inner}</div></div>`;
const solid = (c) => `background-color:${c};background-image:linear-gradient(${c},${c})`;

const shell = (preheader, inner, test) => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light"><title>AfriConnect</title>
<style>u + .body .gw{background:#000;mix-blend-mode:screen}u + .body .gd{background:#000;mix-blend-mode:difference}</style></head>
<body class="body" style="margin:0;padding:0;background:#eef2f0">
<div style="display:none;max-height:0;overflow:hidden">${e(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#eef2f0"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px">
${inner}
 <tr><td align="center" style="padding:22px 24px 0;font:400 12px/1.7 ${FONT};color:#6a7d78">Questions? Just reply, or email <a href="mailto:${REPLY_TO}" style="color:#13302b;font-weight:700;text-decoration:underline">${REPLY_TO}</a>.<br><a href="${SITE}" style="color:#13302b;font-weight:700;text-decoration:none">crafricaegypt.org</a> · <a href="https://www.instagram.com/cregypt_africamdio/" style="color:#13302b;font-weight:700;text-decoration:none">@cregypt_africamdio</a>${test ? `<br><span style="color:#9aaba6">Test email.</span>` : ""}</td></tr>
</table></td></tr></table></body></html>`;

const top = (eyebrow) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
   <td><img src="${SITE}/img/email-logo.png" width="150" alt="Rotaract District 2451" style="display:block;width:150px;height:auto;border:0"></td>
   <td align="right">${keep(`<div style="font:700 10px/1 ${FONT};letter-spacing:.22em;color:#e3b26b">AFRICONNECT</div>`)}</td></tr></table>
  <div style="padding-top:40px">${keep(`<div style="font:600 11px/1 ${FONT};letter-spacing:.2em;color:#01afae">${e(eyebrow)}</div>`)}</div>`;

const button = (url, label) => `<a href="${e(url)}" style="display:block;${solid("#01afae")};color:#ffffff;text-decoration:none;border-radius:12px">${keep(`<div style="font:700 16px/1 ${FONT};color:#ffffff;padding:18px 24px;border-radius:12px">${e(label)} &rarr;</div>`)}</a>`;

// Status email (design A, "Poster").
// d: { greet, step 1-6, headline, headlineEm, lead?, eyebrow?, clubs: [[name, country]], clubsTitle?, note?, signedBy?,
//      nextDue?, nextDate?, ctaUrl?, ctaLabel?, test? }
export function statusEmail(d) {
  const step = Math.min(6, Math.max(1, Number(d.step) || 1));
  const seg = STEPS.map((s, i) => {
    const n = i + 1, done = n < step, cur = n === step;
    const bar = done ? "#01afae" : cur ? "#e3b26b" : "#2c4a44";
    const col = done ? "#9fd9d4" : cur ? "#f4d9a8" : "#6f8a84";
    return `<td width="16.66%" valign="top" style="padding:0 2px"><div style="height:6px;line-height:6px;font-size:0;${solid(bar)};border-radius:3px">&nbsp;</div><div style="padding-top:8px">${keep(`<div style="font:${cur ? 700 : 500} 10px/1.3 ${FONT};color:${col};letter-spacing:.02em">${s}</div>`)}</div></td>`;
  }).join("");
  const clubs = (d.clubs || []).map(([c, k]) => `<tr><td style="padding:10px 0;border-bottom:1px solid #e7ecea;font:600 14px/1.4 ${FONT};color:#13302b">${e(c)}</td><td align="right" style="padding:10px 0;border-bottom:1px solid #e7ecea;font:500 13px/1.4 ${FONT};color:#6a7d78">${e(k)}</td></tr>`).join("");
  const ctaUrl = d.ctaUrl || PORTAL, ctaLabel = d.ctaLabel || "Open your club dashboard";
  const lead = d.lead || "we've moved your team forward.";
  const inner = `
 <tr><td bgcolor="#13302b" style="${DARK};border-radius:18px 18px 0 0;padding:26px 32px 0">
  ${top(d.eyebrow || `STATUS UPDATE · STEP ${step} OF 6`)}
  <div style="padding-top:12px">${keep(`<div style="font:700 34px/1.12 ${FONT};color:#ffffff">${e(d.headline)}<br><span style="font:italic 400 40px/1.1 ${SERIF};color:#e3b26b">${e(d.headlineEm)}.</span></div>`)}</div>
  <div style="padding-top:14px">${keep(`<div style="font:400 15px/1.6 ${FONT};color:#b9cbc6">Hi <b style="color:#ffffff">${e(d.greet)}</b>, ${e(lead)}</div>`)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:30px"><tr>${seg}</tr></table>
  <div style="height:28px;line-height:28px;font-size:0">&nbsp;</div>
 </td></tr>
 ${d.note ? `<tr><td bgcolor="#ffffff" style="background:#ffffff;padding:30px 32px 8px">
  <div style="font:700 10px/1 ${FONT};letter-spacing:.2em;color:#01afae">A NOTE FROM THE TEAM</div>
  <div style="font:400 17px/1.65 ${FONT};color:#1d2f2b;padding-top:12px;white-space:pre-line">${e(d.note)}</div>
  ${d.signedBy ? `<div style="font:600 13px/1 ${FONT};color:#6a7d78;padding-top:14px">— ${e(d.signedBy)}, CR Africa Egypt</div>` : ""}
 </td></tr>` : ""}
 ${d.nextDue ? `<tr><td bgcolor="#ffffff" style="background:#ffffff;padding:22px 32px 6px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#fbf4e7" style="background:#fbf4e7;border-radius:14px"><tr>
   <td style="padding:18px 20px"><div style="font:700 10px/1 ${FONT};letter-spacing:.2em;color:#a87a33">NEXT DUE</div><div style="font:700 18px/1.3 ${FONT};color:#13302b;padding-top:8px">${e(d.nextDue)}</div></td>
   ${d.nextDate ? `<td align="right" style="padding:18px 20px;font:700 26px/1 ${FONT};color:#a87a33;white-space:nowrap">${e(d.nextDate)}</td>` : ""}</tr></table>
 </td></tr>` : ""}
 <tr><td bgcolor="#ffffff" align="center" style="background:#ffffff;padding:24px 32px 8px">${button(ctaUrl, ctaLabel)}</td></tr>
 <tr><td bgcolor="#ffffff" style="background:#ffffff;padding:26px 32px 30px;border-radius:0 0 18px 18px">
  <div style="font:700 10px/1 ${FONT};letter-spacing:.2em;color:#6a7d78;padding-bottom:4px">${e(d.clubsTitle || "YOUR TEAM")}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${clubs}</table>
 </td></tr>`;
  const html = shell(`${d.headline} ${d.headlineEm}. ${d.note || ""}`, inner, d.test);
  const text = [
    `Hi ${d.greet},`, "", `${d.headline} ${d.headlineEm}. Step ${step} of 6: ${STEPS[step - 1]}.`,
    ...(d.note ? ["", d.note, d.signedBy ? `- ${d.signedBy}, CR Africa Egypt` : ""] : []),
    ...(d.nextDue ? ["", `Next due: ${d.nextDue}${d.nextDate ? ", " + d.nextDate : ""}`] : []),
    "", `${d.clubsTitle === "YOUR CLUB" ? "Your club" : "Your team"}: ${(d.clubs || []).map(([c, k]) => `${c} (${k})`).join(", ")}`,
    "", `${ctaLabel}: ${ctaUrl}`, `Questions? Reply to this email or write to ${REPLY_TO}.`,
  ].join("\n");
  return { html, text };
}

// Sign-in code email.
export function codeEmail(code, club) {
  const inner = `
 <tr><td bgcolor="#13302b" style="${DARK};border-radius:18px 18px 0 0;padding:26px 32px 30px">
  ${top("CLUB PORTAL · SIGN-IN CODE")}
  <div style="padding-top:12px">${keep(`<div style="font:700 30px/1.15 ${FONT};color:#ffffff">Your sign-in <span style="font:italic 400 36px/1.1 ${SERIF};color:#e3b26b">code.</span></div>`)}</div>
 </td></tr>
 <tr><td bgcolor="#ffffff" align="center" style="background:#ffffff;padding:34px 32px 10px">
  <div style="font:700 44px/1 'Courier New',monospace;letter-spacing:.3em;color:#13302b">${e(code)}</div>
  <div style="font:400 15px/1.6 ${FONT};color:#4b5d58;padding-top:18px">Type this code on the AfriConnect club portal${club ? ` to open <b style="color:#13302b">${e(club)}</b>'s dashboard` : ""}. It works for 10 minutes.</div>
 </td></tr>
 <tr><td bgcolor="#ffffff" style="background:#ffffff;padding:18px 32px 30px;border-radius:0 0 18px 18px;font:400 13px/1.6 ${FONT};color:#6a7d78;text-align:center">If you didn't ask for this code, you can ignore this email.</td></tr>`;
  return {
    html: shell(`Your AfriConnect sign-in code is ${code}`, inner),
    text: `Your AfriConnect sign-in code is ${code}\n\nType it on ${PORTAL}. It works for 10 minutes.\nIf you didn't ask for this code, you can ignore this email.`,
  };
}

export const SAMPLE = {
  greet: "Team Nile Lions", step: 3, headline: "Your challenge has", headlineEm: "started",
  clubs: [["RC Cairo Zamalek", "Egypt"], ["RC Nairobi Central", "Kenya"], ["RC Kigali City", "Rwanda"]],
  note: "Your baseline is approved. Your 3–4 weeks start today. Please send a short progress update each week through your dashboard.",
  signedBy: "Youssef Aziz", nextDue: "Report + proof", nextDate: "31 Jan", test: true,
};

const FROM = (env) => `CR Africa Egypt <${env.MAIL_FROM || "africonnect@crafricaegypt.org"}>`;

export async function sendEmail(env, { to, subject, html, text, replyTo }) {
  if (!env.RESEND_API_KEY) return { ok: false, error: "Email sending isn't set up yet (RESEND_API_KEY is missing)." };
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ from: FROM(env), to, subject, html, text, reply_to: replyTo || REPLY_TO }),
  });
  const d = await res.json().catch(() => ({}));
  return res.ok ? { ok: true, id: d.id } : { ok: false, error: d.message || `Resend answered ${res.status}.` };
}

// One separate email per address (nobody sees the others' addresses). Up to 100 per Resend call.
export async function sendEach(env, emails, { subject, html, text }) {
  if (!emails.length) return { ok: true, sent: 0 };
  if (!env.RESEND_API_KEY) return { ok: false, sent: 0, error: "Email sending isn't set up yet (RESEND_API_KEY is missing)." };
  let sent = 0;
  for (let i = 0; i < emails.length; i += 100) {
    const batch = emails.slice(i, i + 100).map((to) => ({ from: FROM(env), to: [to], subject, html, text, reply_to: REPLY_TO }));
    const res = await fetch("https://api.resend.com/emails/batch", {
      method: "POST",
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify(batch),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, sent, error: d.message || `Resend answered ${res.status}.` };
    sent += batch.length;
  }
  return { ok: true, sent };
}

// Different email per address: messages = [{ to, subject, html, text }]. Up to 100 per Resend call.
export async function sendMany(env, messages) {
  if (!messages.length) return { ok: true, sent: 0 };
  if (!env.RESEND_API_KEY) return { ok: false, sent: 0, error: "Email sending isn't set up yet (RESEND_API_KEY is missing)." };
  let sent = 0;
  for (let i = 0; i < messages.length; i += 100) {
    const batch = messages.slice(i, i + 100).map((m) => ({ from: FROM(env), to: [m.to], subject: m.subject, html: m.html, text: m.text, reply_to: REPLY_TO }));
    const res = await fetch("https://api.resend.com/emails/batch", {
      method: "POST",
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify(batch),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, sent, error: d.message || `Resend answered ${res.status}.` };
    sent += batch.length;
  }
  return { ok: true, sent };
}

// "Your club portal is open" email for one club.
export function portalOpenEmail(reg, test) {
  return statusEmail({
    greet: reg.club, step: 1, headline: "Your club portal is", headlineEm: "open",
    eyebrow: "AFRICONNECT · CLUB PORTAL", lead: "you can now follow your club's AfriConnect journey online.",
    note: "Sign in with the representative's or the president's email from your registration. We'll email you a 6-digit code, no password needed.\n\nOn your dashboard you can see your club's status, upload PNG, JPG or PDF files at any time, and pick your team's name once you're teamed up. We'll email you whenever your status changes.",
    signedBy: "Youssef Aziz", clubs: [[reg.club, reg.country]], clubsTitle: "YOUR CLUB",
    ctaUrl: PORTAL, ctaLabel: "Sign in to your club portal", test,
  });
}
