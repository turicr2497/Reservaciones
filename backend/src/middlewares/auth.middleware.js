const jwt = require('jsonwebtoken');
const prisma = require('../utils/prisma');

// ─────────────────────────────────────────────────────────────
// authenticate — verifica el JWT y carga el usuario completo.
// El token ahora incluye { id, tenantId, role } para que
// loadTenant pueda leer el tenantId sin ir a la BD.
// ─────────────────────────────────────────────────────────────

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Token requerido' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        tenantId: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
      },
    });

    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'Usuario no autorizado' });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Token inválido o expirado' });
  }
};

// ─────────────────────────────────────────────────────────────
// Roles — se usan después de authenticate
// ─────────────────────────────────────────────────────────────

const requireAdmin = (req, res, next) => {
  if (req.user.role !== 'ADMIN' && req.user.role !== 'SUPERADMIN') {
    return res.status(403).json({ error: 'Acceso denegado. Se requiere rol de administrador.' });
  }
  next();
};

const requireSuperAdmin = (req, res, next) => {
  if (req.user.role !== 'SUPERADMIN') {
    return res.status(403).json({ error: 'Acceso denegado. Se requiere rol de super administrador.' });
  }
  next();
};

const requireStaff = (req, res, next) => {
  const allowed = ['ADMIN', 'SUPERADMIN', 'STAFF'];
  if (!allowed.includes(req.user.role)) {
    return res.status(403).json({ error: 'Acceso denegado.' });
  }
  next();
};

module.exports = { authenticate, requireAdmin, requireSuperAdmin, requireStaff };
