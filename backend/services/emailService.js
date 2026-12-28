const nodemailer = require('nodemailer');
const env = require('../config/env');

let transporter = null;

const isSmtpConfigured = () => Boolean(env.smtp.host && env.smtp.user && env.smtp.pass);

const getTransporter = () => {
  if (!isSmtpConfigured()) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
    });
  }
  return transporter;
};

const sendEmail = async ({ to, subject, html, text }) => {
  const client = getTransporter();
  if (!client) {
    if (env.nodeEnv !== 'production') {
      console.log(`[Email Service Disabled - Dev Preview] To: ${to} | Subject: ${subject}`);
      if (text) console.log(text);
    }
    return { sent: false, reason: 'SMTP not configured' };
  }

  const info = await client.sendMail({
    from: env.smtp.from,
    to,
    subject,
    text,
    html,
  });

  return { sent: true, messageId: info.messageId };
};

module.exports = { sendEmail, isSmtpConfigured };
