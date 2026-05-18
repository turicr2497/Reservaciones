const prisma = require('../utils/prisma');

const getAll = async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const { activeOnly } = req.query;
    const where = { tenantId, ...(activeOnly === 'true' ? { isActive: true } : {}) };
    const schedules = await prisma.schedule.findMany({
      where,
      include: { employee: true, service: true },
      orderBy: { startTime: 'asc' },
    });
    res.json(schedules);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener horarios' });
  }
};

const create = async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const { label, startTime, endTime, maxCapacity, days, employeeId, serviceId } = req.body;
    const daysStr = Array.isArray(days) ? days.join(',') : (days || '1,2,3,4,5');

    const schedule = await prisma.schedule.create({
      data: {
        tenantId,
        label,
        startTime,
        endTime,
        maxCapacity: parseInt(maxCapacity) || 1,
        days: daysStr,
        ...(employeeId && { employeeId: parseInt(employeeId) }),
        ...(serviceId && { serviceId: parseInt(serviceId) }),
      },
    });
    res.status(201).json(schedule);
  } catch (error) {
    res.status(500).json({ error: 'Error al crear horario' });
  }
};

const update = async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const { label, startTime, endTime, maxCapacity, isActive, days, employeeId, serviceId } = req.body;

    const existing = await prisma.schedule.findFirst({
      where: { id: parseInt(req.params.id), tenantId },
    });
    if (!existing) return res.status(404).json({ error: 'Horario no encontrado' });

    const daysStr = Array.isArray(days) ? days.join(',') : days;

    const schedule = await prisma.schedule.update({
      where: { id: parseInt(req.params.id) },
      data: {
        ...(label !== undefined && { label }),
        ...(startTime !== undefined && { startTime }),
        ...(endTime !== undefined && { endTime }),
        ...(maxCapacity !== undefined && { maxCapacity: parseInt(maxCapacity) }),
        ...(isActive !== undefined && { isActive }),
        ...(daysStr !== undefined && { days: daysStr }),
        ...(employeeId !== undefined && { employeeId: employeeId ? parseInt(employeeId) : null }),
        ...(serviceId !== undefined && { serviceId: serviceId ? parseInt(serviceId) : null }),
      },
    });
    res.json(schedule);
  } catch (error) {
    res.status(500).json({ error: 'Error al actualizar horario' });
  }
};

const remove = async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const existing = await prisma.schedule.findFirst({
      where: { id: parseInt(req.params.id), tenantId },
    });
    if (!existing) return res.status(404).json({ error: 'Horario no encontrado' });

    await prisma.schedule.delete({ where: { id: parseInt(req.params.id) } });
    res.json({ message: 'Horario eliminado' });
  } catch (error) {
    res.status(500).json({ error: 'Error al eliminar horario' });
  }
};

module.exports = { getAll, create, update, remove };
