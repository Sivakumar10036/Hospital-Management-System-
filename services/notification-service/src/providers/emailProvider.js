const nodemailer = require('nodemailer');
const config = require('../config/env');

let transporter = null;

const getTransporter = () => {
  if (transporter) {
    return transporter;
  }

  if (config.email.provider === 'smtp' && config.email.host) {
    transporter = nodemailer.createTransport({
      host: config.email.host,
      port: config.email.port,
      secure: config.email.secure,
      auth: config.email.user
        ? {
            user: config.email.user,
            pass: config.email.pass,
          }
        : undefined,
    });
  } else {
    transporter = nodemailer.createTransport({
      jsonTransport: true,
    });
  }

  return transporter;
};

/**
 * Sends an email using the configured provider (SMTP or JSON mock transport).
 * @param {{ to: string, subject: string, text: string, html?: string }} options
 */
const sendEmail = async ({ to, subject, text, html }) => {
  if (!to) {
    return { delivered: false, reason: 'No recipient email provided' };
  }

  const mailOptions = {
    from: config.email.from,
    to,
    subject,
    text,
    html: html || `<p>${text}</p>`,
  };

  const info = await getTransporter().sendMail(mailOptions);
  return {
    delivered: true,
    provider: config.email.provider,
    messageId: info.messageId,
  };
};

module.exports = {
  sendEmail,
};
