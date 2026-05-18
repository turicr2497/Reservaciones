const express = require('express');
const router = express.Router();
const { register, login, me, superLogin } = require('../controllers/auth.controller');
const { authenticate } = require('../middlewares/auth.middleware');

router.post('/register', register);
router.post('/login', login);
router.post('/super-login', superLogin);
router.get('/me', authenticate, me);

module.exports = router;