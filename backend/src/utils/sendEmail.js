const nodemailer = require("nodemailer");

let transporter;

function getTransporter() {
  if (transporter) return transporter;

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  return transporter;
}

/**
 * @param {Object} opts
 * @param {string} opts.to
 * @param {string} opts.subject
 * @param {string} opts.html
 * @param {string} [opts.text]
 */
async function sendEmail({ to, subject, html, text }) {
  const mailer = getTransporter();

  await mailer.sendMail({
    from: process.env.MAIL_FROM || "Pizza Place <no-reply@pizzaplace.test>",
    to,
    subject,
    text: text || html.replace(/<[^>]+>/g, " "),
    html,
  });
}

module.exports = sendEmail;
