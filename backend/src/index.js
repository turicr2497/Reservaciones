require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { startCronJobs } = require('./utils/cron');
const { startWhatsApp } = require('./services/whatsapp.service');

const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');
const planRoutes = require('./routes/plan.routes');
const scheduleRoutes = require('./routes/schedule.routes');
const reservationRoutes = require('./routes/reservation.routes');
const subscriptionRoutes = require('./routes/subscription.routes');
const emailTemplateRoutes = require('./routes/emailTemplate.routes');
const dashboardRoutes = require('./routes/dashboard.routes');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors({
  origin: [
    'http://localhost:5173',
    'http://192.168.100.201:5173',
    'https://endurance-frontend.onrender.com',
    'https://enduranceweb.onrender.com',
  ],
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/settings', require('./routes/settings.routes'));
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/plans', planRoutes);
app.use('/api/schedules', scheduleRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/subscriptions', subscriptionRoutes);
app.use('/api/email-templates', emailTemplateRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/whatsapp', require('./routes/whatsapp.routes'));
app.use('/api/tenants', require('./routes/tenant.routes'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', version: '2.0.0', timestamp: new Date() });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 GymReservas API running on http://localhost:${PORT}`);
  startCronJobs();
  startWhatsApp();
});