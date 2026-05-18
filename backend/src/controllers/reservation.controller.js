const prisma = require('../utils/prisma');
const { sendReservationConfirmation, sendReservationCancellation } = require('../services/email.service');

const getWeekStart = (date) => {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
};

const getAll = async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const { userId, scheduleId, date, status, page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where = { tenantId };
    if (userId) where.userId = parseInt(userId);
    if (scheduleId) where.scheduleId = parseInt(scheduleId);
    if (status) where.status = status;
    if (date) {
      const d = new Date(date);
      where.date = { gte: d, lte: new Date(d.getTime() + 86400000 - 1) };
    }

    const [reservations, total] = await Promise.all([
      prisma.reservation.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, email: true } },
          schedule: true,
          service: true,
          employee: true,
        },
        skip,
        take: parseInt(limit),
        orderBy: { date: 'desc' },
      }),
      prisma.reservation.count({ where }),
    ]);

    res.json({ data: reservations, total, page: parseInt(page) });
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener reservaciones' });
  }
};

const getMyReservations = async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const userId = req.user.id;
    const { month, year } = req.query;

    const where = { tenantId, userId, status: { not: 'CANCELLED' } };
    if (month && year) {
      const start = new Date(parseInt(year), parseInt(month) - 1, 1);
      const end = new Date(parseInt(year), parseInt(month), 0, 23, 59, 59);
      where.date = { gte: start, lte: end };
    }

    const reservations = await prisma.reservation.findMany({
      where,
      include: { schedule: true, service: true, employee: true },
      orderBy: { date: 'asc' },
    });

    res.json(reservations);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener tus reservaciones' });
  }
};

const getWeeklyStatus = async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const userId = req.user.id;
    const { weekOffset = 0 } = req.query;

    // Verificar tipo de negocio
    const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
    const isGym = tenant?.type === 'GYM';

    const baseDate = new Date();
    baseDate.setDate(baseDate.getDate() + parseInt(weekOffset) * 7);
    const weekStart = getWeekStart(baseDate);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);
    weekEnd.setHours(23, 59, 59, 999);

    // Para negocios que no son gym, no se requiere suscripción
    if (!isGym) {
      const weeklyUsed = await prisma.reservation.count({
        where: {
          tenantId,
          userId,
          status: { not: 'CANCELLED' },
          date: { gte: weekStart, lte: weekEnd },
        },
      });

      return res.json({
        hasActivePlan: true,       // siempre true — no requiere plan
        requiresPlan: false,       // señal para el frontend
        weeklyLimit: 999,          // sin límite semanal
        weeklyUsed,
        remaining: 999,
        weekStart,
        weekEnd,
        plan: null,
        subscription: null,
      });
    }

    // Lógica de gym con suscripción
    const subscription = await prisma.subscription.findFirst({
      where: { tenantId, userId, status: 'ACTIVE' },
      include: { plan: true },
      orderBy: { createdAt: 'desc' },
    });

    if (!subscription) {
      return res.json({ hasActivePlan: false, requiresPlan: true, weeklyLimit: 0, weeklyUsed: 0, remaining: 0 });
    }

    const weeklyUsed = await prisma.reservation.count({
      where: {
        tenantId,
        userId,
        status: { not: 'CANCELLED' },
        date: { gte: weekStart, lte: weekEnd },
      },
    });

    const isExpired = new Date() > new Date(subscription.endDate);

    res.json({
      hasActivePlan: !isExpired,
      requiresPlan: true,
      subscription,
      plan: subscription.plan,
      weeklyLimit: subscription.plan.daysPerWeek,
      weeklyUsed,
      remaining: Math.max(0, subscription.plan.daysPerWeek - weeklyUsed),
      weekStart,
      weekEnd,
      isExpired,
    });
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener estado semanal' });
  }
};

const create = async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const userId = req.user.id;
    const { scheduleId, date, serviceId, employeeId, notes } = req.body;

    const raw = new Date(date);
    const reservationDate = new Date(Date.UTC(
      raw.getUTCFullYear(), raw.getUTCMonth(), raw.getUTCDate(), 0, 0, 0, 0
    ));

    const schedule = await prisma.schedule.findFirst({
      where: { id: parseInt(scheduleId), tenantId, isActive: true },
    });
    if (!schedule) return res.status(404).json({ error: 'Horario no disponible' });

    const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });

    if (tenant.type === 'GYM') {
      const subscription = await prisma.subscription.findFirst({
        where: { tenantId, userId, status: 'ACTIVE' },
        include: { plan: true },
        orderBy: { createdAt: 'desc' },
      });

      if (!subscription) {
        return res.status(400).json({ error: 'No tienes un plan activo. Contacta al administrador.' });
      }

      if (new Date() > new Date(subscription.endDate)) {
        await prisma.subscription.update({ where: { id: subscription.id }, data: { status: 'EXPIRED' } });
        return res.status(400).json({ error: 'Tu plan ha vencido. Renueva para poder reservar.' });
      }

      const existingDay = await prisma.reservation.findFirst({
        where: { tenantId, userId, date: reservationDate, status: { not: 'CANCELLED' } },
      });
      if (existingDay) return res.status(400).json({ error: 'Ya tienes una reservación para este día.' });

      const weekStart = getWeekStart(reservationDate);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 6);
      weekEnd.setHours(23, 59, 59, 999);

      const weeklyUsed = await prisma.reservation.count({
        where: { tenantId, userId, status: { not: 'CANCELLED' }, date: { gte: weekStart, lte: weekEnd } },
      });

      if (weeklyUsed >= subscription.plan.daysPerWeek) {
        return res.status(400).json({
          error: `Has alcanzado el límite de ${subscription.plan.daysPerWeek} reservaciones semanales.`,
        });
      }
    } else {
      // Barbería/salón/consultorio — verificar que el slot no esté ocupado
      const existing = await prisma.reservation.findFirst({
        where: {
          tenantId,
          scheduleId: parseInt(scheduleId),
          date: reservationDate,
          status: { not: 'CANCELLED' },
          ...(employeeId && { employeeId: parseInt(employeeId) }),
        },
      });
      if (existing) return res.status(400).json({ error: 'Este horario ya está reservado.' });
    }

    // Verificar capacidad
    const currentCount = await prisma.reservation.count({
      where: {
        tenantId,
        scheduleId: parseInt(scheduleId),
        date: reservationDate,
        status: { not: 'CANCELLED' },
        ...(employeeId && { employeeId: parseInt(employeeId) }),
      },
    });

    if (currentCount >= schedule.maxCapacity) {
      return res.status(400).json({ error: 'Este horario ya alcanzó su capacidad máxima.' });
    }

    // Validar hora pasada
    const nowUTC = new Date();
    const todayUTC = new Date(Date.UTC(nowUTC.getUTCFullYear(), nowUTC.getUTCMonth(), nowUTC.getUTCDate()));
    const isToday = reservationDate.getTime() === todayUTC.getTime();

    if (isToday) {
      const crOffset = -6 * 60;
      const localMinutes = nowUTC.getUTCHours() * 60 + nowUTC.getUTCMinutes() + crOffset;
      const [scheduleHour, scheduleMin] = schedule.startTime.split(':').map(Number);
      const scheduleMinutes = scheduleHour * 60 + scheduleMin;
      if (localMinutes >= scheduleMinutes) {
        return res.status(400).json({ error: `El turno de ${schedule.label} ya pasó.` });
      }
    }

    const reservation = await prisma.reservation.upsert({
      where: {
        tenantId_userId_date_scheduleId: {
          tenantId, userId, date: reservationDate, scheduleId: parseInt(scheduleId),
        },
      },
      update: { status: 'CONFIRMED' },
      create: {
        tenantId,
        userId,
        scheduleId: parseInt(scheduleId),
        date: reservationDate,
        status: 'CONFIRMED',
        ...(serviceId && { serviceId: parseInt(serviceId) }),
        ...(employeeId && { employeeId: parseInt(employeeId) }),
        ...(notes && { notes }),
      },
      include: { schedule: true, user: true, service: true, employee: true },
    });

    sendReservationConfirmation(reservation.user, reservation, reservation.schedule).catch(console.error);

    res.status(201).json(reservation);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al crear reservación' });
  }
};

const cancel = async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const id = parseInt(req.params.id);
    const userId = req.user.id;
    const isAdmin = req.user.role === 'ADMIN' || req.user.role === 'SUPERADMIN';

    const reservation = await prisma.reservation.findFirst({
      where: { id, tenantId },
      include: { user: true, schedule: true },
    });

    if (!reservation) return res.status(404).json({ error: 'Reservación no encontrada' });
    if (!isAdmin && reservation.userId !== userId) {
      return res.status(403).json({ error: 'No puedes cancelar esta reservación' });
    }

    const updated = await prisma.reservation.update({
      where: { id },
      data: { status: 'CANCELLED' },
      include: { user: true, schedule: true },
    });

    sendReservationCancellation(updated.user, updated, updated.schedule).catch(console.error);
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Error al cancelar reservación' });
  }
};

const update = async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const { scheduleId, date, status, serviceId, employeeId } = req.body;

    const existing = await prisma.reservation.findFirst({
      where: { id: parseInt(req.params.id), tenantId },
    });
    if (!existing) return res.status(404).json({ error: 'Reservación no encontrada' });

    const reservation = await prisma.reservation.update({
      where: { id: parseInt(req.params.id) },
      data: {
        ...(scheduleId && { scheduleId: parseInt(scheduleId) }),
        ...(date && { date: new Date(date) }),
        ...(status && { status }),
        ...(serviceId !== undefined && { serviceId: serviceId ? parseInt(serviceId) : null }),
        ...(employeeId !== undefined && { employeeId: employeeId ? parseInt(employeeId) : null }),
      },
      include: { user: true, schedule: true, service: true, employee: true },
    });
    res.json(reservation);
  } catch (error) {
    res.status(500).json({ error: 'Error al actualizar reservación' });
  }
};

const getCapacity = async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const { date, employeeId } = req.query;
    if (!date) return res.status(400).json({ error: 'Fecha requerida' });

    const raw = new Date(date);
    const d = new Date(Date.UTC(raw.getUTCFullYear(), raw.getUTCMonth(), raw.getUTCDate(), 0, 0, 0));
    const dayOfWeek = d.getUTCDay().toString();

    const allSchedules = await prisma.schedule.findMany({
      where: {
        tenantId,
        isActive: true,
        ...(employeeId && { employeeId: parseInt(employeeId) }),
      },
      include: { employee: true, service: true },
      orderBy: { startTime: 'asc' },
    });

    const schedules = allSchedules.filter((s) => {
      const enabledDays = (s.days || '1,2,3,4,5').split(',').map((x) => x.trim());
      return enabledDays.includes(dayOfWeek);
    });

    const counts = await prisma.reservation.groupBy({
      by: ['scheduleId'],
      where: {
        tenantId,
        date: d,
        status: { not: 'CANCELLED' },
        ...(employeeId && { employeeId: parseInt(employeeId) }),
      },
      _count: { id: true },
    });

    const countMap = Object.fromEntries(counts.map((c) => [c.scheduleId, c._count.id]));

    const result = schedules.map((s) => ({
      ...s,
      reserved: countMap[s.id] || 0,
      available: Math.max(0, s.maxCapacity - (countMap[s.id] || 0)),
    }));

    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener disponibilidad' });
  }
};

module.exports = { getAll, getMyReservations, getWeeklyStatus, create, cancel, update, getCapacity };