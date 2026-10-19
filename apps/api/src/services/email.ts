import { Resend } from "resend";
import { config } from "../config";

let client: Resend | null = null;

function getClient() {
  if (!config.resendApiKey) {
    throw new Error("RESEND_API_KEY is not configured");
  }
  if (!client) client = new Resend(config.resendApiKey);
  return client;
}

export async function sendEmail(opts: { to: string; subject: string; html: string; text: string }) {
  const resend = getClient();
  const { data, error } = await resend.emails.send({
    from: config.resendFrom,
    to: opts.to,
    subject: opts.subject,
    html: opts.html,
    text: opts.text,
  });
  if (error) {
    throw new Error(error.message || "Failed to send email");
  }
  return data;
}

export async function sendPasswordResetEmail(to: string, fullName: string, resetUrl: string) {
  const subject = "Reset your AMS password";
  const text = `Hi ${fullName},\n\nWe received a request to reset your AMS password.\nOpen this link within 1 hour:\n${resetUrl}\n\nIf you did not request this, you can ignore this email.`;
  const html = `
    <p>Hi ${fullName},</p>
    <p>We received a request to reset your AMS password.</p>
    <p><a href="${resetUrl}">Reset your password</a></p>
    <p>This link expires in 1 hour. If you did not request this, you can ignore this email.</p>
  `;
  return sendEmail({ to, subject, html, text });
}
