// AfriConnect emails, sent through Resend (https://resend.com).
// Needs RESEND_API_KEY (secret) in Cloudflare Pages; MAIL_FROM is optional.
export const STEPS = ["Registered", "Teamed up", "In progress", "Report", "Review", "Results"];
export const SITE = "https://crafricaegypt.org";
export const REPLY_TO = "crafricaegypt@gmail.com";
const FONT = "'Poppins','Segoe UI',Helvetica,Arial,sans-serif";
const SERIF = "Georgia,'Times New Roman',serif";
const e = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// d: { team, step (1-6), headline, headlineEm, clubs: [[name, country]], note, signedBy, nextDue, nextDate, ctaUrl?, ctaLabel?, test? }
export function statusEmail(d) {
  const html = (() => {
  const seg = STEPS.map((s, i) => {
    const n = i + 1, done = n < d.step, cur = n === d.step;
    const bar = done ? "#01afae" : cur ? "#e3b26b" : "#2c4a44";
    const col = done ? "#9fd9d4" : cur ? "#f4d9a8" : "#6f8a84";
    return `<td width="16.66%" valign="top" style="padding:0 2px"><div style="height:6px;line-height:6px;font-size:0;background:${bar};border-radius:3px">&nbsp;</div><div style="font:${cur ? 700 : 500} 10px/1.3 ${FONT};color:${col};padding-top:8px;letter-spacing:.02em">${s}</div></td>`;
  }).join("");
  const clubs = d.clubs.map(([c, k]) => `<tr><td style="padding:10px 0;border-bottom:1px solid #e7ecea;font:600 14px/1.4 ${FONT};color:#13302b">${e(c)}</td><td align="right" style="padding:10px 0;border-bottom:1px solid #e7ecea;font:500 13px/1.4 ${FONT};color:#6a7d78">${e(k)}</td></tr>`).join("");
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>AfriConnect update</title></head>
<body style="margin:0;padding:0;background:#eef2f0">
<div style="display:none;max-height:0;overflow:hidden">${e(d.team)} is now at “${STEPS[d.step-1]}”. ${e(d.note)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#eef2f0"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px">
 <tr><td bgcolor="#13302b" style="background:#13302b;border-radius:18px 18px 0 0;padding:26px 32px 0">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
   <td><img src="${SITE}/img/email-logo.png" width="150" alt="Rotaract District 2451" style="display:block;width:150px;height:auto;border:0"></td>
   <td align="right" style="font:700 10px/1 ${FONT};letter-spacing:.22em;color:#e3b26b">AFRICONNECT</td></tr></table>
  <div style="font:600 11px/1 ${FONT};letter-spacing:.2em;color:#01afae;padding-top:40px">STATUS UPDATE · STEP ${d.step} OF 6</div>
  <div style="font:700 34px/1.12 ${FONT};color:#ffffff;padding-top:12px">${e(d.headline)}<br><span style="font:italic 400 40px/1.1 ${SERIF};color:#e3b26b">${e(d.headlineEm)}.</span></div>
  <div style="font:400 15px/1.6 ${FONT};color:#b9cbc6;padding-top:14px">Hi <b style="color:#fff">${e(d.team)}</b>, we've moved your team forward.</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:30px"><tr>${seg}</tr></table>
  <div style="height:28px;line-height:28px;font-size:0">&nbsp;</div>
 </td></tr>
 <tr><td bgcolor="#ffffff" style="background:#ffffff;padding:30px 32px 8px">
  <div style="font:700 10px/1 ${FONT};letter-spacing:.2em;color:#01afae">A NOTE FROM THE TEAM</div>
  <div style="font:400 17px/1.65 ${FONT};color:#1d2f2b;padding-top:12px">${e(d.note)}</div>
  <div style="font:600 13px/1 ${FONT};color:#6a7d78;padding-top:14px">— ${e(d.signedBy)}, CR Africa Egypt</div>
 </td></tr>
 <tr><td bgcolor="#ffffff" style="background:#ffffff;padding:22px 32px 6px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#fbf4e7" style="background:#fbf4e7;border-radius:14px"><tr>
   <td style="padding:18px 20px"><div style="font:700 10px/1 ${FONT};letter-spacing:.2em;color:#a87a33">NEXT DUE</div><div style="font:700 18px/1.3 ${FONT};color:#13302b;padding-top:8px">${e(d.nextDue)}</div></td>
   <td align="right" style="padding:18px 20px;font:700 26px/1 ${FONT};color:#a87a33;white-space:nowrap">${e(d.nextDate)}</td></tr></table>
 </td></tr>
 <tr><td bgcolor="#ffffff" align="center" style="background:#ffffff;padding:24px 32px 8px">
  <a href="${e(d.ctaUrl || SITE + "/africonnect")}" style="display:block;background:#01afae;color:#ffffff;text-decoration:none;font:700 16px/1 ${FONT};padding:18px 24px;border-radius:12px">${e(d.ctaLabel || "Open AfriConnect")} &rarr;</a>
 </td></tr>
 <tr><td bgcolor="#ffffff" style="background:#ffffff;padding:26px 32px 30px;border-radius:0 0 18px 18px">
  <div style="font:700 10px/1 ${FONT};letter-spacing:.2em;color:#6a7d78;padding-bottom:4px">YOUR TEAM</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${clubs}</table>
 </td></tr>
 <tr><td align="center" style="padding:22px 24px 0;font:400 12px/1.7 ${FONT};color:#6a7d78">Sent to every email your clubs gave us. Questions? Just reply, or email <a href="mailto:${REPLY_TO}" style="color:#13302b;font-weight:700;text-decoration:underline">${REPLY_TO}</a>.<br><a href="${SITE}" style="color:#13302b;font-weight:700;text-decoration:none">crafricaegypt.org</a> · <a href="https://www.instagram.com/cregypt_africamdio/" style="color:#13302b;font-weight:700;text-decoration:none">@cregypt_africamdio</a>${d.test ? `<br><span style="color:#9aaba6">Test email with sample data.</span>` : ""}</td></tr>
</table></td></tr></table></body></html>`;
})();
  const text = [
    `Hi ${d.team},`, "", `${d.headline} ${d.headlineEm}. Your team is now at step ${d.step} of 6: ${STEPS[d.step - 1]}.`, "",
    `A note from the team: ${d.note}`, `- ${d.signedBy}, CR Africa Egypt`, "",
    `Next due: ${d.nextDue}, ${d.nextDate}`, `Your team: ${d.clubs.map(([c, k]) => `${c} (${k})`).join(", ")}`, "",
    `${d.ctaLabel || "Open AfriConnect"}: ${d.ctaUrl || SITE + "/africonnect"}`, `Questions? Reply to this email or write to ${REPLY_TO}.`,
  ].join("\n");
  return { html, text };
}

export const SAMPLE = {
  team: "Team Nile Lions", step: 3, headline: "Your challenge has", headlineEm: "started",
  clubs: [["RC Cairo Zamalek", "Egypt"], ["RC Nairobi Central", "Kenya"], ["RC Kigali City", "Rwanda"]],
  note: "Your baseline is approved. Your 3–4 weeks start today. Please send a short progress update each week through your dashboard.",
  signedBy: "Youssef Aziz", nextDue: "Report + proof", nextDate: "31 Jan", test: true,
};

export async function sendEmail(env, { to, subject, html, text, replyTo }) {
  replyTo = replyTo || REPLY_TO;
  const from = `CR Africa Egypt <${env.MAIL_FROM || "africonnect@crafricaegypt.org"}>`;
  if (env.RESEND_API_KEY) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ from, to, subject, html, text, reply_to: replyTo || undefined }),
    });
    const d = await res.json().catch(() => ({}));
    return res.ok ? { ok: true, id: d.id } : { ok: false, error: d.message || `Resend answered ${res.status}.` };
  }
  if (env.BREVO_API_KEY) {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": env.BREVO_API_KEY, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        sender: { name: "CR Africa Egypt", email: env.MAIL_FROM || "africonnect@crafricaegypt.org" },
        to: to.map((email) => ({ email })), replyTo: replyTo ? { email: replyTo } : undefined,
        subject, htmlContent: html, textContent: text,
      }),
    });
    const d = await res.json().catch(() => ({}));
    return res.ok ? { ok: true, id: d.messageId } : { ok: false, error: d.message || `Brevo answered ${res.status}.` };
  }
  return { ok: false, error: "Email sending isn't set up yet (RESEND_API_KEY is missing)." };
}
