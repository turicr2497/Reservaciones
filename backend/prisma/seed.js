const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // ─────────────────────────────────────────
  // 1. SUPERADMIN (no pertenece a ningún tenant)
  // ─────────────────────────────────────────
  const superAdminPassword = await bcrypt.hash('super123', 10);
  const superAdmin = await prisma.user.upsert({
    where: { id: 1 },
    update: {},
    create: {
      tenantId: null, // el superadmin no pertenece a un tenant
      name: 'Super Admin',
      email: 'super@saas.com',
      password: superAdminPassword,
      role: 'SUPERADMIN',
    },
  });
  console.log('✅ SuperAdmin creado:', superAdmin.email);

  // ─────────────────────────────────────────
  // 2. TENANT — Endurance Gym
  // ─────────────────────────────────────────
  const gymTenant = await prisma.tenant.upsert({
    where: { slug: 'endurance-gym' },
    update: {},
    create: {
      name: 'Endurance Gym',
      slug: 'endurance-gym',
      type: 'GYM',
      phone: '+506 8888-0000',
      email: 'admin@endurance.com',
      address: 'San José, Costa Rica',
      timezone: 'America/Costa_Rica',
      isActive: true,
    },
  });
  console.log('✅ Tenant creado:', gymTenant.name);

  // ─────────────────────────────────────────
  // 3. TENANT — Barbería Don José
  // ─────────────────────────────────────────
  const barberiaTenant = await prisma.tenant.upsert({
    where: { slug: 'barberia-don-jose' },
    update: {},
    create: {
      name: 'Barbería Don José',
      slug: 'barberia-don-jose',
      type: 'BARBERIA',
      phone: '+506 7777-0000',
      email: 'admin@barberia.com',
      address: 'San José, Costa Rica',
      timezone: 'America/Costa_Rica',
      isActive: true,
    },
  });
  console.log('✅ Tenant creado:', barberiaTenant.name);

  // ─────────────────────────────────────────
  // 4. USUARIOS — Gym
  // ─────────────────────────────────────────
  const gymAdminPassword = await bcrypt.hash('admin123', 10);
  const gymAdmin = await prisma.user.upsert({
    where: { tenantId_email: { tenantId: gymTenant.id, email: 'admin@endurance.com' } },
    update: {},
    create: {
      tenantId: gymTenant.id,
      name: 'Administrador Gym',
      email: 'admin@endurance.com',
      password: gymAdminPassword,
      phone: '+506 8888-0001',
      role: 'ADMIN',
    },
  });
  console.log('✅ Admin gym creado:', gymAdmin.email);

  const gymUserPassword = await bcrypt.hash('user123', 10);
  const gymUser = await prisma.user.upsert({
    where: { tenantId_email: { tenantId: gymTenant.id, email: 'carlos@gmail.com' } },
    update: {},
    create: {
      tenantId: gymTenant.id,
      name: 'Carlos Rodríguez',
      email: 'carlos@gmail.com',
      password: gymUserPassword,
      phone: '+506 7777-1234',
      role: 'USER',
    },
  });
  console.log('✅ Usuario gym creado:', gymUser.email);

  // ─────────────────────────────────────────
  // 5. USUARIOS — Barbería
  // ─────────────────────────────────────────
  const barberiaAdminPassword = await bcrypt.hash('admin123', 10);
  const barberiaAdmin = await prisma.user.upsert({
    where: { tenantId_email: { tenantId: barberiaTenant.id, email: 'admin@barberia.com' } },
    update: {},
    create: {
      tenantId: barberiaTenant.id,
      name: 'Don José',
      email: 'admin@barberia.com',
      password: barberiaAdminPassword,
      phone: '+506 8888-9999',
      role: 'ADMIN',
    },
  });
  console.log('✅ Admin barbería creado:', barberiaAdmin.email);

  const barberiaUserPassword = await bcrypt.hash('user123', 10);
  const barberiaUser = await prisma.user.upsert({
    where: { tenantId_email: { tenantId: barberiaTenant.id, email: 'pedro@gmail.com' } },
    update: {},
    create: {
      tenantId: barberiaTenant.id,
      name: 'Pedro Jiménez',
      email: 'pedro@gmail.com',
      password: barberiaUserPassword,
      phone: '+506 6666-1234',
      role: 'USER',
    },
  });
  console.log('✅ Usuario barbería creado:', barberiaUser.email);

  // ─────────────────────────────────────────
  // 6. EMPLOYEES — Gym (instructores)
  // ─────────────────────────────────────────
  const instructor1 = await prisma.employee.upsert({
    where: { id: 1 },
    update: {},
    create: {
      tenantId: gymTenant.id,
      name: 'Coach Ana',
      specialty: 'CrossFit',
      isActive: true,
    },
  });

  // ─────────────────────────────────────────
  // 7. EMPLOYEES — Barbería (barberos)
  // ─────────────────────────────────────────
  const barbero1 = await prisma.employee.upsert({
    where: { id: 2 },
    update: {},
    create: {
      tenantId: barberiaTenant.id,
      name: 'Carlos',
      specialty: 'Barbero Senior',
      isActive: true,
    },
  });

  const barbero2 = await prisma.employee.upsert({
    where: { id: 3 },
    update: {},
    create: {
      tenantId: barberiaTenant.id,
      name: 'Miguel',
      specialty: 'Barbero',
      isActive: true,
    },
  });
  console.log('✅ Employees creados');

  // ─────────────────────────────────────────
  // 8. SERVICES — Gym
  // ─────────────────────────────────────────
  const gymService = await prisma.service.upsert({
    where: { id: 1 },
    update: {},
    create: {
      tenantId: gymTenant.id,
      name: 'Clase CrossFit',
      description: 'Clase grupal de CrossFit de 1 hora',
      duration: 60,
      capacity: 20,
      requiresEmployee: false,
      isActive: true,
    },
  });

  // ─────────────────────────────────────────
  // 9. SERVICES — Barbería
  // ─────────────────────────────────────────
  const serviceCorte = await prisma.service.upsert({
    where: { id: 2 },
    update: {},
    create: {
      tenantId: barberiaTenant.id,
      name: 'Corte',
      description: 'Corte de cabello clásico',
      duration: 30,
      capacity: 1,
      requiresEmployee: true,
      isActive: true,
    },
  });

  const serviceBarba = await prisma.service.upsert({
    where: { id: 3 },
    update: {},
    create: {
      tenantId: barberiaTenant.id,
      name: 'Barba',
      description: 'Arreglo de barba',
      duration: 20,
      capacity: 1,
      requiresEmployee: true,
      isActive: true,
    },
  });

  const serviceCombo = await prisma.service.upsert({
    where: { id: 4 },
    update: {},
    create: {
      tenantId: barberiaTenant.id,
      name: 'Combo Corte + Barba',
      description: 'Corte de cabello más arreglo de barba',
      duration: 45,
      capacity: 1,
      requiresEmployee: true,
      isActive: true,
    },
  });
  console.log('✅ Services creados');

  // ─────────────────────────────────────────
  // 10. SCHEDULES — Gym (clases grupales, sin empleado específico)
  // ─────────────────────────────────────────
  const gymSchedules = [
    { label: '6:00 AM', startTime: '06:00', endTime: '07:00', maxCapacity: 20, days: '1,2,3,4,5' },
    { label: '7:00 AM', startTime: '07:00', endTime: '08:00', maxCapacity: 20, days: '1,2,3,4,5' },
    { label: '8:00 AM', startTime: '08:00', endTime: '09:00', maxCapacity: 20, days: '1,2,3,4,5,6' },
    { label: '9:00 AM', startTime: '09:00', endTime: '10:00', maxCapacity: 15, days: '6,0' },
    { label: '12:00 PM', startTime: '12:00', endTime: '13:00', maxCapacity: 25, days: '1,2,3,4,5' },
    { label: '4:00 PM', startTime: '16:00', endTime: '17:00', maxCapacity: 25, days: '1,2,3,4,5' },
    { label: '5:00 PM', startTime: '17:00', endTime: '18:00', maxCapacity: 30, days: '1,2,3,4,5,6' },
    { label: '6:00 PM', startTime: '18:00', endTime: '19:00', maxCapacity: 30, days: '1,2,3,4,5,6' },
    { label: '7:00 PM', startTime: '19:00', endTime: '20:00', maxCapacity: 25, days: '1,2,3,4,5' },
  ];

  for (let i = 0; i < gymSchedules.length; i++) {
    await prisma.schedule.upsert({
      where: { id: i + 1 },
      update: {},
      create: {
        tenantId: gymTenant.id,
        employeeId: null,           // gym no requiere instructor específico
        serviceId: gymService.id,
        ...gymSchedules[i],
      },
    });
  }

  // ─────────────────────────────────────────
  // 11. SCHEDULES — Barbería (slots por barbero, cada 30 min)
  // ─────────────────────────────────────────
  const barberiaSlots = [
    { label: '9:00 AM',  startTime: '09:00', endTime: '09:30' },
    { label: '9:30 AM',  startTime: '09:30', endTime: '10:00' },
    { label: '10:00 AM', startTime: '10:00', endTime: '10:30' },
    { label: '10:30 AM', startTime: '10:30', endTime: '11:00' },
    { label: '11:00 AM', startTime: '11:00', endTime: '11:30' },
    { label: '11:30 AM', startTime: '11:30', endTime: '12:00' },
    { label: '2:00 PM',  startTime: '14:00', endTime: '14:30' },
    { label: '2:30 PM',  startTime: '14:30', endTime: '15:00' },
    { label: '3:00 PM',  startTime: '15:00', endTime: '15:30' },
    { label: '3:30 PM',  startTime: '15:30', endTime: '16:00' },
    { label: '4:00 PM',  startTime: '16:00', endTime: '16:30' },
    { label: '4:30 PM',  startTime: '16:30', endTime: '17:00' },
  ];

  // Crear slots para Carlos (barbero1)
  for (let i = 0; i < barberiaSlots.length; i++) {
    await prisma.schedule.upsert({
      where: { id: gymSchedules.length + 1 + i },
      update: {},
      create: {
        tenantId: barberiaTenant.id,
        employeeId: barbero1.id,
        serviceId: null,            // aplica a cualquier servicio
        maxCapacity: 1,
        days: '1,2,3,4,5,6',
        ...barberiaSlots[i],
      },
    });
  }

  // Crear slots para Miguel (barbero2)
  for (let i = 0; i < barberiaSlots.length; i++) {
    await prisma.schedule.upsert({
      where: { id: gymSchedules.length + barberiaSlots.length + 1 + i },
      update: {},
      create: {
        tenantId: barberiaTenant.id,
        employeeId: barbero2.id,
        serviceId: null,
        maxCapacity: 1,
        days: '1,2,3,4,5,6',
        ...barberiaSlots[i],
      },
    });
  }
  console.log('✅ Schedules creados');

  // ─────────────────────────────────────────
  // 12. PLANS — solo Gym
  // ─────────────────────────────────────────
  await prisma.plan.upsert({
    where: { id: 1 },
    update: {},
    create: {
      tenantId: gymTenant.id,
      name: 'Plan Básico',
      daysPerWeek: 3,
      durationDays: 30,
      description: 'Acceso 3 días por semana.',
      isActive: true,
    },
  });

  await prisma.plan.upsert({
    where: { id: 2 },
    update: {},
    create: {
      tenantId: gymTenant.id,
      name: 'Plan Estándar',
      daysPerWeek: 4,
      durationDays: 30,
      description: 'Acceso 4 días por semana.',
      isActive: true,
    },
  });

  await prisma.plan.upsert({
    where: { id: 3 },
    update: {},
    create: {
      tenantId: gymTenant.id,
      name: 'Plan Premium',
      daysPerWeek: 5,
      durationDays: 30,
      description: 'Acceso 5 días por semana.',
      isActive: true,
    },
  });
  console.log('✅ Plans creados');

  // ─────────────────────────────────────────
  // 13. SUBSCRIPTION — usuario de prueba gym
  // ─────────────────────────────────────────
  const now = new Date();
  const endDate = new Date();
  endDate.setDate(endDate.getDate() + 30);

  await prisma.subscription.upsert({
    where: { id: 1 },
    update: {},
    create: {
      tenantId: gymTenant.id,
      userId: gymUser.id,
      planId: 2,
      startDate: now,
      endDate,
      status: 'ACTIVE',
    },
  });
  console.log('✅ Subscription creada');

  // ─────────────────────────────────────────
  // 14. SETTINGS — por tenant
  // ─────────────────────────────────────────
  await prisma.setting.upsert({
    where: { tenantId_key: { tenantId: gymTenant.id, key: 'booking_weeks_ahead' } },
    update: {},
    create: { tenantId: gymTenant.id, key: 'booking_weeks_ahead', value: '1' },
  });

  await prisma.setting.upsert({
    where: { tenantId_key: { tenantId: barberiaTenant.id, key: 'booking_weeks_ahead' } },
    update: {},
    create: { tenantId: barberiaTenant.id, key: 'booking_weeks_ahead', value: '2' },
  });
  console.log('✅ Settings creados');

  // ─────────────────────────────────────────
  // 15. EMAIL TEMPLATES — Gym
  // ─────────────────────────────────────────
  const gymTemplates = [
    {
      type: 'RESERVATION_CONFIRMATION',
      subject: '✅ Reservación Confirmada - Endurance Gym',
      body: `<!DOCTYPE html><html><body><p>Hola {{userName}}, tu reservación fue confirmada.</p><p>📅 {{date}} — 🕐 {{scheduleLabel}}</p></body></html>`,
    },
    {
      type: 'RESERVATION_CANCELLATION',
      subject: '❌ Reservación Cancelada - Endurance Gym',
      body: `<!DOCTYPE html><html><body><p>Hola {{userName}}, tu reservación fue cancelada.</p><p>📅 {{date}} — 🕐 {{scheduleLabel}}</p></body></html>`,
    },
    {
      type: 'SUBSCRIPTION_EXPIRY',
      subject: '⚠️ Tu suscripción está por vencer - Endurance Gym',
      body: `<!DOCTYPE html><html><body><p>Hola {{userName}}, tu plan {{planName}} vence en {{daysLeft}} días ({{endDate}}).</p></body></html>`,
    },
    {
      type: 'RESERVATION_REMINDER',
      subject: '🔔 Recordatorio de tu clase - Endurance Gym',
      body: `<!DOCTYPE html><html><body><p>Hola {{userName}}, mañana tienes clase: 📅 {{date}} — 🕐 {{scheduleLabel}}</p></body></html>`,
    },
  ];

  for (const t of gymTemplates) {
    await prisma.emailTemplate.upsert({
      where: { tenantId_type: { tenantId: gymTenant.id, type: t.type } },
      update: {},
      create: { tenantId: gymTenant.id, ...t, isActive: true },
    });
  }

  // ─────────────────────────────────────────
  // 16. EMAIL TEMPLATES — Barbería
  // ─────────────────────────────────────────
  const barberiaTemplates = [
    {
      type: 'RESERVATION_CONFIRMATION',
      subject: '✅ Turno Confirmado - Barbería Don José',
      body: `<!DOCTYPE html><html><body><p>Hola {{userName}}, tu turno fue confirmado.</p><p>📅 {{date}} — 🕐 {{scheduleLabel}} con {{employeeName}}</p></body></html>`,
    },
    {
      type: 'RESERVATION_CANCELLATION',
      subject: '❌ Turno Cancelado - Barbería Don José',
      body: `<!DOCTYPE html><html><body><p>Hola {{userName}}, tu turno fue cancelado.</p><p>📅 {{date}} — 🕐 {{scheduleLabel}}</p></body></html>`,
    },
    {
      type: 'SUBSCRIPTION_EXPIRY',
      subject: '⚠️ Aviso - Barbería Don José',
      body: `<!DOCTYPE html><html><body><p>Hola {{userName}}, mensaje de la barbería.</p></body></html>`,
    },
    {
      type: 'RESERVATION_REMINDER',
      subject: '🔔 Recordatorio de tu turno - Barbería Don José',
      body: `<!DOCTYPE html><html><body><p>Hola {{userName}}, mañana tienes turno: 📅 {{date}} — 🕐 {{scheduleLabel}}</p></body></html>`,
    },
  ];

  for (const t of barberiaTemplates) {
    await prisma.emailTemplate.upsert({
      where: { tenantId_type: { tenantId: barberiaTenant.id, type: t.type } },
      update: {},
      create: { tenantId: barberiaTenant.id, ...t, isActive: true },
    });
  }
  console.log('✅ Email templates creados');

  // ─────────────────────────────────────────
  // RESUMEN
  // ─────────────────────────────────────────
  console.log('\n🎉 Seed completado!');
  console.log('─────────────────────────────────────────');
  console.log('🔑 SUPERADMIN:');
  console.log('   super@saas.com / super123');
  console.log('─────────────────────────────────────────');
  console.log('🏋️  ENDURANCE GYM (tenantId:', gymTenant.id, ')');
  console.log('   Admin:   admin@endurance.com / admin123');
  console.log('   Usuario: carlos@gmail.com / user123');
  console.log('─────────────────────────────────────────');
  console.log('💈 BARBERÍA DON JOSÉ (tenantId:', barberiaTenant.id, ')');
  console.log('   Admin:   admin@barberia.com / admin123');
  console.log('   Usuario: pedro@gmail.com / user123');
  console.log('─────────────────────────────────────────');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });