const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/subscription.controller');
const { authenticate, requireAdmin } = require('../middlewares/auth.middleware');

router.use(authenticate);
router.get('/', requireAdmin, ctrl.getAll);
router.get('/my', ctrl.getMySubscription);

module.exports = router;
