const prisma = require('../utils/prisma');

const getAll = async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const subscriptions = await prisma.subscription.findMany({
      where: { tenantId },
      include: {
        user: { select: { id: true, name: true, email: true } },
        plan: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(subscriptions);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener suscripciones' });
  }
};

const getMySubscription = async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const subscription = await prisma.subscription.findFirst({
      where: { userId: req.user.id, tenantId, status: 'ACTIVE' },
      include: { plan: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json(subscription);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener suscripción' });
  }
};

module.exports = { getAll, getMySubscription };
