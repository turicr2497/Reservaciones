const prisma = require('../utils/prisma');

// ─────────────────────────────────────────────────────────────
// Este middleware se ejecuta DESPUÉS de authenticate.
// Lee req.user.tenantId (que viene del JWT) y carga
// el tenant completo en req.tenant.
// ─────────────────────────────────────────────────────────────

const loadTenant = async (req, res, next) => {
  try {
    const tenantId = req.user?.tenantId;

    if (!tenantId) {
      return res.status(400).json({ error: 'Tenant no identificado' });
    }

    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        id: true,
        name: true,
        slug: true,
        type: true,
        timezone: true,
        isActive: true,
      },
    });

    if (!tenant) {
      return res.status(404).json({ error: 'Negocio no encontrado' });
    }

    if (!tenant.isActive) {
      return res.status(403).json({ error: 'Este negocio está inactivo' });
    }

    req.tenant = tenant;
    next();
  } catch (error) {
    res.status(500).json({ error: 'Error al cargar el negocio' });
  }
};

module.exports = { loadTenant };
