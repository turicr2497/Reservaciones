const prisma = require('../utils/prisma');
const nodemailer = require('nodemailer');

const getAll = async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const templates = await prisma.emailTemplate.findMany({
      where: { tenantId },
      orderBy: { type: 'asc' },
    });
    res.json(templates);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener templates' });
  }
};

const getById = async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const template = await prisma.emailTemplate.findFirst({
      where: { id: parseInt(req.params.id), tenantId },
    });
    if (!template) return res.status(404).json({ error: 'Template no encontrado' });
    res.json(template);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener template' });
  }
};

const update = async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const { subject, body, isActive } = req.body;

    const existing = await prisma.emailTemplate.findFirst({
      where: { id: parseInt(req.params.id), tenantId },
    });
    if (!existing) return res.status(404).json({ error: 'Template no encontrado' });

    const template = await prisma.emailTemplate.update({
      where: { id: parseInt(req.params.id) },
      data: {
        ...(subject !== undefined && { subject }),
        ...(body !== undefined && { body }),
        ...(isActive !== undefined && { isActive }),
      },
    });
    res.json(template);
  } catch (error) {
    res.status(500).json({ error: 'Error al actualizar template' });
  }
};

const toggleActive = async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const template = await prisma.emailTemplate.findFirst({
      where: { id: parseInt(req.params.id), tenantId },
    });
    if (!template) return res.status(404).json({ error: 'Template no encontrado' });

    const updated = await prisma.emailTemplate.update({
      where: { id: parseInt(req.params.id) },
      data: { isActive: !template.isActive },
    });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Error al cambiar estado del template' });
  }
};

const sendTest = async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const template = await prisma.emailTemplate.findFirst({
      where: { id: parseInt(req.params.id), tenantId },
    });
    if (!template) return res.status(404).json({ error: 'Template no encontrado' });

    const demoVars = {
      '{{userName}}': 'Carlos Rodríguez',
      '{{date}}': 'Lunes, 15 de Enero 2024',
      '{{scheduleLabel}}': '6:00 AM (06:00 - 07:00)',
      '{{employeeName}}': 'Carlos',
      '{{planName}}': 'Plan Estándar',
      '{{endDate}}': '15/02/2024',
      '{{daysLeft}}': '3',
      '{{frontendUrl}}': process.env.FRONTEND_URL || 'http://localhost:5173',
    };

    let subject = template.subject;
    let body = template.body;
    Object.entries(demoVars).forEach(([key, val]) => {
      subject = subject.replaceAll(key, val);
      body = body.replaceAll(key, val);
    });

    const transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: parseInt(process.env.EMAIL_PORT || '587'),
      secure: false,
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
    });

    await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to: req.user.email,
      subject: `[PRUEBA] ${subject}`,
      html: body,
    });

    res.json({ message: `Correo de prueba enviado a ${req.user.email}` });
  } catch (error) {
    console.error('Error enviando correo de prueba:', error);
    res.status(500).json({ error: 'Error al enviar correo de prueba' });
  }
};

module.exports = { getAll, getById, update, toggleActive, sendTest };
