const nodemailer = require('nodemailer');
const prisma = require('../utils/prisma');

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: parseInt(process.env.EMAIL_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const replaceVars = (template, vars) => {
  let result = template;
  Object.entries(vars).forEach(([key, value]) => {
    result = result.replaceAll(`{{${key}}}`, value || '');
  });
  return result;
};

const sendEmail = async (type, to, vars) => {
  try {
    const template = await prisma.emailTemplate.findUnique({ where: { type } });
    if (!template || !template.isActive) return;

    const subject = replaceVars(template.subject, vars);
    const html = replaceVars(template.body, vars);

    await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to,
      subject,
      html,
    });

    console.log(`📧 Email [${type}] enviado a ${to}`);
  } catch (error) {
    console.error(`❌ Error enviando email [${type}]:`, error.message);
  }
};

const sendReservationConfirmation = async (user, reservation, schedule) => {
  await sendEmail('RESERVATION_CONFIRMATION', user.email, {
    userName: user.name,
    date: new Date(reservation.date).toLocaleDateString('es-CR', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    }),
    scheduleLabel: `${schedule.label} (${schedule.startTime} - ${schedule.endTime})`,
  });
};

const sendReservationCancellation = async (user, reservation, schedule) => {
  await sendEmail('RESERVATION_CANCELLATION', user.email, {
    userName: user.name,
    date: new Date(reservation.date).toLocaleDateString('es-CR', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    }),
    scheduleLabel: `${schedule.label} (${schedule.startTime} - ${schedule.endTime})`,
  });
};

const sendSubscriptionExpiry = async (user, subscription, plan, daysLeft) => {
  await sendEmail('SUBSCRIPTION_EXPIRY', user.email, {
    userName: user.name,
    planName: plan.name,
    endDate: new Date(subscription.endDate).toLocaleDateString('es-CR'),
    daysLeft: daysLeft.toString(),
    frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  });
};

const sendReservationReminder = async (user, reservation, schedule) => {
  await sendEmail('RESERVATION_REMINDER', user.email, {
    userName: user.name,
    date: new Date(reservation.date).toLocaleDateString('es-CR', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    }),
    scheduleLabel: `${schedule.label} (${schedule.startTime} - ${schedule.endTime})`,
  });
};

module.exports = {
  sendReservationConfirmation,
  sendReservationCancellation,
  sendSubscriptionExpiry,
  sendReservationReminder,
};
