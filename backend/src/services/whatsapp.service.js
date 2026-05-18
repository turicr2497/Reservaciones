const {
  default: makeWASocket,
  DisconnectReason,
  fetchLatestBaileysVersion,
  initAuthCreds,
  BufferJSON,
  proto,
} = require('@whiskeysockets/baileys');
const { PrismaClient } = require('@prisma/client');
const prisma = require('../utils/prisma');

const whatsappPrisma = new PrismaClient({
  datasources: {
    db: { url: process.env.DATABASE_URL + '?connection_limit=20&pool_timeout=30' },
  },
  log: [],
});

// Map<tenantId, { sock, qrCode, status, conversations }>
const tenantBots = new Map();

// ── Session helpers ──
const sessionKey = (tenantId, id) => `t${tenantId}-${id}`;

const writeData = async (tenantId, data, id) => {
  const key = sessionKey(tenantId, id);
  try {
    await whatsappPrisma.whatsappSession.upsert({
      where: { id: key },
      update: { data: JSON.stringify(data, BufferJSON.replacer) },
      create: { id: key, tenantId, data: JSON.stringify(data, BufferJSON.replacer) },
    });
  } catch (err) {
    console.error(`[T${tenantId}] Error guardando sesión:`, err.message);
  }
};

const readData = async (tenantId, id) => {
  const key = sessionKey(tenantId, id);
  try {
    const row = await whatsappPrisma.whatsappSession.findUnique({ where: { id: key } });
    if (!row) return null;
    return JSON.parse(row.data, BufferJSON.reviver);
  } catch { return null; }
};

const removeData = async (tenantId, id) => {
  const key = sessionKey(tenantId, id);
  try { await whatsappPrisma.whatsappSession.deleteMany({ where: { id: key } }); } catch {}
};

const clearTenantSessions = async (tenantId) => {
  try {
    await whatsappPrisma.whatsappSession.deleteMany({ where: { tenantId } });
    console.log(`[T${tenantId}] ✅ Sesiones limpiadas`);
  } catch (e) {
    console.error(`[T${tenantId}] Error limpiando sesiones:`, e.message);
  }
};

// Verificar si hay credenciales guardadas para este tenant
const hasSavedSession = async (tenantId) => {
  try {
    const row = await whatsappPrisma.whatsappSession.findUnique({
      where: { id: sessionKey(tenantId, 'creds') },
    });
    return !!row;
  } catch { return false; }
};

const useMySQLAuthState = async (tenantId) => {
  const creds = (await readData(tenantId, 'creds')) || initAuthCreds();
  return {
    state: {
      creds,
      keys: {
        get: async (type, ids) => {
          const data = {};
          await Promise.all(ids.map(async (id) => {
            let value = await readData(tenantId, `${type}-${id}`);
            if (type === 'app-state-sync-key' && value) {
              value = proto.Message.AppStateSyncKeyData.fromObject(value);
            }
            data[id] = value;
          }));
          return data;
        },
        set: async (data) => {
          for (const category in data) {
            for (const id in data[category]) {
              const value = data[category][id];
              const key = `${category}-${id}`;
              if (value) await writeData(tenantId, value, key);
              else await removeData(tenantId, key);
            }
          }
        },
      },
    },
    saveCreds: () => writeData(tenantId, creds, 'creds'),
  };
};

// ── Helpers de negocio ──
const getPhoneFromJid = (jid) => '+' + jid.replace('@s.whatsapp.net', '').replace('@lid', '').split(':')[0];
const isDirectMessage = (jid) => jid.endsWith('@s.whatsapp.net') || jid.endsWith('@lid');

const findUserByPhone = async (tenantId, phone) => {
  try {
    const digits = phone.replace(/\D/g, '');
    const users = await prisma.user.findMany({
      where: { tenantId, isActive: true, role: 'USER' },
      select: {
        id: true, name: true, phone: true,
        isActive: true, whatsappBot: true, tenantId: true,
        tenant: { select: { id: true, name: true, type: true } },
      },
    });
    return users.find(u => {
      const userDigits = (u.phone || '').replace(/\D/g, '');
      return userDigits === digits ||
             userDigits.endsWith(digits.slice(-8)) ||
             digits.endsWith(userDigits.slice(-8));
    }) || null;
  } catch { return null; }
};

// ── Guardar mensaje en BD ──
const saveMessage = async (tenantId, userId, sender, text) => {
  try {
    if (!userId || !text) return;
    // Evitar duplicados: verificar si ya existe el mismo mensaje en los últimos 5 segundos
    const since = new Date(Date.now() - 5000);
    const existing = await prisma.whatsappMessage.findFirst({
      where: { tenantId, userId, sender, text: text.slice(0, 100), createdAt: { gte: since } },
    });
    if (existing) return;
    await prisma.whatsappMessage.create({
      data: { tenantId, userId, sender, text: text.slice(0, 4000) },
    });
  } catch (err) {
    console.error('saveMessage error:', err.message);
  }
};

// ── Estado de conversación persistente en BD ──
const getConv = async (tenantId, jid) => {
  try {
    const row = await prisma.whatsappConversation.findUnique({
      where: { tenantId_jid: { tenantId, jid } },
    });
    if (!row) return { step: 'menu' };
    return { step: row.step, ...(row.data || {}) };
  } catch { return { step: 'menu' }; }
};

const setConv = async (tenantId, userId, jid, step, data = {}) => {
  try {
    await prisma.whatsappConversation.upsert({
      where: { tenantId_jid: { tenantId, jid } },
      update: { step, data, userId },
      create: { tenantId, userId, jid, step, data },
    });
  } catch (err) {
    console.error('setConv error:', err.message);
  }
};

const delConv = async (tenantId, jid) => {
  try {
    await prisma.whatsappConversation.deleteMany({
      where: { tenantId, jid },
    });
  } catch {}
};

const getWeekSchedules = async (tenantId) => {
  try {
    const today = new Date();
    const dayOfWeek = today.getDay().toString();
    const nowCR = new Date(today.getTime() - 6 * 60 * 60 * 1000);
    const currentHour = nowCR.getUTCHours();
    const currentMinute = nowCR.getUTCMinutes();

    const allSchedules = await prisma.schedule.findMany({
      where: { tenantId, isActive: true },
      orderBy: { startTime: 'asc' },
    });

    return allSchedules.filter((s) => {
      const days = (s.days || '').split(',').map((d) => d.trim());
      if (!days.includes(dayOfWeek)) return false;
      const [hour, minute] = (s.startTime || '00:00').split(':').map(Number);
      if (hour < currentHour) return false;
      if (hour === currentHour && minute <= currentMinute) return false;
      return true;
    });
  } catch { return []; }
};

const getScheduleCapacity = async (tenantId, scheduleId, dateStr) => {
  try {
    const d = new Date(dateStr + 'T12:00:00Z');
    return await prisma.reservation.count({
      where: { tenantId, scheduleId, date: d, status: { not: 'CANCELLED' } },
    });
  } catch { return 0; }
};

const makeReservation = async (user, scheduleId, dateStr) => {
  const tenantId = user.tenantId;
  const userId = user.id;
  const tenantType = user.tenant?.type;

  try {
    const [year, month, day] = dateStr.split('-').map(Number);
    const reservationDate = new Date(Date.UTC(year, month - 1, day, 0, 0, 0));

    const existing = await prisma.reservation.findFirst({
      where: { tenantId, userId, date: reservationDate, status: { not: 'CANCELLED' } },
    });
    if (existing) return { error: 'Ya tienes una reservación para este día.' };

    if (tenantType === 'GYM') {
      const subscription = await prisma.subscription.findFirst({
        where: { tenantId, userId, status: 'ACTIVE' },
        include: { plan: true },
      });
      if (!subscription) return { error: 'No tienes un plan activo.' };

      const weekStart = new Date(reservationDate);
      const d2 = weekStart.getDay();
      weekStart.setDate(weekStart.getDate() - d2 + (d2 === 0 ? -6 : 1));
      weekStart.setHours(0, 0, 0, 0);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 6);
      weekEnd.setHours(23, 59, 59, 999);

      const weeklyUsed = await prisma.reservation.count({
        where: { tenantId, userId, status: { not: 'CANCELLED' }, date: { gte: weekStart, lte: weekEnd } },
      });
      if (weeklyUsed >= subscription.plan.daysPerWeek) {
        return { error: `Llegaste al límite de ${subscription.plan.daysPerWeek} reservaciones esta semana.` };
      }
    } else {
      const slotTaken = await prisma.reservation.findFirst({
        where: { tenantId, scheduleId, date: reservationDate, status: { not: 'CANCELLED' } },
      });
      if (slotTaken) return { error: 'Este turno ya está reservado.' };
    }

    const schedule = await prisma.schedule.findUnique({ where: { id: scheduleId } });
    const reserved = await getScheduleCapacity(tenantId, scheduleId, dateStr);
    if (reserved >= schedule.maxCapacity) return { error: 'Este horario está lleno.' };

    const reservation = await prisma.reservation.upsert({
      where: { tenantId_userId_date_scheduleId: { tenantId, userId, date: reservationDate, scheduleId } },
      update: { status: 'CONFIRMED' },
      create: { tenantId, userId, scheduleId, date: reservationDate, status: 'CONFIRMED' },
      include: { schedule: true },
    });

    return { success: true, reservation };
  } catch (err) {
    console.error('makeReservation error:', err);
    return { error: 'Error al crear la reservación.' };
  }
};

// ── Menú ──
const sendMenu = async (sock, jid, user) => {
  const tenantName = user.tenant?.name || 'nuestro negocio';
  const isGym = user.tenant?.type === 'GYM';
  const EMOJI = { GYM: '🏋️', BARBERIA: '💈', SALON: '💅', CANCHA: '⚽', CONSULTORIO: '🏥' };
  const emoji = EMOJI[user.tenant?.type] || '🏢';

  const menuText = `👋 ¡Hola *${user.name.split(' ')[0]}*! Bienvenido a *${tenantName}* ${emoji}\n\n` +
          `Responde con el número:\n\n` +
          `*1* — 📅 Ver ${isGym ? 'horarios' : 'turnos'} disponibles\n` +
          `*2* — 📝 Reservar ${isGym ? 'una clase' : 'un turno'}\n` +
          `*3* — 📋 Mis reservaciones\n` +
          `*4* — ❌ Cancelar reservación`;
  await sock.sendMessage(jid, { text: menuText });
  await saveMessage(user.tenantId, user.id, 'bot', menuText);
};

// ── Citas de la semana (vista admin) ──
const getWeekReservations = async (tenantId) => {
  const todayDate = new Date();
  const todayCR = new Date(todayDate.getTime() - 6 * 60 * 60 * 1000);
  const startOfDay = new Date(Date.UTC(todayCR.getUTCFullYear(), todayCR.getUTCMonth(), todayCR.getUTCDate()));

  // Fin de semana = próximo domingo
  const dayOfWeek = todayCR.getUTCDay();
  const daysUntilSunday = dayOfWeek === 0 ? 0 : 7 - dayOfWeek;
  const endOfWeek = new Date(startOfDay);
  endOfWeek.setUTCDate(startOfDay.getUTCDate() + daysUntilSunday);
  endOfWeek.setUTCHours(23, 59, 59, 999);

  return prisma.reservation.findMany({
    where: { tenantId, status: { not: 'CANCELLED' }, date: { gte: startOfDay, lte: endOfWeek } },
    include: {
      schedule: true,
      user: { select: { name: true, phone: true } },
    },
    orderBy: [{ date: 'asc' }, { schedule: { startTime: 'asc' } }],
  });
};

// ── Menú Admin ──
const sendAdminMenu = async (sock, jid, tenantName, emoji, tenantId = null, userId = null) => {
  await sock.sendMessage(jid, {
    text: `👋 ¡Hola *Admin*! 💈 *${tenantName}* ${emoji}

` +
          `Responde con el número:

` +
          `*0* — 📋 Ver citas de esta semana
` +
          `*1* — 📅 Ver turnos disponibles
` +
          `*2* — 📝 Reservar un turno
` +
          `*3* — 📋 Mis reservaciones
` +
          `*4* — ❌ Cancelar reservación`,
  });
  if (tenantId && userId) {
    const adminMenuText = `👋 ¡Hola *Admin*! 💈 *${tenantName}* ${emoji}\n\nResponde con el número:\n\n*0* — 📋 Ver citas de esta semana\n*1* — 📅 Ver turnos disponibles\n*2* — 📝 Reservar un turno\n*3* — 📋 Mis reservaciones\n*4* — ❌ Cancelar reservación`;
    await saveMessage(tenantId, userId, 'bot', adminMenuText);
  }
};

// ── Enviar mensaje del bot y guardarlo ──
const sendBotMessage = async (sock, jid, text, tenantId, userId) => {
  await sock.sendMessage(jid, { text });
  await saveMessage(tenantId, userId, 'bot', text);
};

// ── Manejador de mensajes ──
const handleMessage = async (tenantId, sock, msg, adminPhone = null) => {
  const jid = msg.key.remoteJidAlt || msg.key.remoteJid;
  if (!jid) return;
  const text = (msg.message?.conversation || msg.message?.extendedTextMessage?.text || '').trim();

  if (!isDirectMessage(jid)) return;
  if (!text) return;

  const phone = getPhoneFromJid(jid);
  const lower = text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  const user = await findUserByPhone(tenantId, phone);
  if (!user) return;
  if (user.whatsappBot === false || user.whatsappBot === 0) return;

  // Guardar mensaje del usuario
  await saveMessage(tenantId, user.id, 'user', text);

  // Detectar si es el admin (el número que escaneó el QR)
  const senderDigits = phone.replace(/\D/g, '');
  const isAdmin = adminPhone && senderDigits.endsWith(adminPhone) || adminPhone && adminPhone.endsWith(senderDigits.slice(-8));

  const tenantName = user.tenant?.name || 'nuestro negocio';
  const EMOJI = { GYM: '🏋️', BARBERIA: '💈', SALON: '💅', CANCHA: '⚽', CONSULTORIO: '🏥' };
  const emoji = EMOJI[user.tenant?.type] || '🏢';

  const conv = await getConv(tenantId, jid);

  if (conv.step === 'human') {
    if (isAdmin) {
      // Admin nunca queda bloqueado en modo human
      await delConv(tenantId, jid);
    } else if (Date.now() > conv.until) {
      await delConv(tenantId, jid);
    } else {
      if (lower === 'hola') {
        await delConv(tenantId, jid);
        await sendMenu(sock, jid, user);
      }
      return;
    }
  }

  if (lower === 'menu' || lower === 'inicio' || lower === 'cancelar') {
    await delConv(tenantId, jid);
    if (isAdmin) await sendAdminMenu(sock, jid, tenantName, emoji, tenantId, user.id);
    else await sendMenu(sock, jid, user);
    return;
  }

  if (conv.step === 'menu' || conv.step === undefined) {
    if (lower === 'hola') {
      if (isAdmin) await sendAdminMenu(sock, jid, tenantName, emoji, tenantId, user.id);
      else await sendMenu(sock, jid, user);

    } else if (lower === '0' && isAdmin) {
      // Admin: ver citas de esta semana
      try {
        const DAYS_ES = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
        const reservations = await getWeekReservations(tenantId);

        if (reservations.length === 0) {
          await sendBotMessage(sock, jid, `📋 No hay citas agendadas esta semana.\n\nEscribe *menu* para volver.`, tenantId, user.id);
          return;
        }

        // Agrupar por día
        const byDay = {};
        for (const r of reservations) {
          const d = new Date(r.date);
          const dateStr = `${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,'0')}-${String(d.getUTCDate()).padStart(2,'0')}`;
          if (!byDay[dateStr]) byDay[dateStr] = { label: null, items: [] };
          const dayNum = d.getUTCDay();
          const todayCR = new Date(new Date().getTime() - 6*60*60*1000);
          const todayStr = `${todayCR.getUTCFullYear()}-${String(todayCR.getUTCMonth()+1).padStart(2,'0')}-${String(todayCR.getUTCDate()).padStart(2,'0')}`;
          byDay[dateStr].label = dateStr === todayStr ? '🔹 Hoy' : `🔸 ${DAYS_ES[dayNum]} ${d.getUTCDate()}`;
          byDay[dateStr].items.push(r);
        }

        let msg2 = `📋 *Citas agendadas esta semana:*\n`;
        for (const dateStr of Object.keys(byDay).sort()) {
          const day = byDay[dateStr];
          msg2 += `\n*${day.label}*\n`;
          for (const r of day.items) {
            const clientName = r.user?.name || 'Cliente';
            const clientPhone = r.user?.phone || 'Sin teléfono';
            const schedule = r.schedule?.label || '';
            const time = r.schedule ? `(${r.schedule.startTime}-${r.schedule.endTime})` : '';
            msg2 += `  👤 ${clientName}\n  📞 ${clientPhone}\n  🕐 ${schedule} ${time}\n\n`;
          }
        }
        msg2 += `Escribe *menu* para volver.`;
        await sendBotMessage(sock, jid, msg2, tenantId, user.id);
      } catch (err) {
        console.error('Error citas semana:', err);
        await sendBotMessage(sock, jid, `❌ Error al obtener citas.`, tenantId, user.id);
      }

    } else if (lower === '1') {
      const schedules = await getWeekSchedules(tenantId);
      const today = new Date();
      const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

      if (schedules.length === 0) {
        await sendBotMessage(sock, jid, `📅 No hay turnos disponibles hoy.\n\nEscribe *menu* para volver.`, tenantId, user.id);
        return;
      }

      let msg2 = `📅 *Disponible hoy:*\n\n`;
      for (const s of schedules) {
        const reserved = await getScheduleCapacity(tenantId, s.id, dateStr);
        const available = s.maxCapacity - reserved;
        const em = available > 5 ? '🟢' : available > 0 ? '🟡' : '🔴';
        msg2 += `${em} *${s.label}* (${s.startTime}-${s.endTime})\n`;
      }
      msg2 += `\nEscribe *3* para reservar o *menu* para volver.`;
      await sendBotMessage(sock, jid, msg2, tenantId, user.id);

    } else if (lower === '2') {
      // Reservar — primero elegir día
      try {
        const DAYS_ES = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
        const todayDate = new Date();
        const todayCR = new Date(todayDate.getTime() - 6 * 60 * 60 * 1000);

        const allSchedules = await prisma.schedule.findMany({
          where: { tenantId, isActive: true },
          orderBy: { startTime: 'asc' },
        });

        // Buscar días con cupos disponibles esta semana
        const availableDays = [];
        for (let offset = 0; offset <= 6; offset++) {
          const targetDate = new Date(todayCR);
          targetDate.setUTCDate(todayCR.getUTCDate() + offset);
          const dayNum = targetDate.getUTCDay();
          const dateStr = `${targetDate.getUTCFullYear()}-${String(targetDate.getUTCMonth() + 1).padStart(2, '0')}-${String(targetDate.getUTCDate()).padStart(2, '0')}`;
          const dayLabel = offset === 0 ? 'Hoy' : `${DAYS_ES[dayNum]} ${targetDate.getUTCDate()}/${targetDate.getUTCMonth() + 1}`;

          const daySchedules = allSchedules.filter(s => {
            const days = (s.days || '').split(',').map(d => d.trim());
            return days.includes(dayNum.toString());
          });

          let hasSlot = false;
          for (const s of daySchedules) {
            const reserved = await getScheduleCapacity(tenantId, s.id, dateStr);
            if (reserved < s.maxCapacity) { hasSlot = true; break; }
          }

          if (hasSlot) availableDays.push({ dayName: dayLabel, dateStr, schedules: daySchedules });
        }

        if (availableDays.length === 0) {
          await sendBotMessage(sock, jid, `😔 No hay cupos disponibles esta semana.\n\nEscribe *menu* para volver.`, tenantId, user.id);
          return;
        }

        let msg2 = `📅 *¿Para qué día quieres reservar?*\n\n`;
        availableDays.forEach((d, i) => {
          msg2 += `*${i + 1}.* ${d.dayName}\n`;
        });
        msg2 += `\nResponde con el *número*.\nEscribe *cancelar* para volver.`;

        await setConv(tenantId, user.id, jid, 'choosing_day', { days: availableDays });
        await sendBotMessage(sock, jid, msg2, tenantId, user.id);
      } catch (err) {
        console.error('Error reservar dia:', err);
        await sendBotMessage(sock, jid, `❌ Error. Inténtalo de nuevo.`, tenantId, user.id);
      }

    } else if (lower === '3') {
      try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const reservations = await prisma.reservation.findMany({
          where: { tenantId, userId: user.id, status: { not: 'CANCELLED' }, date: { gte: today } },
          include: { schedule: true },
          orderBy: { date: 'asc' },
          take: 5,
        });

        if (reservations.length === 0) {
          await sendBotMessage(sock, jid, `📋 No tienes reservaciones próximas.\n\nEscribe *2* para reservar.`, tenantId, user.id);
          return;
        }

        let msg2 = `📋 *Tus próximas reservaciones:*\n\n`;
        reservations.forEach((r) => {
          const date = new Date(r.date);
          const ds = date.toLocaleDateString('es-CR', { weekday: 'long', day: 'numeric', month: 'long' });
          msg2 += `• ${ds} — ${r.schedule.label}\n`;
        });
        msg2 += `\nEscribe *menu* para volver.`;
        await sendBotMessage(sock, jid, msg2, tenantId, user.id);
      } catch {
        await sendBotMessage(sock, jid, `❌ Error al obtener reservaciones.`, tenantId, user.id);
      }

    } else if (lower === '4') {
      try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // Admin ve todas las reservaciones del tenant, usuario normal solo las suyas
        const where = isAdmin
          ? { tenantId, status: 'CONFIRMED', date: { gte: today } }
          : { tenantId, userId: user.id, status: 'CONFIRMED', date: { gte: today } };

        const reservations = await prisma.reservation.findMany({
          where,
          include: {
            schedule: true,
            user: { select: { name: true, phone: true } },
          },
          orderBy: { date: 'asc' },
          take: 10,
        });

        if (reservations.length === 0) {
          await sendBotMessage(sock, jid, `📋 No hay reservaciones para cancelar.\n\nEscribe *menu* para volver.`, tenantId, user.id);
          return;
        }

        let msg2 = `❌ *¿Cuál deseas cancelar?*\n\n`;
        reservations.forEach((r, i) => {
          const date = new Date(r.date);
          const ds = date.toLocaleDateString('es-CR', { weekday: 'long', day: 'numeric', month: 'long' });
          const clientInfo = isAdmin ? ` — ${r.user?.name || 'Cliente'}` : '';
          msg2 += `*${i + 1}.* ${ds} — ${r.schedule.label}${clientInfo}\n`;
        });
        msg2 += `\nResponde con el número.\nEscribe *cancelar* para volver.`;

        await setConv(tenantId, user.id, jid, 'cancelling', { reservations });
        await sendBotMessage(sock, jid, msg2, tenantId, user.id);
      } catch {
        await sendBotMessage(sock, jid, `❌ Error. Inténtalo de nuevo.`, tenantId, user.id);
      }

    } else {
      if (isAdmin) {
        // Admin: si escribe algo no reconocido, mostrar el menú admin de nuevo
        await sendAdminMenu(sock, jid, tenantName, emoji);
      } else {
        await setConv(tenantId, user.id, jid, 'human', { until: Date.now() + 30 * 60 * 1000 });
        await sendBotMessage(sock, jid, `👤 Te comunicaremos con el administrador en breve.\n\nEscribe *hola* para volver al menú automático.`, tenantId, user.id);
      }
    }

  } else if (conv.step === 'choosing_day') {
    const idx = parseInt(text) - 1;
    if (isNaN(idx) || idx < 0 || idx >= conv.days.length) {
      await sendBotMessage(sock, jid, `⚠️ Número inválido. Elige entre 1 y ${conv.days.length}.`, tenantId, user.id);
      return;
    }
    const day = conv.days[idx];

    // Mostrar turnos disponibles para ese día
    const available = [];
    for (const s of day.schedules) {
      const reserved = await getScheduleCapacity(tenantId, s.id, day.dateStr);
      if (reserved < s.maxCapacity) {
        const left = s.maxCapacity - reserved;
        available.push({ ...s, left });
      }
    }

    if (available.length === 0) {
      await sendBotMessage(sock, jid, `😔 No quedan cupos para ${day.dayName}.\n\nEscribe *2* para elegir otro día.`, tenantId, user.id);
      await delConv(tenantId, jid);
      return;
    }

    let msg2 = `🕐 *Turnos disponibles — ${day.dayName}:*\n\n`;
    available.forEach((s, i) => {
      const em = s.left > 5 ? '🟢' : '🟡';
      msg2 += `${em} *${i + 1}.* ${s.label} (${s.startTime}-${s.endTime})\n`;
    });
    msg2 += `\nResponde con el *número*.\nEscribe *cancelar* para volver.`;

    if (isAdmin) {
      // Admin: antes de confirmar, pedir a nombre de quién
      await setConv(tenantId, user.id, jid, 'admin_choosing_schedule', { schedules: available, dateStr: day.dateStr, dayName: day.dayName });
    } else {
      await setConv(tenantId, user.id, jid, 'choosing_schedule', { schedules: available, dateStr: day.dateStr, dayName: day.dayName });
    }
    await sendBotMessage(sock, jid, msg2, tenantId, user.id);

  } else if (conv.step === 'admin_choosing_schedule') {
    const idx = parseInt(text) - 1;
    if (isNaN(idx) || idx < 0 || idx >= conv.schedules.length) {
      await sendBotMessage(sock, jid, `⚠️ Número inválido. Elige entre 1 y ${conv.schedules.length}.`, tenantId, user.id);
      return;
    }
    const schedule = conv.schedules[idx];

    // Mostrar lista de usuarios del tenant
    const allUsers = await prisma.user.findMany({
      where: { tenantId, isActive: true, role: 'USER' },
      select: { id: true, name: true, phone: true },
      orderBy: { name: 'asc' },
    });

    if (allUsers.length === 0) {
      await sendBotMessage(sock, jid, `😔 No hay usuarios registrados.\n\nEscribe *menu* para volver.`, tenantId, user.id);
      await delConv(tenantId, jid);
      return;
    }

    let msg2 = `👤 *¿A nombre de quién?*\n\n`;
    allUsers.forEach((u, i) => {
      msg2 += `*${i + 1}.* ${u.name}${u.phone ? ` (${u.phone})` : ''}\n`;
    });
    msg2 += `\nResponde con el *número*.\nEscribe *cancelar* para volver.`;

    await setConv(tenantId, user.id, jid, 'admin_choosing_user', { schedule, dateStr: conv.dateStr, dayName: conv.dayName, users: allUsers });
    await sendBotMessage(sock, jid, msg2, tenantId, user.id);

  } else if (conv.step === 'admin_choosing_user') {
    const idx = parseInt(text) - 1;
    if (isNaN(idx) || idx < 0 || idx >= conv.users.length) {
      await sendBotMessage(sock, jid, `⚠️ Número inválido. Elige entre 1 y ${conv.users.length}.`, tenantId, user.id);
      return;
    }
    const targetUser = conv.users[idx];

    // Hacer la reservación a nombre del usuario seleccionado
    const fullUser = await prisma.user.findUnique({
      where: { id: targetUser.id },
      select: { id: true, name: true, phone: true, tenantId: true, tenant: { select: { id: true, name: true, type: true } } },
    });

    const result = await makeReservation(fullUser, conv.schedule.id, conv.dateStr);
    await delConv(tenantId, jid);

    if (result.error) {
      await sendBotMessage(sock, jid, `❌ ${result.error}\n\nEscribe *menu* para volver.`, tenantId, user.id);
    } else {
      await sendBotMessage(sock, jid, `✅ *¡Reservación confirmada!*\n\n👤 ${targetUser.name}\n📅 ${conv.dayName}\n🕐 ${conv.schedule.label} (${conv.schedule.startTime}-${conv.schedule.endTime})\n\nEscribe *menu* para volver.`, tenantId, user.id);
    }

  } else if (conv.step === 'choosing_schedule') {
    const idx = parseInt(text) - 1;
    if (isNaN(idx) || idx < 0 || idx >= conv.schedules.length) {
      await sendBotMessage(sock, jid, `⚠️ Número inválido. Elige entre 1 y ${conv.schedules.length}.`, tenantId, user.id);
      return;
    }
    const schedule = conv.schedules[idx];
    const result = await makeReservation(user, schedule.id, conv.dateStr);
    await delConv(tenantId, jid);

    if (result.error) {
      await sendBotMessage(sock, jid, `❌ ${result.error}\n\nEscribe *menu* para volver.`, tenantId, user.id);
    } else {
      const dayLabel = conv.dayName || 'Hoy';
      await sendBotMessage(sock, jid, `✅ *¡Reservación confirmada!*\n\n📅 ${dayLabel}\n🕐 ${schedule.label} (${schedule.startTime}-${schedule.endTime})\n\n¡Te esperamos! 💪\n\nEscribe *menu* para volver.`, tenantId, user.id);
    }

  } else if (conv.step === 'cancelling') {
    const idx = parseInt(text) - 1;
    if (isNaN(idx) || idx < 0 || idx >= conv.reservations.length) {
      await sendBotMessage(sock, jid, `⚠️ Número inválido. Elige entre 1 y ${conv.reservations.length}.`, tenantId, user.id);
      return;
    }
    const reservation = conv.reservations[idx];
    await delConv(tenantId, jid);

    try {
      await prisma.reservation.update({ where: { id: reservation.id }, data: { status: 'CANCELLED' } });
      await sendBotMessage(sock, jid, `✅ Reservación cancelada.\n\n${reservation.schedule.label} — cancelada.\n\nEscribe *menu* para volver.`, tenantId, user.id);
    } catch {
      await sendBotMessage(sock, jid, `❌ Error al cancelar. Inténtalo de nuevo.`, tenantId, user.id);
    }
  }
};

// ── Iniciar bot para un tenant ──
const startTenantBot = async (tenantId) => {
  // Cerrar socket existente si hay uno
  const existing = tenantBots.get(tenantId);
  if (existing?.sock) {
    try { existing.sock.end(); } catch {}
    existing.sock = null;
  }

  const botState = existing || {
    sock: null, qrCode: null, status: 'disconnected', adminPhone: null,
  };
  tenantBots.set(tenantId, botState);
  botState.status = 'disconnected';

  console.log(`[T${tenantId}] 🚀 Iniciando bot...`);

  try {
    const { version } = await fetchLatestBaileysVersion();
    const { state, saveCreds } = await useMySQLAuthState(tenantId);

    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId }, select: { name: true },
    });

    const sock = makeWASocket({
      version,
      auth: state,
      generateHighQualityLinkPreview: false,
      browser: [tenant?.name || `Negocio ${tenantId}`, 'Chrome', '1.0.0'],
    });

    botState.sock = sock;

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', async (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        botState.qrCode = qr;
        botState.status = 'qr';
        console.log(`[T${tenantId}] 📱 QR listo para escanear`);
      }

      if (connection === 'close') {
        const code = lastDisconnect?.error?.output?.statusCode;
        botState.status = 'disconnected';
        botState.sock = null;
        console.log(`[T${tenantId}] ❌ Desconectado: ${code}`);

        if (code === 401 || code === DisconnectReason.loggedOut) {
          // Sesión inválida — limpiar y NO reconectar automáticamente
          // El admin tendrá que escanear el QR de nuevo desde el panel
          console.log(`[T${tenantId}] 🗑️ Sesión expirada. Limpiando...`);
          await clearTenantSessions(tenantId);
          // Reconectar para mostrar nuevo QR
          setTimeout(() => startTenantBot(tenantId), 3000);

        } else if (code === 408) {
          // QR expiró sin escanear — esperar 60s antes de generar uno nuevo
          console.log(`[T${tenantId}] ⏳ QR no escaneado. Esperando 60s para regenerar...`);
          setTimeout(() => startTenantBot(tenantId), 60000);

        } else if (code === 440) {
          // Conflict — otra instancia conectada, esperar 30s antes de reintentar
          console.log(`[T${tenantId}] ⚔️ Conflicto de instancia. Esperando 30s...`);
          setTimeout(() => startTenantBot(tenantId), 30000);

        } else if (code) {
          // Error real — reconectar en 10s
          console.log(`[T${tenantId}] 🔄 Reconectando en 10s...`);
          setTimeout(() => startTenantBot(tenantId), 10000);

        } else {
          // Sin código — reconectar en 5s (redeploy, etc.)
          setTimeout(() => startTenantBot(tenantId), 5000);
        }
      }

      if (connection === 'open') {
        botState.qrCode = null;
        botState.status = 'connected';
        // Guardar el número del admin (el que escaneó el QR)
        const meId = sock.user?.id || '';
        botState.adminPhone = meId.split(':')[0].split('@')[0]; // solo dígitos
        console.log(`[T${tenantId}] ✅ WhatsApp conectado. Admin phone: ${botState.adminPhone}`);
      }
    });

    sock.ev.on('messages.upsert', async ({ messages, type }) => {
      console.log(`[T${tenantId}] 📨 upsert type=${type} count=${messages.length}`);
      for (const msg of messages) {
        const remoteJid = msg.key.remoteJid || '';
        const remoteJidAlt = msg.key.remoteJidAlt || '';
        const text = msg.message?.conversation || msg.message?.extendedTextMessage?.text || '';
        console.log(`[T${tenantId}] KEY remoteJid=${remoteJid} remoteJidAlt=${remoteJidAlt} fromMe=${msg.key.fromMe} hasMsg=${!!msg.message} text="${text}"`);

        if (!msg.message) continue;

        const effectiveJid = remoteJidAlt || remoteJid;
        if (!effectiveJid) continue;

        if (msg.key.fromMe) {
          const isAdminOwn = botState.adminPhone && effectiveJid.includes(botState.adminPhone);
          if (!isAdminOwn) {
            // Respuesta del bot — ya se guarda en sendBotMessage, ignorar aquí
            continue;
          }
          // Admin escribiéndose: solo comandos cortos
          const msgText = text.trim();
          if (msgText.length > 10) continue;
          if (!/^(hola|menu|inicio|cancelar|\d)$/i.test(msgText)) continue;
        }

        const patchedMsg = { ...msg, key: { ...msg.key, remoteJidAlt: effectiveJid } };
        await handleMessage(tenantId, sock, patchedMsg, botState.adminPhone);
      }
    });

  } catch (error) {
    console.error(`[T${tenantId}] Error iniciando:`, error.message);
    setTimeout(() => startTenantBot(tenantId), 10000);
  }
};

// ── Arrancar bots al iniciar el servidor ──
const startWhatsApp = async () => {
  try {
    const tenants = await prisma.tenant.findMany({
      where: { isActive: true },
      select: { id: true, name: true },
    });

    console.log(`🚀 Iniciando bots para ${tenants.length} negocio(s)...`);
    for (const tenant of tenants) {
      // Solo iniciar si tiene sesión guardada O de todas formas para mostrar QR
      await startTenantBot(tenant.id);
      await new Promise(r => setTimeout(r, 2000));
    }
  } catch (error) {
    console.error('Error iniciando WhatsApp:', error);
    setTimeout(startWhatsApp, 10000);
  }
};

// ── API pública ──
const getQR = (tenantId) => tenantBots.get(tenantId)?.qrCode || null;
const getStatus = (tenantId) => tenantBots.get(tenantId)?.status || 'disconnected';
const getSocket = (tenantId) => tenantBots.get(tenantId)?.sock || null;
const startBot = async (tenantId) => startTenantBot(tenantId);
const stopBot = async (tenantId) => {
  const bot = tenantBots.get(tenantId);
  if (bot?.sock) { try { bot.sock.end(); } catch {} }
  await clearTenantSessions(tenantId);
  tenantBots.delete(tenantId);
};

module.exports = { startWhatsApp, getQR, getStatus, getSocket, startBot, stopBot };
