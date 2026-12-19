const nodemailer = require('nodemailer');

let cachedTransporter = null;
let cachedConfigKey = '';

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const isConfigured = () =>
  Boolean(process.env.EMAIL_USER && process.env.EMAIL_PASS);

const getFromAddress = () =>
  process.env.EMAIL_FROM || `"MahaFort Guide" <${process.env.EMAIL_USER}>`;

const getTransporter = () => {
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;
  const host = process.env.SMTP_HOST || '';
  const port = Number(process.env.SMTP_PORT || 0);
  const secure = process.env.SMTP_SECURE === 'true';

  const configKey = JSON.stringify({ user, pass, host, port, secure });
  if (cachedTransporter && cachedConfigKey === configKey) {
    return cachedTransporter;
  }

  const options = host
    ? {
        host,
        port: port || (secure ? 465 : 587),
        secure,
        auth: { user, pass },
      }
    : {
        service: 'gmail',
        auth: { user, pass },
      };

  cachedTransporter = nodemailer.createTransport({
    ...options,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
  cachedConfigKey = configKey;
  return cachedTransporter;
};

const sendPasswordResetEmail = async ({ to, username, resetUrl }) => {
  if (!isConfigured()) {
    throw new Error('Email service is not configured');
  }

  const safeName = escapeHtml(username || 'Warrior');
  const safeUrl = escapeHtml(resetUrl);

  const text = [
    `Hello ${username || 'Warrior'},`,
    '',
    'We received a request to reset your MahaFort Guide password.',
    `Open this link within 15 minutes to choose a new password:`,
    resetUrl,
    '',
    'If you did not request this, you can safely ignore this email — your password will not change.',
    '',
    'Jai Shivaji!',
    'MahaFort Guide',
  ].join('\n');

  const html = `
  <div style="font-family:system-ui,-apple-system,sans-serif;background:#0d0e10;color:#f6efe6;padding:32px 16px;">
    <div style="max-width:520px;margin:0 auto;background:#191614;border:1px solid #4a3928;border-radius:16px;overflow:hidden;">
      <div style="background:linear-gradient(90deg,#ff9933,#e65c00);padding:20px 24px;">
        <h1 style="margin:0;color:#0d0e10;font-size:20px;letter-spacing:0.06em;text-transform:uppercase;">MahaFort Guide</h1>
        <p style="margin:4px 0 0;color:#2c1806;font-size:12px;font-weight:700;">Password Reset Request</p>
      </div>
      <div style="padding:24px;line-height:1.55;font-size:14px;">
        <p style="margin:0 0 12px;">Hello <strong>${safeName}</strong>,</p>
        <p style="margin:0 0 20px;color:#d6cdc2;">We received a request to reset your secret code (password). Click the button below within <strong>15 minutes</strong> to set a new password:</p>
        <p style="margin:0 0 22px;text-align:center;">
          <a href="${safeUrl}" style="display:inline-block;padding:12px 24px;background:#ff9933;color:#0d0e10;font-weight:800;text-decoration:none;border-radius:10px;letter-spacing:0.03em;">Reset Password</a>
        </p>
        <p style="margin:0 0 12px;color:#b8afa3;font-size:12px;">Or copy and paste this link into your browser:</p>
        <p style="margin:0 0 18px;word-break:break-all;font-size:12px;color:#ffb563;">${safeUrl}</p>
        <p style="margin:0;color:#9ca3af;font-size:12px;">If you did not request a password reset, you can safely ignore this email. This link expires automatically in 15 minutes and can only be used once.</p>
      </div>
    </div>
  </div>`;

  return getTransporter().sendMail({
    from: getFromAddress(),
    to,
    subject: 'Reset your MahaFort Guide password',
    text,
    html,
  });
};

const sendGoogleAccountNoticeEmail = async ({ to, username }) => {
  if (!isConfigured()) {
    throw new Error('Email service is not configured');
  }

  const safeName = escapeHtml(username || 'Warrior');
  const loginUrl = `${(process.env.FRONTEND_URL || 'http://localhost:3000').replace(/\/+$/, '')}/login`;
  const safeLoginUrl = escapeHtml(loginUrl);

  const text = [
    `Hello ${username || 'Warrior'},`,
    '',
    'A password reset was requested for your MahaFort Guide account, but this account uses Google Sign-In.',
    `Please continue with Google on the login page: ${loginUrl}`,
    '',
    'If you did not make this request, you can safely ignore this email.',
  ].join('\n');

  const html = `
  <div style="font-family:system-ui,-apple-system,sans-serif;background:#0d0e10;color:#f6efe6;padding:32px 16px;">
    <div style="max-width:520px;margin:0 auto;background:#191614;border:1px solid #4a3928;border-radius:16px;padding:24px;line-height:1.55;font-size:14px;">
      <h1 style="margin:0 0 12px;color:#ff9933;font-size:18px;">MahaFort Guide</h1>
      <p style="margin:0 0 12px;">Hello <strong>${safeName}</strong>,</p>
      <p style="margin:0 0 18px;color:#d6cdc2;">A password reset was requested for your email, but your account signs in with <strong>Google Sign-In</strong> (no separate password is set).</p>
      <p style="margin:0 0 18px;text-align:center;">
        <a href="${safeLoginUrl}" style="display:inline-block;padding:11px 22px;background:#ff9933;color:#0d0e10;font-weight:800;text-decoration:none;border-radius:10px;">Go to Login</a>
      </p>
      <p style="margin:0;color:#9ca3af;font-size:12px;">If you did not request this, you can safely ignore this email.</p>
    </div>
  </div>`;

  return getTransporter().sendMail({
    from: getFromAddress(),
    to,
    subject: 'Sign in to MahaFort Guide with Google',
    text,
    html,
  });
};

module.exports = {
  isConfigured,
  sendPasswordResetEmail,
  sendGoogleAccountNoticeEmail,
};
