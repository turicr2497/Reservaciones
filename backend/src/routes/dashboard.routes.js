const express = require('express');
const router = express.Router();
const { getStats } = require('../controllers/dashboard.controller');
const { authenticate, requireAdmin } = require('../middlewares/auth.middleware');

router.get('/stats', authenticate, requireAdmin, getStats);

module.exports = router;
