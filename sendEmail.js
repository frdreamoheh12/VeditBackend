const nodemailer = require('nodemailer');

let transporter = null;
function getTransporter() {
  if (transporter) return transporter;
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER) return null;
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  return transporter;
}

/**
 * Sends an application confirmation email. No-ops quietly if SMTP isn't configured,
 * so applications still succeed in local/dev setups without email set up.
 */
async function sendConfirmationEmail({ to, name, applicationId, type }) {
  const t = getTransporter();
  if (!t) {
    console.warn('[sendEmail] SMTP not configured — skipping confirmation email.');
    return;
  }
  try {
    await t.sendMail({
      from: process.env.MAIL_FROM || 'Vedit <Veditofficial0@gmail.com>',
      to,
      subject: `We received your ${type} — ${applicationId}`,
      html: `
        <div style="font-family:sans-serif; background:#08060f; color:#ede9fe; padding:32px; border-radius:12px;">
          <h2 style="color:#a855f7;">Thanks, ${name}!</h2>
          <p>We received your <strong>${type}</strong>. Your Application ID is:</p>
          <p style="font-family:monospace; font-size:20px; color:#e879f9;">${applicationId}</p>
          <p>You can check its status anytime on our Application Status page — no login required.</p>
          <p style="color:#a99cc7; font-size:12px; margin-top:24px;">— Vedit: Video Editors</p>
        </div>`,
    });
  } catch (err) {
    console.error('[sendEmail] Failed to send confirmation email:', err.message);
  }
}

module.exports = { sendConfirmationEmail };
