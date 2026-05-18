const bcrypt = require('bcryptjs');
const prisma = require('../utils/prisma');

const getAll = async (req, res) => {
  try {
    const { page = 1, limit = 20, search = '' } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const tenantId = req.user.tenantId;

    const where = {
      tenantId,
      ...(search ? {
        OR: [
          { name: { contains: search } },
          { email: { contains: search } },
        ],
      } : {}),
    };

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true, name: true, email: true, phone: true,
          role: true, isActive: true, createdAt: true, whatsappBot: true,
          subscriptions: {
            where: { status: 'ACTIVE' },
            include: { plan: true },
            take: 1,
          },
        },
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count({ where }),
    ]);

    res.json({ data: users, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener usuarios' });
  }
};

const getById = async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const user = await prisma.user.findFirst({
      where: { id: parseInt(req.params.id), tenantId },
      select: {
        id: true, name: true, email: true, phone: true, role: true,
        isActive: true, createdAt: true,
        subscriptions: { include: { plan: true }, orderBy: { createdAt: 'desc' } },
        reservations: {
          include: { schedule: true },
          orderBy: { date: 'desc' },
          take: 10,
        },
      },
    });
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener usuario' });
  }
};

const create = async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const { name, email, password, phone, role } = req.body;

    const exists = await prisma.user.findUnique({
      where: { tenantId_email: { tenantId, email } },
    });
    if (exists) return res.status(400).json({ error: 'El correo ya está registrado' });

    const hashed = await bcrypt.hash(password || 'Gym2024!', 10);
    const user = await prisma.user.create({
      data: { tenantId, name, email, password: hashed, phone, role: role || 'USER' },
      select: { id: true, name: true, email: true, phone: true, role: true },
    });
    res.status(201).json(user);
  } catch (error) {
    res.status(500).json({ error: 'Error al crear usuario' });
  }
};

const update = async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const { name, email, phone, role, isActive, password } = req.body;
    const id = parseInt(req.params.id);

    // Verificar que el usuario pertenece al tenant
    const existing = await prisma.user.findFirst({ where: { id, tenantId } });
    if (!existing) return res.status(404).json({ error: 'Usuario no encontrado' });

    const data = { name, email, phone, role, isActive };
    if (password) data.password = await bcrypt.hash(password, 10);

    const user = await prisma.user.update({
      where: { id },
      data,
      select: { id: true, name: true, email: true, phone: true, role: true, isActive: true },
    });
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Error al actualizar usuario' });
  }
};

const remove = async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const id = parseInt(req.params.id);

    const existing = await prisma.user.findFirst({ where: { id, tenantId } });
    if (!existing) return res.status(404).json({ error: 'Usuario no encontrado' });

    await prisma.user.delete({ where: { id } });
    res.json({ message: 'Usuario eliminado' });
  } catch (error) {
    res.status(500).json({ error: 'Error al eliminar usuario' });
  }
};

const assignPlan = async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const userId = parseInt(req.params.id);
    const { planId, startDate } = req.body;

    // Verificar que el plan pertenece al tenant
    const plan = await prisma.plan.findFirst({ where: { id: planId, tenantId } });
    if (!plan) return res.status(404).json({ error: 'Plan no encontrado' });

    // Verificar que el usuario pertenece al tenant
    const user = await prisma.user.findFirst({ where: { id: userId, tenantId } });
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });

    // Desactivar suscripciones actuales
    await prisma.subscription.updateMany({
      where: { userId, tenantId, status: 'ACTIVE' },
      data: { status: 'CANCELLED' },
    });

    const start = startDate ? new Date(startDate) : new Date();
    const end = new Date(start);
    end.setDate(end.getDate() + plan.durationDays);

    const subscription = await prisma.subscription.create({
      data: { tenantId, userId, planId, startDate: start, endDate: end, status: 'ACTIVE' },
      include: { plan: true },
    });

    res.status(201).json(subscription);
  } catch (error) {
    res.status(500).json({ error: 'Error al asignar plan' });
  }
};

const toggleWhatsappBot = async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const id = parseInt(req.params.id);
    const { whatsappBot } = req.body;

    const existing = await prisma.user.findFirst({ where: { id, tenantId } });
    if (!existing) return res.status(404).json({ error: 'Usuario no encontrado' });

    const user = await prisma.user.update({
      where: { id },
      data: { whatsappBot },
    });
    res.json({ success: true, whatsappBot: user.whatsappBot });
  } catch (err) {
    res.status(500).json({ error: 'Error al actualizar' });
  }
};

module.exports = { getAll, getById, create, update, remove, assignPlan, toggleWhatsappBot };
