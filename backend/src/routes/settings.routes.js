// ─────────────────────────────────────────────────────────────
// ARCHIVO 1: backend/src/routes/settings.routes.js  (NUEVO)
// ─────────────────────────────────────────────────────────────

const express = require('express');
const router = express.Router();
const { getAll, upsert } = require('../controllers/settings.controller');
const { authenticate, requireAdmin } = require('../middlewares/auth.middleware');

router.get('/', authenticate, getAll);           // Admin y user pueden leer
router.post('/', authenticate, requireAdmin, upsert); // Solo admin puede guardar

module.exports = router;


// ─────────────────────────────────────────────────────────────
// ARCHIVO 2: en backend/src/index.js  agrega esta línea
// junto a las demás rutas:
// ─────────────────────────────────────────────────────────────

// app.use('/api/settings', require('./routes/settings.routes'));


// ─────────────────────────────────────────────────────────────
// ARCHIVO 3: en backend/src/controllers/reservation.controller.js
// modifica getWeeklyStatus para incluir booking_weeks_ahead
// Reemplaza el bloque res.json({ hasActivePlan... }) con esto:
// ─────────────────────────────────────────────────────────────

/*
const { getSetting } = require('./settings.controller');

// Dentro de getWeeklyStatus, antes del res.json final:
const weeksAhead = parseInt(await getSetting('booking_weeks_ahead') || '1');

res.json({
  hasActivePlan: !isExpired,
  subscription,
  plan: subscription.plan,
  weeklyLimit: subscription.plan.daysPerWeek,
  weeklyUsed,
  remaining: Math.max(0, subscription.plan.daysPerWeek - weeklyUsed),
  weekStart,
  weekEnd,
  isExpired,
  weeksAhead,   // <-- nuevo campo
});
*/
