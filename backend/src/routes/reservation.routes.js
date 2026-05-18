const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/reservation.controller');
const { authenticate, requireAdmin } = require('../middlewares/auth.middleware');

router.use(authenticate);
router.get('/capacity', ctrl.getCapacity);
router.get('/my', ctrl.getMyReservations);
router.get('/weekly-status', ctrl.getWeeklyStatus);
router.get('/', requireAdmin, ctrl.getAll);
router.post('/', ctrl.create);
router.put('/:id', requireAdmin, ctrl.update);
router.patch('/:id/cancel', ctrl.cancel);

module.exports = router;
