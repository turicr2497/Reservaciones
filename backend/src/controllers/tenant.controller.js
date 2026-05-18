const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const getPublicTenants = async (req, res) => {
  try {
    const tenants = await prisma.tenant.findMany({
      where: { isActive: true },
      select: { id: true, name: true, slug: true, type: true },
      orderBy: { name: 'asc' },
    });
    res.json(tenants);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al obtener negocios' });
  }
};

const getTenants = async (req, res) => {
  try {
    const tenants = await prisma.tenant.findMany({
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { users: true } } },
    });
    res.json(tenants);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al obtener negocios' });
  }
};

const createTenant = async (req, res) => {
  const { name, slug, type, email, phone, address, timezone } = req.body;
  if (!name || !slug) return res.status(400).json({ error: 'Nombre y slug son requeridos' });
  try {
    const existing = await prisma.tenant.findUnique({ where: { slug } });
    if (existing) return res.status(400).json({ error: 'El slug ya está en uso' });
    const tenant = await prisma.tenant.create({
      data: {
        name, slug, type: type || 'GYM',
        email: email || null, phone: phone || null,
        address: address || null,
        timezone: timezone || 'America/Costa_Rica',
        isActive: true,
      },
    });
    res.status(201).json(tenant);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al crear negocio' });
  }
};

const updateTenant = async (req, res) => {
  const { id } = req.params;
  const { name, slug, isActive, email, phone, address, timezone, type } = req.body;
  try {
    // Verificar que el slug no esté en uso por otro tenant
    if (slug) {
      const existing = await prisma.tenant.findFirst({
        where: { slug, id: { not: parseInt(id) } },
      });
      if (existing) return res.status(400).json({ error: 'El slug ya está en uso por otro negocio' });
    }

    const tenant = await prisma.tenant.update({
      where: { id: parseInt(id) },
      data: {
        ...(name !== undefined && { name }),
        ...(slug !== undefined && { slug }),
        ...(isActive !== undefined && { isActive }),
        ...(email !== undefined && { email }),
        ...(phone !== undefined && { phone }),
        ...(address !== undefined && { address }),
        ...(timezone !== undefined && { timezone }),
        ...(type !== undefined && { type }),
      },
    });
    res.json(tenant);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al actualizar negocio' });
  }
};

const deleteTenant = async (req, res) => {
  const { id } = req.params;
  try {
    await prisma.tenant.delete({ where: { id: parseInt(id) } });
    res.json({ message: 'Negocio eliminado' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al eliminar negocio' });
  }
};

// GET /api/tenants/:id/admin — obtener usuario admin del tenant
const getTenantAdmin = async (req, res) => {
  const { id } = req.params;
  try {
    const admin = await prisma.user.findFirst({
      where: { tenantId: parseInt(id), role: 'ADMIN' },
      select: { id: true, name: true, email: true },
    });
    if (!admin) return res.status(404).json({ error: 'Admin no encontrado' });
    res.json(admin);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al obtener admin' });
  }
};

// POST /api/tenants/create-admin — crear usuario admin para un tenant
const createTenantAdmin = async (req, res) => {
  const { tenantId, name, email, password } = req.body;
  if (!tenantId || !email || !password) {
    return res.status(400).json({ error: 'tenantId, email y password son requeridos' });
  }
  try {
    const bcrypt = require('bcryptjs');
    const hashed = await bcrypt.hash(password, 10);

    // Verificar que no exista ya un admin para este tenant
    const existing = await prisma.user.findFirst({
      where: { tenantId, role: 'ADMIN' },
    });
    if (existing) {
      // Actualizar contraseña del admin existente
      await prisma.user.update({
        where: { id: existing.id },
        data: { password: hashed, email, name: name || existing.name },
      });
      return res.json({ message: 'Admin actualizado', id: existing.id });
    }

    const admin = await prisma.user.create({
      data: {
        tenantId,
        name: name || 'Admin',
        email,
        password: hashed,
        role: 'ADMIN',
        isActive: true,
      },
    });
    res.status(201).json({ message: 'Admin creado', id: admin.id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al crear admin: ' + err.message });
  }
};

module.exports = { getPublicTenants, getTenants, createTenant, updateTenant, deleteTenant, getTenantAdmin, createTenantAdmin };
