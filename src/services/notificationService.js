const nodemailer = require('nodemailer');
const { SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, MAIL_FROM } = require('../config/environment');

let transporter;
if (SMTP_HOST && SMTP_USER && SMTP_PASS) {
  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT || 587,
    secure: SMTP_SECURE || false,
    auth: { user: SMTP_USER, pass: SMTP_PASS }
  });
}

const sendEmail = async (to, subject, html, text) => {
  if (!transporter) return false;
  const info = await transporter.sendMail({ from: MAIL_FROM, to, subject, html, text });
  return !!info.messageId;
};

const welcomeEmailHtml = (shop, user) => {
  return `<div style="font-family:Arial,sans-serif"><h2>Welcome to ${shop.name}</h2><p>Hi ${user.name}, your store is ready.</p><p>Login with your phone to get started.</p></div>`;
};

const otpEmailHtml = (shop, code) => {
  return `<div style="font-family:Arial,sans-serif"><h3>${shop.name} OTP</h3><p>Your one-time passcode is <b>${code}</b>. It expires in 10 minutes.</p></div>`;
};

const orderEmailHtml = (shop, order, customer, status) => {
  return `<div style="font-family:Arial,sans-serif"><h3>${shop.name} Order ${order.orderNumber}</h3><p>Dear ${customer.name}, your order status is <b>${status}</b>.</p></div>`;
};

const paymentReceiptHtml = (shop, order, payment, link) => {
  return `<div style="font-family:Arial,sans-serif"><h3>Payment Receipt</h3><p>Amount: ${payment.amount}</p><p>Order: ${order.orderNumber}</p><p><a href="${link}">Download Invoice PDF</a></p></div>`;
};

module.exports = { sendEmail, welcomeEmailHtml, otpEmailHtml, orderEmailHtml, paymentReceiptHtml };

