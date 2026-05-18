const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/emailTemplate.controller');
const { authenticate, requireAdmin } = require('../middlewares/auth.middleware');

router.use(authenticate, requireAdmin);
router.get('/', ctrl.getAll);
router.get('/:id', ctrl.getById);
router.put('/:id', ctrl.update);
router.patch('/:id/toggle', ctrl.toggleActive);
router.post('/:id/test', ctrl.sendTest);

module.exports = router;
