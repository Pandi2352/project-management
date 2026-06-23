import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

/**
 * Sends transactional email via SMTP (configured through SMTP_* env vars).
 * If SMTP isn't configured, it falls back to logging the link to the console
 * so local development still works without a mail server.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: Transporter | null = null;
  private transporterReady = false;

  constructor(private readonly config: ConfigService) {}

  private frontendUrl(): string {
    return (
      this.config.get<string>('APP_FRONTEND_URL') ?? 'http://localhost:7000'
    ).replace(/\/$/, '');
  }

  buildInviteUrl(token: string): string {
    return `${this.frontendUrl()}/accept-invite?token=${token}`;
  }

  buildResetUrl(token: string): string {
    return `${this.frontendUrl()}/reset-password?token=${token}`;
  }

  /** Lazily build (and cache) the SMTP transporter from env. */
  private getTransporter(): Transporter | null {
    if (this.transporterReady) return this.transporter;
    this.transporterReady = true;

    const host = this.config.get<string>('SMTP_HOST');
    const user = this.config.get<string>('SMTP_USER');
    const pass = this.config.get<string>('SMTP_PASS');
    if (!host || !user || !pass) {
      this.logger.warn(
        'SMTP not fully configured (SMTP_HOST/SMTP_USER/SMTP_PASS) — emails will be logged, not sent.',
      );
      return null;
    }

    const port = Number(this.config.get<string>('SMTP_PORT') ?? 587);
    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465, // 465 = implicit TLS; 587 = STARTTLS
      auth: { user, pass },
    });
    return this.transporter;
  }

  private from(): string {
    return (
      this.config.get<string>('SMTP_FROM') ??
      this.config.get<string>('SMTP_USER') ??
      'noreply@sprintiq.app'
    );
  }

  private async send(
    to: string,
    subject: string,
    html: string,
    fallbackLog: string,
  ): Promise<void> {
    const transporter = this.getTransporter();
    if (!transporter) {
      this.logger.log(fallbackLog);
      return;
    }
    try {
      await transporter.sendMail({ from: this.from(), to, subject, html });
      this.logger.log(`Email sent to ${to}: "${subject}"`);
    } catch (err) {
      // Don't fail the request if email delivery fails — log and continue.
      this.logger.error(
        `Failed to send email to ${to}: ${(err as Error).message}`,
      );
      this.logger.log(fallbackLog);
    }
  }

  async sendInvite(email: string, role: string, token: string): Promise<string> {
    const url = this.buildInviteUrl(token);
    const html = `
      <div style="font-family:system-ui,sans-serif;max-width:480px;margin:auto">
        <h2 style="color:#4f46e5">You're invited to SprintIQ</h2>
        <p>You've been invited to join as <b>${role}</b>. Click below to set your password and get started.</p>
        <p style="margin:24px 0">
          <a href="${url}" style="background:#4f46e5;color:#fff;padding:12px 20px;border-radius:6px;text-decoration:none;font-weight:600">Accept invite</a>
        </p>
        <p style="color:#64748b;font-size:13px">Or paste this link into your browser:<br>${url}</p>
        <p style="color:#94a3b8;font-size:12px">This invite expires in 72 hours.</p>
      </div>`;
    const fallback =
      `\n──────── INVITE EMAIL (dev) ────────\n` +
      `To:    ${email}\nRole:  ${role}\nLink:  ${url}\n` +
      `────────────────────────────────────`;
    await this.send(email, "You're invited to SprintIQ", html, fallback);
    return url;
  }

  /** Generic in-product notification email (assignment, mention, project, etc.). */
  async sendNotification(
    to: string,
    subject: string,
    message: string,
    link?: string,
  ): Promise<void> {
    const url = link ? `${this.frontendUrl()}${link.startsWith('/') ? link : `/${link}`}` : '';
    const cta = url
      ? `<p style="margin:24px 0">
           <a href="${url}" style="background:#4f46e5;color:#fff;padding:12px 20px;border-radius:6px;text-decoration:none;font-weight:600">View in SprintIQ</a>
         </p>`
      : '';
    const html = `
      <div style="font-family:system-ui,sans-serif;max-width:480px;margin:auto">
        <h2 style="color:#4f46e5;font-size:18px">${subject}</h2>
        <p style="color:#334155;line-height:1.6">${message}</p>
        ${cta}
        <p style="color:#94a3b8;font-size:12px;border-top:1px solid #e2e8f0;padding-top:12px;margin-top:24px">
          You're receiving this because of your SprintIQ notification settings. Manage them under Settings → Notifications.
        </p>
      </div>`;
    const fallback =
      `\n──────── NOTIFICATION EMAIL (dev) ────────\n` +
      `To:      ${to}\nSubject: ${subject}\nMessage: ${message}\n${url ? `Link:    ${url}\n` : ''}` +
      `──────────────────────────────────────────`;
    await this.send(to, subject, html, fallback);
  }

  async sendPasswordReset(email: string, token: string): Promise<string> {
    const url = this.buildResetUrl(token);
    const html = `
      <div style="font-family:system-ui,sans-serif;max-width:480px;margin:auto">
        <h2 style="color:#4f46e5">Reset your password</h2>
        <p>We received a request to reset your SprintIQ password. Click below to choose a new one.</p>
        <p style="margin:24px 0">
          <a href="${url}" style="background:#4f46e5;color:#fff;padding:12px 20px;border-radius:6px;text-decoration:none;font-weight:600">Reset password</a>
        </p>
        <p style="color:#64748b;font-size:13px">Or paste this link into your browser:<br>${url}</p>
        <p style="color:#94a3b8;font-size:12px">This link expires in 1 hour. If you didn't request this, ignore this email.</p>
      </div>`;
    const fallback =
      `\n──────── PASSWORD RESET (dev) ────────\n` +
      `To:    ${email}\nLink:  ${url}\n` +
      `──────────────────────────────────────`;
    await this.send(email, 'Reset your SprintIQ password', html, fallback);
    return url;
  }
}
