const prisma = require('../utils/prisma');

const getAll = async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const plans = await prisma.plan.findMany({
      where: { tenantId },
      orderBy: { daysPerWeek: 'asc' },
    });
    res.json(plans);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener planes' });
  }
};

const getById = async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const plan = await prisma.plan.findFirst({
      where: { id: parseInt(req.params.id), tenantId },
    });
    if (!plan) return res.status(404).json({ error: 'Plan no encontrado' });
    res.json(plan);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener plan' });
  }
};

const create = async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const { name, daysPerWeek, durationDays, description } = req.body;
    const plan = await prisma.plan.create({
      data: {
        tenantId,
        name,
        daysPerWeek: parseInt(daysPerWeek),
        durationDays: parseInt(durationDays),
        description,
      },
    });
    res.status(201).json(plan);
  } catch (error) {
    res.status(500).json({ error: 'Error al crear plan' });
  }
};

const update = async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const { name, daysPerWeek, durationDays, description, isActive } = req.body;

    const existing = await prisma.plan.findFirst({
      where: { id: parseInt(req.params.id), tenantId },
    });
    if (!existing) return res.status(404).json({ error: 'Plan no encontrado' });

    const plan = await prisma.plan.update({
      where: { id: parseInt(req.params.id) },
      data: {
        ...(name !== undefined && { name }),
        ...(daysPerWeek !== undefined && { daysPerWeek: parseInt(daysPerWeek) }),
        ...(durationDays !== undefined && { durationDays: parseInt(durationDays) }),
        ...(description !== undefined && { description }),
        ...(isActive !== undefined && { isActive }),
      },
    });
    res.json(plan);
  } catch (error) {
    res.status(500).json({ error: 'Error al actualizar plan' });
  }
};

const remove = async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const existing = await prisma.plan.findFirst({
      where: { id: parseInt(req.params.id), tenantId },
    });
    if (!existing) return res.status(404).json({ error: 'Plan no encontrado' });

    await prisma.plan.delete({ where: { id: parseInt(req.params.id) } });
    res.json({ message: 'Plan eliminado' });
  } catch (error) {
    res.status(500).json({ error: 'Error al eliminar plan' });
  }
};

module.exports = { getAll, getById, create, update, remove };
