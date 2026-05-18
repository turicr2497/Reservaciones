const prisma = require('../utils/prisma');

const DEFAULTS = {
  booking_weeks_ahead: '1',
};

const getAll = async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const settings = await prisma.setting.findMany({ where: { tenantId } });
    const result = { ...DEFAULTS };
    settings.forEach((s) => { result[s.key] = s.value; });
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener configuración' });
  }
};

const upsert = async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const { key, value } = req.body;
    if (!key || value === undefined) {
      return res.status(400).json({ error: 'key y value son requeridos' });
    }
    const setting = await prisma.setting.upsert({
      where: { tenantId_key: { tenantId, key } },
      update: { value: String(value) },
      create: { tenantId, key, value: String(value) },
    });
    res.json(setting);
  } catch (error) {
    res.status(500).json({ error: 'Error al guardar configuración' });
  }
};

const getSetting = async (tenantId, key) => {
  const s = await prisma.setting.findUnique({
    where: { tenantId_key: { tenantId, key } },
  });
  return s ? s.value : DEFAULTS[key] ?? null;
};

module.exports = { getAll, upsert, getSetting };
