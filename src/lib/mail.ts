import "server-only";
import nodemailer from "nodemailer";
import { SITE_NAME, SITE_URL } from "@/lib/env";

const port = Number(process.env.SMTP_PORT || 465);
const transport =
  process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
    ? nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: port === 465,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      })
    : null;

const FROM = process.env.MAIL_FROM || `${SITE_NAME} <${process.env.SMTP_USER ?? ""}>`;

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

type Attachment = { filename: string; content: Buffer; contentType: string };

export async function sendMail(to: string, subject: string, html: string, text: string, attachments?: Attachment[]) {
  if (!transport) {
    console.warn("SMTP is not configured; skipped email:", subject);
    return false;
  }
  await transport.sendMail({ from: FROM, to, subject, html, text, attachments });
  return true;
}

export function sendApprovedEmail(to: string, name: string) {
  const link = `${SITE_URL}/login`;
  const n = esc(name || "Reporter");
  const subject = `તમારું રિપોર્ટર એકાઉન્ટ મંજૂર થયું / Your reporter account is approved – ${SITE_NAME}`;
  const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:24px;color:#1a1a1a">
  <h2 style="color:#0b3d91;margin:0 0 16px">${esc(SITE_NAME)}</h2>
  <p>નમસ્તે ${n},</p>
  <p>અભિનંદન! તમારું રિપોર્ટર એકાઉન્ટ મંજૂર થઈ ગયું છે. હવે તમે લોગિન કરીને સમાચાર લખી અને પ્રકાશિત કરી શકો છો.</p>
  <hr style="border:none;border-top:1px solid #ddd;margin:20px 0">
  <p>Hello ${n},</p>
  <p>Congratulations! Your reporter account has been approved. You can now log in and write and publish news.</p>
  <p style="margin:24px 0"><a href="${link}" style="background:#0b3d91;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:bold">લોગિન કરો / Log in</a></p>
  <p style="font-size:12px;color:#666">${link}</p>
</div>`;
  const text = `નમસ્તે ${name},\nતમારું રિપોર્ટર એકાઉન્ટ મંજૂર થઈ ગયું છે.\n\nHello ${name},\nYour reporter account has been approved. Log in: ${link}\n\n${SITE_NAME}`;
  return sendMail(to, subject, html, text);
}

export function sendIdCardEmail(to: string, name: string, card: Attachment) {
  const link = `${SITE_URL}/account#id-card`;
  const n = esc(name || "Reporter");
  const subject = `તમારું પ્રેસ ID કાર્ડ તૈયાર છે / Your press ID card is ready – ${SITE_NAME}`;
  const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:24px;color:#1a1a1a">
  <h2 style="color:#0b3d91;margin:0 0 16px">${esc(SITE_NAME)}</h2>
  <p>નમસ્તે ${n},</p>
  <p>તમારું પ્રેસ ID કાર્ડ તૈયાર છે. કાર્ડ આ ઇમેઇલ સાથે જોડેલું છે, અને તમે તમારા એકાઉન્ટમાંથી પણ ગમે ત્યારે ડાઉનલોડ કરી શકો છો.</p>
  <hr style="border:none;border-top:1px solid #ddd;margin:20px 0">
  <p>Hello ${n},</p>
  <p>Your press ID card is ready. It is attached to this email, and you can also download it from your account at any time.</p>
  <p style="margin:24px 0"><a href="${link}" style="background:#0b3d91;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:bold">એકાઉન્ટ ખોલો / Open my account</a></p>
  <p style="font-size:12px;color:#666">${link}</p>
</div>`;
  const text = `નમસ્તે ${name},\nતમારું પ્રેસ ID કાર્ડ તૈયાર છે (સાથે જોડેલું છે).\n\nHello ${name},\nYour press ID card is ready and attached. You can also download it here: ${link}\n\n${SITE_NAME}`;
  return sendMail(to, subject, html, text, [card]);
}
