const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/plan.controller');
const { authenticate, requireAdmin } = require('../middlewares/auth.middleware');

router.get('/', authenticate, ctrl.getAll);
router.get('/:id', authenticate, ctrl.getById);
router.post('/', authenticate, requireAdmin, ctrl.create);
router.put('/:id', authenticate, requireAdmin, ctrl.update);
router.delete('/:id', authenticate, requireAdmin, ctrl.remove);

module.exports = router;
