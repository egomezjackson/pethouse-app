import nodemailer from "nodemailer";
import { appUrl, BUSINESS_NAME } from "@/lib/config";

/**
 * Sends email from Bruno's Gmail. Needs two Vercel environment variables:
 *   GMAIL_USER          e.g. brunofgjj@gmail.com
 *   GMAIL_APP_PASSWORD  a Gmail "app password" (Google Account → Security → App passwords)
 * Without them the app still works; emails are just skipped.
 */
export async function sendEmail(opts: { to?: string | string[]; bcc?: string[]; subject: string; html: string }) {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");
  const hasRecipients = (opts.to && opts.to.length) || (opts.bcc && opts.bcc.length);
  if (!hasRecipients) return { skipped: true };
  if (!user || !pass) {
    console.log("[email skipped: Gmail not set up]", opts.subject);
    return { skipped: true };
  }
  try {
    const transport = nodemailer.createTransport({ service: "gmail", auth: { user, pass } });
    await transport.sendMail({
      from: `${BUSINESS_NAME} <${user}>`,
      to: opts.to ?? user,
      bcc: opts.bcc,
      subject: opts.subject,
      html: opts.html,
    });
    return { sent: true };
  } catch (err) {
    console.error("[email failed]", err);
    return { failed: true };
  }
}

function esc(s: string) {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
}

/** Branded email layout. `rows` are label/value pairs shown as a small table. */
export function emailHtml(opts: {
  title: string;
  intro?: string;
  rows?: [string, string | null | undefined][];
  cta?: { text: string; path: string };
  footer?: string;
}) {
  const rows = (opts.rows ?? [])
    .filter(([, v]) => v)
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 12px 6px 0;color:#5b6b7a;font-size:14px;white-space:nowrap;vertical-align:top">${esc(k)}</td><td style="padding:6px 0;color:#00243E;font-size:15px;font-weight:600">${esc(String(v))}</td></tr>`,
    )
    .join("");
  const cta = opts.cta
    ? `<p style="margin:24px 0 8px"><a href="${appUrl()}${opts.cta.path}" style="background:#FFB300;color:#00243E;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:999px;display:inline-block">${esc(opts.cta.text)}</a></p>`
    : "";
  return `<!doctype html><html><body style="margin:0;background:#EAF4FF;font-family:Arial,Helvetica,sans-serif">
  <div style="max-width:560px;margin:0 auto;padding:24px 16px">
    <div style="background:#0088FF;border-radius:20px 20px 0 0;padding:18px 24px;color:#fff;font-size:20px;font-weight:800">🐾 ${BUSINESS_NAME}</div>
    <div style="background:#fff;border-radius:0 0 20px 20px;padding:24px">
      <h1 style="margin:0 0 8px;font-size:22px;color:#00243E">${esc(opts.title)}</h1>
      ${opts.intro ? `<p style="margin:0 0 16px;color:#33475b;font-size:15px;line-height:1.5">${esc(opts.intro)}</p>` : ""}
      ${rows ? `<table style="border-collapse:collapse">${rows}</table>` : ""}
      ${cta}
      ${opts.footer ? `<p style="margin:16px 0 0;color:#7a8a99;font-size:13px">${esc(opts.footer)}</p>` : ""}
    </div>
  </div></body></html>`;
}
