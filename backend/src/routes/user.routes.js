const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/user.controller');
const { authenticate, requireAdmin } = require('../middlewares/auth.middleware');

router.use(authenticate);
router.get('/', requireAdmin, ctrl.getAll);
router.post('/', requireAdmin, ctrl.create);
router.get('/:id', requireAdmin, ctrl.getById);
router.put('/:id', requireAdmin, ctrl.update);
router.delete('/:id', requireAdmin, ctrl.remove);
router.post('/:id/assign-plan', requireAdmin, ctrl.assignPlan);
router.patch('/:id/whatsapp-bot', requireAdmin, ctrl.toggleWhatsappBot);

module.exports = router;
