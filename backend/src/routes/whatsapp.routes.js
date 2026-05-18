const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/whatsapp.controller');
const { authenticate, requireAdmin } = require('../middlewares/auth.middleware');

router.use(authenticate, requireAdmin);

router.get('/status', ctrl.getStatus);
router.get('/qr', ctrl.getQR);
router.post('/start', ctrl.startBot);
router.post('/stop', ctrl.stopBot);

// Conversaciones
router.get('/conversations', ctrl.getConversations);
router.get('/conversations/:userId', ctrl.getConversation);

module.exports = router;
