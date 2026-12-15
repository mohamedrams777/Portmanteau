const nodemailer = require('nodemailer');
const env = require('../config/env');

let cachedTransporter = null;

function isSmtpConfigured() {
  return Boolean(
    env.email.smtpUrl || (env.email.smtpHost && env.email.smtpUser && env.email.smtpPass)
  );
}

function isEmailConfigured() {
  return Boolean(env.email.resendApiKey || isSmtpConfigured());
}

function getTransporter() {
  if (cachedTransporter) return cachedTransporter;

  if (env.email.smtpUrl) {
    cachedTransporter = nodemailer.createTransport(env.email.smtpUrl);
    return cachedTransporter;
  }

  cachedTransporter = nodemailer.createTransport({
    host: env.email.smtpHost,
    port: env.email.smtpPort,
    secure: env.email.smtpSecure || env.email.smtpPort === 465,
    auth: {
      user: env.email.smtpUser,
      pass: env.email.smtpPass
    }
  });
  return cachedTransporter;
}

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function sendViaResend({ to, subject, text, html }) {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.email.resendApiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from: env.email.from,
      to: [to],
      subject,
      text,
      html
    })
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`Resend API error (${response.status}): ${body || response.statusText}`);
  }

  return { sent: true, provider: 'resend' };
}

async function sendMail({ to, subject, text, html }) {
  if (!isEmailConfigured()) {
    return { sent: false, configured: false };
  }

  if (env.email.resendApiKey) {
    return sendViaResend({ to, subject, text, html });
  }

  const transporter = getTransporter();
  await transporter.sendMail({
    from: env.email.from,
    to,
    subject,
    text,
    html
  });

  return { sent: true, provider: 'smtp' };
}

async function sendPasswordResetEmail({ to, fullName, resetToken }) {
  const safeName = escapeHtml(fullName || 'there');
  const clientBase = (env.clientUrl || 'http://localhost:4200').replace(/\/+$/, '');
  const resetUrl = `${clientBase}/auth/forgot-password?token=${encodeURIComponent(resetToken)}`;

  const subject = 'Reset your Portmanteau password';
  const text = [
    `Hi ${fullName || 'there'},`,
    '',
    'We received a request to reset your Portmanteau account password.',
    '',
    `Your password reset token (valid for 1 hour):`,
    resetToken,
    '',
    `You can also reset your password on the web here:`,
    resetUrl,
    '',
    'If you did not request a password reset, you can safely ignore this email.'
  ].join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #1e293b; line-height: 1.6;">
      <h2 style="color: #4f46e5; margin-bottom: 8px;">Reset your Portmanteau password</h2>
      <p>Hi ${safeName},</p>
      <p>We received a request to reset your Portmanteau account password. Use the token below in the app (valid for 1 hour):</p>
      <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 14px; margin: 16px 0; font-family: monospace; font-size: 14px; word-break: break-all;">
        ${escapeHtml(resetToken)}
      </div>
      <p>Or click the button below to reset it on the web:</p>
      <p style="margin: 20px 0;">
        <a href="${escapeHtml(resetUrl)}" style="background: #4f46e5; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 8px; font-weight: bold; display: inline-block;">
          Reset Password
        </a>
      </p>
      <p style="font-size: 12px; color: #64748b;">If you did not request a password reset, you can safely ignore this email.</p>
    </div>
  `;

  return sendMail({ to, subject, text, html });
}

async function sendVerificationEmail({ to, fullName, verificationToken }) {
  const safeName = escapeHtml(fullName || 'there');
  const subject = 'Verify your Portmanteau email address';
  const text = [
    `Hi ${fullName || 'there'},`,
    '',
    'Welcome to Portmanteau! Use this verification token in Settings to verify your email address:',
    verificationToken
  ].join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #1e293b; line-height: 1.6;">
      <h2 style="color: #4f46e5; margin-bottom: 8px;">Verify your email address</h2>
      <p>Hi ${safeName},</p>
      <p>Welcome to Portmanteau! Enter the verification token below in Settings to verify your email:</p>
      <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 14px; margin: 16px 0; font-family: monospace; font-size: 14px; word-break: break-all;">
        ${escapeHtml(verificationToken)}
      </div>
    </div>
  `;

  return sendMail({ to, subject, text, html });
}

module.exports = {
  isEmailConfigured,
  sendMail,
  sendPasswordResetEmail,
  sendVerificationEmail
};
