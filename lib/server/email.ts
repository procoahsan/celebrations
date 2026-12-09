import "server-only";
import { Resend } from "resend";
import { env, integrations } from "@/lib/env";
import { createServiceClient } from "@/lib/supabase/service";
import { seedContent } from "@/lib/seed";

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
export { escape as escapeHtml };

const INSTAGRAM = "https://www.instagram.com/celebrations06/";
const C = { ink: "#2a1219", gold: "#c8a46a", rouge: "#9b1c2e", muted: "#7d6563", blush: "#f3e4d8", card: "#ffffff", panel: "#faf3ec", night: "#1a0d11" };
const SERIF = "Georgia,'Times New Roman',serif";
const SANS = "'Helvetica Neue',Arial,sans-serif";

/** Absolute link on the live site. */
export const siteLink = (path: string) => `${env.siteUrl.replace(/\/$/, "")}${path}`;
/** First word of a full name, for a friendly greeting. */
export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;

/** Paragraph in the body style. */
export const emailText = (html: string) => `<p style="margin:0 0 16px;font-family:${SANS};font-size:15px;line-height:1.65;color:#4a3a3c">${html}</p>`;

/** Label/value card, e.g. date, time and place of a consultation. Values are escaped. */
export function emailDetails(rows: Array<[label: string, value: string | null | undefined]>) {
  const cells = rows.filter(([, v]) => v).map(([label, value], i) => `
    <tr><td style="padding:${i ? "14px" : "0"} 0 0;">
      <div style="font-family:${SANS};font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:${C.muted}">${escape(label)}</div>
      <div style="font-family:${SERIF};font-size:17px;line-height:1.4;color:${C.ink};padding-top:3px">${escape(String(value)).replace(/\n/g, "<br/>")}</div>
    </td></tr>`).join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 24px;background:${C.panel};border-left:3px solid ${C.gold};border-radius:4px">
    <tr><td style="padding:20px 22px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${cells}</table></td></tr></table>`;
}

/** Pill button that renders in every mail client. */
export function emailButton(label: string, href: string, tone: "rouge" | "outline" = "rouge") {
  const solid = tone === "rouge";
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:4px 8px 16px 0;display:inline-table"><tr>
    <td style="border-radius:999px;background:${solid ? C.rouge : "transparent"};border:1px solid ${solid ? C.rouge : C.ink}">
      <a href="${href}" style="display:inline-block;padding:13px 26px;font-family:${SANS};font-size:13px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:${solid ? "#ffffff" : C.ink};text-decoration:none">${escape(label)}</a>
    </td></tr></table>`;
}

/** Quoted block for the client's own words. */
export const emailQuote = (text: string) =>
  `<div style="margin:4px 0 22px;padding:14px 18px;border-left:2px solid ${C.gold};background:${C.panel};font-family:${SERIF};font-style:italic;font-size:15px;line-height:1.6;color:#5a4648">${escape(text).replace(/\n/g, "<br/>")}</div>`;

/** Branded email shell: dark wordmark header, warm card, gold rules, footer with links. */
export function emailLayout(title: string, body: string, opts: { eyebrow?: string; preheader?: string } = {}) {
  const site = env.siteUrl.replace(/\/$/, "");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><meta name="color-scheme" content="light"/><title>${escape(title)}</title></head>
<body style="margin:0;padding:0;background:${C.blush};-webkit-text-size-adjust:100%">
${opts.preheader ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escape(opts.preheader)}</div>` : ""}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.blush}"><tr><td align="center" style="padding:36px 14px">
  <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px">
    <tr><td style="background:${C.night};border-radius:14px 14px 0 0;padding:30px 40px 26px;text-align:center">
      <a href="${site}" style="text-decoration:none;font-family:${SERIF};font-size:28px;letter-spacing:-.01em;color:#f6ede4"><em style="color:${C.gold};font-weight:normal">The</em> Celebrations</a>
      <div style="font-family:${SANS};font-size:10px;letter-spacing:.32em;text-transform:uppercase;color:#bfa58a;padding-top:8px">Celebrations beyond imagination</div>
    </td></tr>
    <tr><td style="height:3px;background:${C.gold};background-image:linear-gradient(90deg,#9a6f35,#e3c48f,#9a6f35);font-size:0;line-height:0">&nbsp;</td></tr>
    <tr><td style="background:${C.card};padding:40px 40px 18px">
      ${opts.eyebrow ? `<div style="font-family:${SANS};font-size:11px;letter-spacing:.22em;text-transform:uppercase;color:${C.rouge};padding-bottom:12px">${escape(opts.eyebrow)}</div>` : ""}
      <h1 style="margin:0 0 22px;font-family:${SERIF};font-weight:normal;font-style:italic;font-size:32px;line-height:1.15;color:${C.ink}">${escape(title)}</h1>
      ${body}
    </td></tr>
    <tr><td style="background:${C.card};padding:0 40px 36px">
      <div style="border-top:1px solid #eadbd0;padding-top:22px;font-family:${SERIF};font-style:italic;font-size:16px;color:${C.ink}">With warmth,<br/>The Celebrations team</div>
    </td></tr>
    <tr><td style="background:${C.night};border-radius:0 0 14px 14px;padding:24px 40px;text-align:center;font-family:${SANS};font-size:12px;line-height:1.8;color:#bfa58a">
      <a href="${site}" style="color:#f6ede4;text-decoration:none">celebrationx.live</a>
      &nbsp;·&nbsp; <a href="${INSTAGRAM}" style="color:#f6ede4;text-decoration:none">Instagram</a>
      &nbsp;·&nbsp; <a href="${site}/book-a-call" style="color:#f6ede4;text-decoration:none">Book a consultation</a><br/>
      Houston, Texas · Weddings, mehndi, birthdays &amp; every celebration in between
    </td></tr>
  </table>
</td></tr></table></body></html>`;
}

/**
 * Where team notifications go: ADMIN_NOTIFICATION_EMAIL, else the contact email saved in the admin
 * panel, else the seeded business email. Lower-cased so providers treat it consistently.
 */
export async function teamInbox(): Promise<string | null> {
  if (env.adminEmail) return env.adminEmail.trim().toLowerCase();
  try {
    const db = createServiceClient();
    const { data } = db ? await db.from("site_settings").select("contact_email").limit(1).maybeSingle() : { data: null };
    const saved = (data as { contact_email?: string | null } | null)?.contact_email;
    return (saved || seedContent.contactEmail || "").trim().toLowerCase() || null;
  } catch {
    return seedContent.contactEmail?.toLowerCase() ?? null;
  }
}

export interface SendResult { sent: boolean; reason?: string }

type EmailOptions = { to: string | string[]; subject: string; html: string; replyTo?: string; attachments?: { filename: string; content: string }[] };

// Resend allows only a couple of requests per second, so the client and team copies of one booking
// sent together could see one rejected. Sends are queued one after another and retried when limited.
let queue: Promise<unknown> = Promise.resolve();
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function sendEmail(options: EmailOptions): Promise<SendResult> {
  const run = queue.then(() => deliver(options));
  queue = run.then(() => wait(600), () => wait(600));
  return run;
}

async function deliver(options: EmailOptions): Promise<SendResult> {
  if (!integrations.resend) return { sent: false, reason: "Resend is not configured" };
  const resend = new Resend(env.resendKey);
  // Client replies go to the team inbox unless a caller says otherwise.
  const replyTo = options.replyTo ?? (await teamInbox()) ?? undefined;
  let reason = "Unknown email error";
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const { error } = await resend.emails.send({ from: env.resendFrom!, to: options.to, subject: options.subject, html: options.html, replyTo, attachments: options.attachments });
      if (!error) return { sent: true };
      reason = error.message;
      const limited = /rate|too many/i.test(`${error.name} ${error.message}`);
      console.error(`[email] not sent (attempt ${attempt}) to ${String(options.to)}:`, error.name, error.message);
      if (!limited) break;
    } catch (e) {
      reason = e instanceof Error ? e.message : reason;
      console.error(`[email] not sent (attempt ${attempt}):`, e);
    }
    await wait(1100 * attempt);
  }
  return { sent: false, reason };
}
