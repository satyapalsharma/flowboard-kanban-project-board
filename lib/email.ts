import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";

/**
 * Options accepted by the sendEmail helper.
 */
export interface EmailOptions {
  /** Recipient email address(es). */
  to: string | string[];
  /** Email subject line. */
  subject: string;
  /** HTML body of the email. */
  html: string;
}

let transporter: Transporter | null = null;

/**
 * Lazily creates and caches a nodemailer transporter based on environment
 * variables. Supports SMTP via SMTP_HOST/SMTP_PORT/SMTP_USER/SMTP_PASS.
 */
function getTransporter(): Transporter {
  if (transporter) {
    return transporter;
  }

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  return transporter;
}

/**
 * Sends an HTML email using the configured SMTP transport.
 */
export async function sendEmail(options: EmailOptions): Promise<void> {
  const from = process.env.EMAIL_FROM ?? "Team Digest <digest@example.com>";
  await getTransporter().sendMail({
    from,
    to: options.to,
    subject: options.subject,
    html: options.html,
  });
}
