import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

const transporter = env.SMTP_HOST
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
    })
  : null;

export async function sendMail(opts: { to: string; subject: string; html: string; text?: string }) {
  try {
    if (!transporter) {
      console.log(`[MAIL DEV] To: ${opts.to} | Subject: ${opts.subject}\n${opts.text ?? opts.html}`);
      return;
    }
    await transporter.sendMail({
      from: env.SMTP_FROM,
      to: opts.to,
      subject: opts.subject,
      html: opts.html,
      text: opts.text,
    });
  } catch (err) {
    console.error('[MAIL ERROR]', err);
  }
}
