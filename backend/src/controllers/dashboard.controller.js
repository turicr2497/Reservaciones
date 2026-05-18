const prisma = require('../utils/prisma');

const getStats = async (req, res) => {
  try {
    const tenantId = req.user.tenantId;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayEnd = new Date(today);
    todayEnd.setHours(23, 59, 59, 999);

    const thisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1);

    const [
      totalUsers,
      activeSubscriptions,
      todayReservations,
      monthReservations,
      totalServices,
      recentReservations,
    ] = await Promise.all([
      prisma.user.count({ where: { tenantId, role: 'USER' } }),
      prisma.subscription.count({ where: { tenantId, status: 'ACTIVE' } }),
      prisma.reservation.count({
        where: { tenantId, date: { gte: today, lte: todayEnd }, status: 'CONFIRMED' },
      }),
      prisma.reservation.count({
        where: { tenantId, date: { gte: thisMonth, lt: nextMonth }, status: { not: 'CANCELLED' } },
      }),
      prisma.service.count({ where: { tenantId, isActive: true } }),
      prisma.reservation.findMany({
        where: { tenantId },
        take: 8,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { name: true, email: true } },
          schedule: true,
          service: true,
          employee: true,
        },
      }),
    ]);

    // Reservaciones últimos 7 días
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dEnd = new Date(d);
      dEnd.setHours(23, 59, 59, 999);
      const count = await prisma.reservation.count({
        where: { tenantId, date: { gte: d, lte: dEnd }, status: { not: 'CANCELLED' } },
      });
      last7Days.push({
        date: d.toLocaleDateString('es-CR', { weekday: 'short', day: 'numeric' }),
        count,
      });
    }

    res.json({
      totalUsers,
      activeSubscriptions,
      todayReservations,
      monthReservations,
      totalServices,
      recentReservations,
      last7Days,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener estadísticas' });
  }
};

module.exports = { getStats };
