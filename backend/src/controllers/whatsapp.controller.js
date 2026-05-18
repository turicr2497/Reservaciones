const prisma = require('../utils/prisma');
const whatsappService = require('../services/whatsapp.service');

// ── Estado del bot ──
const getStatus = async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const status = whatsappService.getStatus(tenantId);
    res.json({ status });
  } catch {
    res.status(500).json({ error: 'Error al obtener estado' });
  }
};

const getQR = async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const qr = whatsappService.getQR(tenantId);
    if (qr) {
      const QRCode = require('qrcode');
      const qrImage = await QRCode.toDataURL(qr);
      res.json({ qr: qrImage });
    } else {
      res.json({ qr: null, message: 'No hay QR disponible' });
    }
  } catch {
    res.status(500).json({ error: 'Error al obtener QR' });
  }
};

const startBot = async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    await whatsappService.startBot(tenantId);
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: 'Error al iniciar bot' });
  }
};

const stopBot = async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    await whatsappService.stopBot(tenantId);
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: 'Error al detener bot' });
  }
};

// ── Conversaciones ──

// GET /api/whatsapp/conversations
// Lista de usuarios que han tenido conversaciones, con último mensaje
const getConversations = async (req, res) => {
  try {
    const tenantId = req.user.tenantId;

    // Obtener el último mensaje por usuario
    const messages = await prisma.whatsappMessage.findMany({
      where: { tenantId },
      include: {
        user: { select: { id: true, name: true, phone: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Agrupar por userId — solo quedarse con el último mensaje de cada usuario
    const byUser = {};
    for (const msg of messages) {
      if (!byUser[msg.userId]) {
        byUser[msg.userId] = {
          user: msg.user,
          lastMessage: msg.text,
          lastSender: msg.sender,
          lastAt: msg.createdAt,
          unread: 0,
        };
      }
      // Contar mensajes del usuario no respondidos (últimos sender='user' sin bot después)
    }

    const conversations = Object.values(byUser).sort(
      (a, b) => new Date(b.lastAt) - new Date(a.lastAt)
    );

    res.json(conversations);
  } catch (err) {
    console.error('getConversations error:', err);
    res.status(500).json({ error: 'Error al obtener conversaciones' });
  }
};

// GET /api/whatsapp/conversations/:userId
// Historial completo de mensajes con un usuario
const getConversation = async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const userId = parseInt(req.params.userId);

    const [messages, user] = await Promise.all([
      prisma.whatsappMessage.findMany({
        where: { tenantId, userId },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.user.findFirst({
        where: { id: userId, tenantId },
        select: { id: true, name: true, phone: true },
      }),
    ]);

    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });

    res.json({ user, messages });
  } catch (err) {
    console.error('getConversation error:', err);
    res.status(500).json({ error: 'Error al obtener conversación' });
  }
};

module.exports = { getStatus, getQR, startBot, stopBot, getConversations, getConversation };
