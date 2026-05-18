const router = require('express').Router();
const {
  getPublicTenants, getTenants, createTenant, updateTenant, deleteTenant, getTenantAdmin, createTenantAdmin,
} = require('../controllers/tenant.controller');
const { authenticate, requireSuperAdmin } = require('../middlewares/auth.middleware');

// Ruta pública — para mostrar negocios en el registro sin autenticación
router.get('/public', getPublicTenants);

// Rutas protegidas — solo SUPERADMIN
router.use(authenticate, requireSuperAdmin);
router.get('/', getTenants);
router.post('/', createTenant);
router.patch('/:id', updateTenant);
router.delete('/:id', deleteTenant);
router.get('/:id/admin', getTenantAdmin);
router.post('/create-admin', createTenantAdmin);

module.exports = router;
