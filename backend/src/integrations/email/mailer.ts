import nodemailer from 'nodemailer';

const smtpHost = process.env.SMTP_HOST?.trim();
const smtpPort = Number(process.env.SMTP_PORT || 587);

const transporter = smtpHost
  ? nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    })
  : null;

export const appUrl = () => (process.env.APP_URL || 'http://localhost:3000').replace(/\/+$/, '');

export async function sendMail(mail: { to: string; subject: string; text: string }): Promise<void> {
  if (!transporter) {
    // SMTP set nahi hai: sirf development mein mail ka text logs mein dikhao
    if (process.env.NODE_ENV === 'production') {
      console.warn('SMTP is not configured: email was not sent.');
    } else {
      console.log(`[mail not sent: SMTP not configured]\nTo: ${mail.to}\nSubject: ${mail.subject}\n\n${mail.text}\n`);
    }
    return;
  }
  await transporter.sendMail({
    from: process.env.MAIL_FROM || 'Postwells <no-reply@localhost>',
    to: mail.to,
    subject: mail.subject,
    text: mail.text,
  });
}
