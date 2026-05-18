const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../utils/prisma');

const generateToken = (user) => {
  return jwt.sign(
    {
      id: user.id,
      tenantId: user.tenantId,
      role: user.role,
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

const register = async (req, res) => {
  try {
    const { name, email, password, phone, tenantId } = req.body;

    if (!tenantId) {
      return res.status(400).json({ error: 'tenantId requerido' });
    }

    const tenant = await prisma.tenant.findUnique({ where: { id: parseInt(tenantId) } });
    if (!tenant || !tenant.isActive) {
      return res.status(404).json({ error: 'Negocio no encontrado' });
    }

    const exists = await prisma.user.findUnique({
      where: { tenantId_email: { tenantId: parseInt(tenantId), email } },
    });
    if (exists) return res.status(400).json({ error: 'El correo ya está registrado' });

    const hashed = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        tenantId: parseInt(tenantId),
        name,
        email,
        password: hashed,
        phone,
        role: 'USER',
      },
      select: { id: true, tenantId: true, name: true, email: true, role: true },
    });

    const token = generateToken(user);
    res.status(201).json({ user, token });
  } catch (error) {
    console.error('REGISTER ERROR:', error);
    res.status(500).json({ error: 'Error al registrar usuario' });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Buscar por email — el tenantId lo obtenemos de la BD, no del body
    const user = await prisma.user.findFirst({
      where: { email },
    });

    if (!user) return res.status(401).json({ error: 'Credenciales inválidas' });
    if (!user.isActive) return res.status(401).json({ error: 'Cuenta desactivada' });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ error: 'Credenciales inválidas' });

    const token = generateToken(user);
    const { password: _, ...userData } = user;
    res.json({ user: userData, token });
  } catch (error) {
    console.error('LOGIN ERROR:', error);
    res.status(500).json({ error: 'Error al iniciar sesión' });
  }
};

const me = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        tenantId: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        createdAt: true,
        subscriptions: {
          where: { status: 'ACTIVE' },
          include: { plan: true },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener perfil' });
  }
};

const superLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findFirst({
      where: { email, role: 'SUPERADMIN' },
    });

    if (!user) return res.status(401).json({ error: 'Credenciales inválidas' });
    if (!user.isActive) return res.status(401).json({ error: 'Cuenta desactivada' });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ error: 'Credenciales inválidas' });

    const token = jwt.sign(
      { id: user.id, tenantId: null, role: 'SUPERADMIN' },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    const { password: _, ...userData } = user;
    res.json({ user: userData, token });
  } catch (error) {
    console.error('SUPER LOGIN ERROR:', error);
    res.status(500).json({ error: 'Error al iniciar sesión' });
  }
};

module.exports = { register, login, me, superLogin };