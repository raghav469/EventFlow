const nodemailer = require('nodemailer');

async function sendRegistrationEmail({
  to,
  participantName,
  eventTitle,
  eventDate,
  eventTime,
  venue,
  ticketCategoryName,
  registrationCode,
}) {
  const subject = `Registration Confirmed: ${eventTitle} (${registrationCode})`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
      <h2 style="color: #4f46e5; margin-top: 0;">You're registered for ${eventTitle}!</h2>
      <p>Hi ${participantName || 'Participant'},</p>
      <p>Your free registration has been confirmed. Keep your registration ID handy for check-in:</p>
      <div style="background: #f9fafb; padding: 16px; border-radius: 8px; margin: 16px 0;">
        <p style="margin: 4px 0;"><strong>Registration ID:</strong> ${registrationCode}</p>
        <p style="margin: 4px 0;"><strong>Ticket Category:</strong> ${ticketCategoryName}</p>
        <p style="margin: 4px 0;"><strong>Date & Time:</strong> ${eventDate} · ${eventTime}</p>
        <p style="margin: 4px 0;"><strong>Venue:</strong> ${venue}</p>
      </div>
      <p style="color: #6b7280; font-size: 13px;">Sent via EventFlow</p>
    </div>
  `;

  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.log(`[Email Sandbox] Would send to ${to}: ${subject}`);
    return { mocked: true };
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: process.env.SMTP_FROM || 'EventFlow <noreply@eventflow.local>',
    to,
    subject,
    html,
  });

  return { mocked: false };
}

module.exports = { sendRegistrationEmail };
