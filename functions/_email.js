// AfriConnect emails, sent through Resend (https://resend.com).
// Needs RESEND_API_KEY (secret) in Cloudflare Pages; MAIL_FROM is optional.
const STEPS = ["Registered", "Teamed up", "In progress", "Report", "Review", "Results"];
const e = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function tracker(step) {
  return STEPS.map((label, i) => {
    const n = i + 1, w = i < 2 ? 16 : 17;
    if (n < step) return `<td align="center" width="${w}%" style="padding:16px 2px 12px;font-size:11px;color:#4b5d58"><div style="width:26px;height:26px;line-height:26px;border-radius:13px;background:#01afae;color:#fff;font-weight:700;margin:0 auto 6px">&#10003;</div>${label}</td>`;
    if (n === step) return `<td align="center" width="${w}%" style="padding:16px 2px 12px;font-size:11px;color:#13302b;font-weight:700"><div style="width:26px;height:26px;line-height:26px;border-radius:13px;background:#13302b;color:#e3b26b;font-weight:800;margin:0 auto 6px;box-shadow:0 0 0 4px #f1dcb8">${n}</div>${label}</td>`;
    return `<td align="center" width="${w}%" style="padding:16px 2px 12px;font-size:11px;color:#5d716b"><div style="width:22px;height:22px;line-height:22px;border-radius:13px;border:2px solid #cfdcd7;color:#5d716b;font-weight:700;margin:0 auto 6px">${n}</div>${label}</td>`;
  }).join("\n");
}

export function statusEmail(d) {
  const html = `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>AfriConnect status update</title></head>
<body style="margin:0;padding:0;background:#eef2f0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef2f0"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="width:100%;max-width:560px;background:#ffffff;border-radius:20px;overflow:hidden;font-family:Poppins,'Segoe UI',Helvetica,Arial,sans-serif;color:#13302b">

<tr><td style="background:#5fb197;background-image:linear-gradient(120deg,#0bb0aa 0%,#5fb197 40%,#9db382 68%,#e3b26b 100%);padding:20px 28px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td><img src="https://crafricaegypt.org/img/email-logo.png" width="146" height="36" alt="Rotaract District 2451 and Rotaract Africa" style="display:block;border:0"></td>
<td align="right"><span style="display:inline-block;font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#13302b;background:#ffffff;background:rgba(255,255,255,.6);border-radius:999px;padding:6px 12px">AfriConnect</span></td>
</tr></table></td></tr>

<tr><td style="padding:32px 28px 8px">
<p style="margin:0 0 10px;font-size:12px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#0b7a78">Status update</p>
<h1 style="margin:0 0 12px;font-size:30px;line-height:1.15;font-weight:800;color:#13302b">${e(d.headline)} <span style="font-family:Georgia,'Times New Roman',serif;font-style:italic;font-weight:400;color:#a8772f">${e(d.headlineEm)}</span></h1>
<p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#4b5d58">Hi <b style="color:#13302b">${e(d.team)}</b>, we've moved your team to the next step.</p>
<p style="margin:0;font-size:13px;line-height:1.6;color:#5d716b;background:#f4f8f6;border-radius:12px;padding:10px 14px">${d.clubs.map(e).join(" · ")}</p>
</td></tr>

<tr><td style="padding:18px 28px 6px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f8f6;border-radius:16px"><tr>
${tracker(d.step)}</tr></table>
</td></tr>

<tr><td style="padding:16px 28px 6px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#13302b;border-radius:16px"><tr><td style="padding:20px 22px">
<p style="margin:0 0 8px;font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#e3b26b">A note from the team</p>
<p style="margin:0 0 10px;font-size:15px;line-height:1.65;color:#ffffff">${e(d.note)}</p>
<p style="margin:0;font-size:13px;color:#c4d9d2">${e(d.signedBy)}, CR Africa Egypt</p>
</td></tr></table>
</td></tr>

<tr><td style="padding:20px 28px 28px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td valign="middle"><a href="https://crafricaegypt.org/africonnect" style="display:inline-block;background:#13302b;color:#ffffff;font-weight:700;font-size:15px;text-decoration:none;border-radius:999px;padding:14px 24px">Open your club dashboard &rarr;</a></td>
<td valign="middle" align="right" style="font-size:11px;color:#5d716b;line-height:1.5"><span style="font-weight:700;letter-spacing:1.5px;text-transform:uppercase">Next due</span><br><b style="font-size:14px;color:#13302b">${e(d.nextDue)}</b></td>
</tr></table>
</td></tr>

<tr><td style="border-top:1px solid #e3ebe8;padding:18px 28px 22px;font-size:12px;line-height:1.65;color:#5d716b">
Sent to every email your clubs gave us: representatives, presidents and club emails. Just reply to reach the CR Africa Egypt team.<br>
<a href="https://crafricaegypt.org" style="color:#0b7a78;font-weight:600;text-decoration:none">crafricaegypt.org</a> · <a href="https://www.instagram.com/cregypt_africamdio/" style="color:#0b7a78;font-weight:600;text-decoration:none">@cregypt_africamdio</a>
</td></tr>

</table>
${d.test ? `<p style="margin:14px 0 0;font-family:Helvetica,Arial,sans-serif;font-size:11px;color:#7d918b">Test email sent from the admin page with sample data.</p>` : ""}
</td></tr></table>
</body></html>
`;
  const text = `Hi ${d.team}, your team is now at "${STEPS[d.step - 1]}".\n\nClubs: ${d.clubs.join(", ")}\n\nNote from the team: ${d.note}\n${d.signedBy}, CR Africa Egypt\n\nNext due: ${d.nextDue}\nOpen your club dashboard: https://crafricaegypt.org/africonnect`;
  return { html, text };
}

export const SAMPLE = {
  team: "Team Nile Lions", step: 3, headline: "Your challenge has", headlineEm: "started",
  clubs: ["RC Cairo Zamalek (Egypt)", "RC Nairobi Central (Kenya)", "RC Kigali City (Rwanda)"],
  note: "Your baseline is approved. Your 3–4 weeks start today. Please send a short progress update each week through your dashboard.",
  signedBy: "Youssef Aziz", nextDue: "Report + proof · 31 Jan", test: true,
};

export async function sendEmail(env, { to, subject, html, text, replyTo }) {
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
