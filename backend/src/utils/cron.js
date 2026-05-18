const cron = require('node-cron');
const prisma = require('./prisma');
const {
  sendSubscriptionExpiry,
  sendReservationReminder,
} = require('../services/email.service');

const startCronJobs = () => {
  // Every day at 8:00 AM - check expiring subscriptions (3 days before)
  cron.schedule('0 8 * * *', async () => {
    console.log('🔄 Checking expiring subscriptions...');
    try {
      const threeDaysFromNow = new Date();
      threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);

      const expiringSubscriptions = await prisma.subscription.findMany({
        where: {
          status: 'ACTIVE',
          endDate: {
            lte: threeDaysFromNow,
            gte: new Date(),
          },
        },
        include: { user: true, plan: true },
      });

      for (const sub of expiringSubscriptions) {
        const daysLeft = Math.ceil((new Date(sub.endDate) - new Date()) / (1000 * 60 * 60 * 24));
        await sendSubscriptionExpiry(sub.user, sub, sub.plan, daysLeft);
      }

      // Auto-expire subscriptions past end date
      await prisma.subscription.updateMany({
        where: {
          status: 'ACTIVE',
          endDate: { lt: new Date() },
        },
        data: { status: 'EXPIRED' },
      });
    } catch (error) {
      console.error('❌ Cron subscription error:', error);
    }
  });

  // Every day at 7:00 PM - send reminders for tomorrow's reservations
  cron.schedule('0 19 * * *', async () => {
    console.log('🔄 Sending reservation reminders...');
    try {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(0, 0, 0, 0);
      const tomorrowEnd = new Date(tomorrow);
      tomorrowEnd.setHours(23, 59, 59, 999);

      const reservations = await prisma.reservation.findMany({
        where: {
          status: 'CONFIRMED',
          date: { gte: tomorrow, lte: tomorrowEnd },
        },
        include: { user: true, schedule: true },
      });

      for (const reservation of reservations) {
        await sendReservationReminder(reservation.user, reservation, reservation.schedule);
      }
    } catch (error) {
      console.error('❌ Cron reminder error:', error);
    }
  });

  console.log('⏰ Cron jobs initialized');
};

module.exports = { startCronJobs };
