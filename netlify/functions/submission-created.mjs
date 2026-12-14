// Sends the "full report" email when someone submits the gbp-report form
// on /ai-readiness/. Runs on Netlify's submission-created event, which fires
// only for verified (non-spam) submissions.
//
// Needs these environment variables on the Netlify site:
//   RESEND_API_KEY   API key from resend.com (required; without it nothing is sent)
//   REPORT_FROM      e.g. "Great Business Platforms <reports@greatbusinessplatforms.com>"
//                    (the domain must be verified in Resend)
//   REPORT_REPLY_TO  optional reply-to address
//
// The email is built here from the structured answers only, never from
// free text sent by the browser, so the form cannot be used to send
// arbitrary content. Keep the text tables below in step with
// ai-readiness/index.html.

const JOBS=[
 ["Replying to sales enquiries","Measure time to a useful reply and bookings per 100 enquiries. Check for invented prices."],
 ["Preparing quotations","Measure minutes per approved quote and acceptance rate. Check margin and missing items."],
 ["Handling customer queries","Measure time to resolution and repeat contacts within seven days. Check escalation errors."],
 ["Processing invoices","Measure minutes per matched invoice and exceptions missed. Keep payment approval with a person."],
 ["Preparing management reports","Measure hours to sign-off and corrections per report. Reconcile figures to source records."],
 ["Another recurring job","Count cases per week, minutes per case including corrections, and errors that need rework."]];
const PILLARS=[
 {n:"Commercial case",w:25,why:"Without an owner and a target, nothing else matters."},
 {n:"Workflow",w:20,why:"AI amplifies a process. A messy one gets messier, faster."},
 {n:"Data and permissions",w:20,why:"Wrong or unapproved data is the commonest silent failure."},
 {n:"People and accountability",w:20,why:"Someone must be able to spot an error and stop the line."},
 {n:"Evidence of return",w:15,why:"Proof from a trial. Left out until a trial exists."}];
const Q=[
 ["Is there a named owner and an agreed improvement that would justify the spend?","Name the budget holder and agree the minimum improvement that justifies spending."],
 ["Can you show current volume, time, cost and error rates for this job?","Sample 20 recent cases and record time, including corrections."],
 ["Could two people follow the same steps and spot the exceptions?","Map one typical case and one exception with the people who do the work."],
 ["Is there a cost ceiling and a written rule for stopping a trial?","Write down the maximum spend and the error that would stop the trial."],
 ["Are the information sources accurate, current and right for this job?","Check examples against source records and remove outdated material."],
 ["Has a responsible person approved the tool, the data it may use, access and retention?","Agree written data boundaries and approve the tool before any live use."],
 ["Can a named reviewer spot mistakes and block an output?","Test the reviewer with deliberately flawed examples and give them authority to stop."],
 ["Can staff show how to escalate an error and switch back to manual work?","Rehearse a failure and record who restores the manual process."],
 ["Has a trial beaten the simple fix on comparable work, after checking and all costs?","Compare matched cases and include licences, setup, checking and rework."],
 ["Did quality stay within limits, and did the business use the time saved?","Check error rates and show what staff delivered with the saved hours."]];
const LEVELS=["Not in place","Started","In place","With records"];
const PLANS={
 stop:["Stop the affected use","Stop",["Return to manual work today and tell the accountable owner.","Review every affected case and correct errors.","Restart only after an independent review approves the fix."]],
 review:["Get specialist review first","Pause",["Pause any live use and map who could be harmed by an error.","Ask the relevant legal, sector and data protection leads to review the use and the appeal route.","Record their conditions, or switch to a lower risk job."]],
 keep:["Keep the simpler fix","Done",["Spend nothing new on AI for this job.","Check the fix is holding and exceptions are handled.","Revisit only if the gap returns. Put this job's budget to the next one."]],
 pause:["Pause further investment","Pause",["Freeze any expansion.","Compare what it cost with what it actually delivered.","Retire the trial unless a revised case justifies a fresh decision."]],
 gaps:["Close the control gaps before any live use","Fix",["Keep live customer data out of any test. Assign the open controls below to named people.","Test errors, escalation and switch-back on invented cases.","Repeat this check once every control is at least in place."]],
 simplify:["Test the simple fix first","Simplify",["Agree the target and measure the job as it runs today.","Try a template, checklist or removed step without AI for two weeks.","Return here. Invest only if a measurable gap remains."]],
 rework:["Rework the business case","Rethink",["Do not buy yet. The numbers lose money even after setup is paid off.","Find a higher volume job, a cheaper tool, or a firm plan for the saved time.","Re-run the calculator. Go ahead only when it pays at a share of used time you can prove."]],
 build:["Strengthen the foundations","Build",["Work through the top gaps below, starting with the first.","Measure the baseline properly. It becomes your proof later.","Re-score in 30 days. Pilot once readiness reaches 60."]],
 pilot:["Run a supervised pilot","Pilot",["Have someone independent confirm the evidence and approve a tight scope.","Run AI on half the cases and the current method on the other half. A person reviews every output.","Stop if quality fails or the value does not cover full cost. Otherwise review for expansion."]],
 finish:["Finish the pilot evidence","Pilot",["Fix the measures that are missing from the running trial.","Compare matched cases, errors and full costs with a second reviewer.","Decide whether to retire, revise or extend."]],
 expand:["Expand to one more team","Scale",["Have someone independent verify the trial records and economics.","Extend to one more team with the same checks and stop rule.","Review quality, cost and the value actually delivered before any further spend."]],
 hold:["Hold expansion until the evidence is complete","Hold",["Close the gaps below before extending beyond the pilot team.","Check matched cases, errors and full costs with a second reviewer.","Re-score. Expand when readiness reaches 80 and evidence is recorded."]]};
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const gbp = (n) => (n < 0 ? "-£" : "£") + Math.abs(Math.round(n)).toLocaleString("en-GB");
const band = (t) => (t >= 80 ? "Ready to scale" : t >= 60 ? "Ready to pilot" : t >= 40 ? "Developing" : "Early");
const num = (v, lo, hi) => (typeof v === "number" && isFinite(v) && v >= lo && v <= hi ? v : null);

function verdict(r) {
  if (r.hours <= 0) return "Not worth it. The free fix does all the work.";
  if (r.net <= 0) return "Not worth it. It loses money every month.";
  const pay = r.setup / r.net, m = Math.ceil(pay);
  if (pay > 12) return `Not worth it yet. It takes ${m} months to earn back the setup cost.`;
  if (pay > 6) return `Borderline. It takes ${m} months to earn back the setup cost.`;
  return `Worth testing. It earns back the setup cost in ${m <= 1 ? "about a month" : m + " months"}.`;
}

function build(name, p) {
  const job = JOBS.find((j) => j[0] === p.job);
  const plan = PLANS[p.decision];
  const ans = Array.isArray(p.answers) && p.answers.length === 10 && p.answers.every((a) => [0, 1, 2, 3].includes(a)) ? p.answers : null;
  const pil = Array.isArray(p.pillars) && p.pillars.length === 5 && p.pillars.every((x) => num(x, 0, 100) !== null) ? p.pillars : null;
  const score = num(p.readiness, 0, 100);
  if (!job || !plan || !ans || !pil || score === null || !p.roi) return null;
  const k = ["vol", "now", "simple", "ai", "rate", "sw", "setup", "months", "real", "hours", "net", "net1"];
  const r = {};
  for (const key of k) { r[key] = num(p.roi[key], -1e9, 1e9); if (r[key] === null) return null; }
  const noTrial = p.trial === "none";
  const gaps = ["stop", "keep", "pause"].includes(p.decision) ? [] :
    Q.map((q, i) => ({ i, gap: (3 - ans[i]) * PILLARS[Math.floor(i / 2)].w * (i >= 8 && noTrial ? 0 : 1) + (i >= 4 && i < 8 && ans[i] < 2 ? 100 : 0) }))
      .filter((x) => x.gap > 0).sort((a, b) => b.gap - a.gap).slice(0, 5);
  const days = [1, 10, 30];
  const pillarRows = PILLARS.map((pp, i) => [pp.n, i === 4 && noTrial ? "Not scored, no trial yet" : pil[i] + " / 100"]);

  const text = [
    `Hello ${name},`, "",
    `Your Organisation AI Readiness report: ${job[0]}`, "",
    `Decision: ${plan[0]}`,
    `Readiness: ${score} / 100 (${band(score)})`,
    ...pillarRows.map(([a, b]) => `- ${a}: ${b}`), "",
    `Money: ${verdict(r)}`,
    `${gbp(r.net1)} a month for the first ${r.months} months while setup is paid for, then ${gbp(r.net)} a month, assuming ${r.real}% of the saved time becomes useful work.`, "",
    "Next 30 days:", ...plan[2].map((s, i) => `Day ${days[i]}: ${s}`), "",
    ...(gaps.length ? ["Your top gaps, in order:", ...gaps.map((g, n) => `${n + 1}. ${Q[g.i][1]}`), ""] : []),
    `What to measure: ${job[1]}`, "",
    "Self assessment of one workflow, method version 1.0. Not a certification, audit, or legal, regulatory or financial advice.",
    "Great Business Platforms · https://greatbusinessplatforms.com/ai-readiness/",
  ].join("\n");

  const html = `<!doctype html><html lang="en-GB"><body style="margin:0;background:#f1f5f0;font-family:Arial,Helvetica,sans-serif;color:#1b1f24">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-top:5px solid #C0912F">
<tr><td style="background:#0B3D22;color:#ffffff;padding:18px 24px;font-size:14px">Great Business Platforms · Organisation AI Readiness Tool</td></tr>
<tr><td style="padding:24px">
<p style="margin:0 0 12px">Hello ${esc(name)},</p>
<p style="margin:0 0 18px">Here is your full report for <b>${esc(job[0])}</b>.</p>
<p style="margin:0;font-size:13px;color:#555d66">Decision</p>
<h1 style="margin:2px 0 14px;font-size:26px;color:#0B3D22">${esc(plan[0])}</h1>
<p style="margin:0 0 6px;font-size:40px;font-weight:bold;color:#0B3D22">${score}<span style="font-size:15px;color:#555d66;font-weight:normal"> / 100 · ${esc(band(score))}</span></p>
<table role="presentation" width="100%" cellpadding="6" cellspacing="0" style="font-size:14px;border-collapse:collapse;margin:8px 0 18px">
${pillarRows.map(([a, b]) => `<tr><td style="border-bottom:1px solid #d6dbe0">${esc(a)}</td><td align="right" style="border-bottom:1px solid #d6dbe0;font-weight:bold;color:#0B3D22">${esc(b)}</td></tr>`).join("")}
</table>
<h2 style="font-size:18px;color:#0B3D22;margin:0 0 6px">Money</h2>
<p style="margin:0 0 6px"><b>${esc(verdict(r))}</b></p>
<p style="margin:0 0 18px">${esc(gbp(r.net1))} a month for the first ${r.months} months while setup is paid for, then <b>${esc(gbp(r.net))} a month</b>. This assumes ${r.real}% of the saved time becomes useful work.</p>
<h2 style="font-size:18px;color:#0B3D22;margin:0 0 6px">Next 30 days</h2>
<ol style="margin:0 0 18px;padding-left:20px">${plan[2].map((s, i) => `<li style="margin-bottom:6px"><b>Day ${days[i]}.</b> ${esc(s)}</li>`).join("")}</ol>
${gaps.length ? `<h2 style="font-size:18px;color:#0B3D22;margin:0 0 6px">Your top gaps, in order</h2><ol style="margin:0 0 18px;padding-left:20px">${gaps.map((g) => `<li style="margin-bottom:6px">${esc(Q[g.i][1])} <span style="color:#555d66">(${esc(PILLARS[Math.floor(g.i / 2)].n)}, now: ${esc(LEVELS[ans[g.i]].toLowerCase())})</span></li>`).join("")}</ol>` : ""}
<p style="margin:0 0 18px;padding:12px;background:#f1f5f0;border-left:4px solid #0B3D22;font-size:14px">What to measure: ${esc(job[1])}</p>
<p style="margin:0 0 6px"><a href="https://greatbusinessplatforms.com/#contact-global-desks" style="color:#17663C;font-weight:bold">Talk this through with Great Business Platforms</a></p>
<p style="margin:18px 0 0;font-size:12px;color:#555d66">Self assessment of one workflow, method version 1.0. Not a certification, audit, or legal, regulatory or financial advice. You received this because you asked for your report at greatbusinessplatforms.com/ai-readiness.</p>
</td></tr></table></td></tr></table></body></html>`;
  return { html, text };
}

export const handler = async (event) => {
  let body;
  try { body = JSON.parse(event.body || "{}"); } catch { return { statusCode: 200, body: "bad body" }; }
  const sub = body.payload || {};
  if (sub.form_name !== "gbp-report") return { statusCode: 200, body: "not a report request" };

  const key = process.env.RESEND_API_KEY;
  if (!key) { console.error("gbp-report: RESEND_API_KEY is not set, report not sent"); return { statusCode: 200, body: "not configured" }; }

  const d = sub.data || {};
  const email = String(d.email || "").trim();
  const name = String(d.first_name || "").replace(/[^\p{L}\p{M} '-]/gu, "").trim().slice(0, 40) || "there";
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) || email.length > 120) return { statusCode: 200, body: "bad email" };
  let p;
  try { p = JSON.parse(d.payload || ""); } catch { return { statusCode: 200, body: "bad payload" }; }
  const mail = build(name, p);
  if (!mail) return { statusCode: 200, body: "invalid result" };

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.REPORT_FROM || "Great Business Platforms <reports@greatbusinessplatforms.com>",
      to: [email],
      ...(process.env.REPORT_REPLY_TO ? { reply_to: process.env.REPORT_REPLY_TO } : {}),
      subject: "Your Organisation AI Readiness report",
      html: mail.html,
      text: mail.text,
    }),
  });
  if (!res.ok) console.error("gbp-report: Resend error", res.status, await res.text());
  return { statusCode: 200, body: res.ok ? "sent" : "send failed" };
};
