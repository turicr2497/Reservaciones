# 🏋️ GymReservas — Sistema de Reservas de Gimnasio

Sistema completo de reservas para gimnasio con panel de administración, gestión de planes, horarios, reservaciones y notificaciones por correo electrónico.

---

## 🧩 Stack Tecnológico

| Capa | Tecnología |
|------|-----------|
| **Backend** | Node.js + Express |
| **Frontend** | React + Vite |
| **Base de datos** | MySQL 8 |
| **ORM** | Prisma |
| **Autenticación** | JWT (JSON Web Tokens) |
| **Estilos** | Tailwind CSS |
| **Calendario** | FullCalendar |
| **Correos** | Nodemailer (Gmail App Password) |
| **Estado (FE)** | Zustand |
| **Gráficas** | Recharts |
| **Tareas cron** | node-cron |

---

## 📁 Estructura del Proyecto

```
gymreservas/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma        # Modelos de base de datos
│   │   └── seed.js              # Datos iniciales
│   ├── src/
│   │   ├── controllers/         # Lógica de negocio
│   │   ├── middlewares/         # Auth JWT, roles
│   │   ├── routes/              # Rutas de la API
│   │   ├── services/            # Email service
│   │   ├── utils/               # Prisma client, cron jobs
│   │   └── index.js             # Entry point
│   ├── .env.example
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── admin/           # AdminLayout (sidebar)
│   │   │   └── user/            # UserLayout
│   │   ├── pages/
│   │   │   ├── auth/            # Login, Register
│   │   │   ├── admin/           # Dashboard, Users, Plans, Schedules, Reservations, Email Templates
│   │   │   └── user/            # Dashboard, Calendar, Reservations
│   │   ├── services/            # Axios API client
│   │   ├── store/               # Zustand auth store
│   │   └── App.jsx              # Routing
│   └── package.json
│
├── docker-compose.yml
└── README.md
```

---

## 🚀 Instalación y Configuración

### Prerrequisitos
- **Node.js** v18 o superior
- **MySQL** 8.0 o superior (o Docker)
- **npm** o **pnpm**

---

### Opción A: Instalación Manual

#### 1. Clonar y configurar

```bash
git clone <repositorio>
cd gymreservas
```

#### 2. Configurar el Backend

```bash
cd backend

# Instalar dependencias
npm install

# Copiar y configurar variables de entorno
cp .env.example .env
```

Editar `.env`:

```env
# MySQL — ajusta según tu instalación
DATABASE_URL="mysql://root:tu_password@localhost:3306/gymreservas"

# JWT — cambia esto en producción
JWT_SECRET="tu_clave_secreta_muy_larga_y_segura"
JWT_EXPIRES_IN="7d"

# Servidor
PORT=4000
NODE_ENV=development

# Email Gmail — usa contraseña de aplicación
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=tu_email@gmail.com
EMAIL_PASS=abcd efgh ijkl mnop   # Contraseña de aplicación de Google
EMAIL_FROM="GymReservas <tu_email@gmail.com>"

FRONTEND_URL=http://localhost:5173
```

#### 3. Configurar la Base de Datos

```bash
# Crear la base de datos en MySQL
mysql -u root -p -e "CREATE DATABASE gymreservas;"

# Generar el cliente de Prisma
npm run db:generate

# Crear las tablas
npm run db:push

# Cargar datos iniciales
npm run db:seed
```

#### 4. Iniciar el Backend

```bash
# Modo desarrollo (con auto-reload)
npm run dev

# Modo producción
npm start
```

El backend estará disponible en: `http://localhost:4000`

---

#### 5. Configurar el Frontend

```bash
cd ../frontend

# Instalar dependencias
npm install
```

#### 6. Iniciar el Frontend

```bash
npm run dev
```

El frontend estará disponible en: `http://localhost:5173`

---

### Opción B: Docker (Recomendado)

```bash
# Desde la raíz del proyecto
docker-compose up -d

# Ver logs
docker-compose logs -f

# Detener
docker-compose down
```

> **Nota:** La primera vez tardará más porque descarga las imágenes y ejecuta las migraciones y seed automáticamente.

Acceder a:
- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:4000`

---

## 🔑 Credenciales de Demo

| Rol | Email | Contraseña |
|-----|-------|-----------|
| **Admin** | admin@gymreservas.com | admin123 |
| **Usuario** | usuario@gymreservas.com | user123 |

---

## 📧 Configurar Correos (Gmail App Password)

1. Activa la **verificación en 2 pasos** en tu cuenta de Google.
2. Ve a: [Contraseñas de aplicación](https://myaccount.google.com/apppasswords)
3. Selecciona **Correo** → **Otro (nombre personalizado)** → `GymReservas`
4. Copia la contraseña de 16 caracteres (sin espacios) y pégala en `EMAIL_PASS`.

---

## 🌐 Endpoints de la API

### Auth
| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/api/auth/register` | Registrar usuario |
| POST | `/api/auth/login` | Iniciar sesión |
| GET | `/api/auth/me` | Perfil del usuario autenticado |

### Usuarios (Admin)
| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/users` | Listar usuarios |
| POST | `/api/users` | Crear usuario |
| PUT | `/api/users/:id` | Editar usuario |
| DELETE | `/api/users/:id` | Eliminar usuario |
| POST | `/api/users/:id/assign-plan` | Asignar plan |

### Planes
| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/plans` | Listar planes |
| POST | `/api/plans` | Crear plan (Admin) |
| PUT | `/api/plans/:id` | Editar plan (Admin) |
| DELETE | `/api/plans/:id` | Eliminar plan (Admin) |

### Horarios
| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/schedules` | Listar horarios |
| POST | `/api/schedules` | Crear horario (Admin) |
| PUT | `/api/schedules/:id` | Editar horario (Admin) |
| DELETE | `/api/schedules/:id` | Eliminar horario (Admin) |

### Reservaciones
| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/reservations` | Todas las reservas (Admin) |
| GET | `/api/reservations/my` | Mis reservaciones |
| GET | `/api/reservations/weekly-status` | Estado semanal del usuario |
| GET | `/api/reservations/capacity?date=` | Disponibilidad por fecha |
| POST | `/api/reservations` | Crear reservación |
| PATCH | `/api/reservations/:id/cancel` | Cancelar reservación |
| PUT | `/api/reservations/:id` | Editar reservación (Admin) |

### Email Templates (Admin)
| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/email-templates` | Listar templates |
| GET | `/api/email-templates/:id` | Obtener template |
| PUT | `/api/email-templates/:id` | Actualizar template |
| PATCH | `/api/email-templates/:id/toggle` | Activar/desactivar |

### Dashboard (Admin)
| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/dashboard/stats` | Estadísticas generales |

---

## 🧠 Lógica de Negocio

### Reglas de Reservación
1. **Una reserva por día**: Un usuario no puede reservar dos horarios en el mismo día.
2. **Límite semanal**: Según el plan (3, 4 o 5 días por semana).
3. **Plan activo**: La suscripción debe estar vigente para reservar.
4. **Capacidad**: Cada horario tiene un cupo máximo. No se aceptan más reservas si está lleno.

### Planes disponibles
| Plan | Días/semana | Duración |
|------|-------------|----------|
| Plan Básico | 3 días | 30 días |
| Plan Estándar | 4 días | 30 días |
| Plan Premium | 5 días | 30 días |

### Cron Jobs automáticos
- **8:00 AM diario**: Verifica suscripciones que vencen en 3 días → envía aviso por email. También expira automáticamente suscripciones vencidas.
- **7:00 PM diario**: Envía recordatorios de reservaciones del día siguiente.

---

## 🔐 Seguridad

- Contraseñas hasheadas con **bcrypt** (salt rounds: 10)
- Autenticación stateless con **JWT** (7 días de expiración)
- Middleware de roles: `authenticate` + `requireAdmin`
- Validación de datos en el backend
- CORS configurado para el origen del frontend

---

## 🎨 Funcionalidades del Frontend

### Panel Admin
- 📊 **Dashboard** con estadísticas y gráfico de reservaciones
- 👥 **Usuarios**: CRUD completo + asignación de planes
- 📋 **Planes**: CRUD con cards visuales
- 🕐 **Horarios**: CRUD con activar/desactivar
- 📅 **Reservaciones**: Vista tabla + Calendario FullCalendar
- 📧 **Email Templates**: Editor HTML con vista previa en tiempo real

### Panel Usuario
- 🏠 **Dashboard** con plan activo, contador semanal y barra de progreso
- 📅 **Calendario** con FullCalendar para reservar clases
- 📋 **Mis Reservaciones** con historial y opción de cancelar

---

## 🔧 Scripts Útiles

```bash
# Backend
npm run dev          # Desarrollo con nodemon
npm run db:push      # Aplicar schema a la base de datos
npm run db:seed      # Cargar datos iniciales
npm run db:studio    # Abrir Prisma Studio (GUI de BD)
npm run db:generate  # Regenerar cliente Prisma

# Frontend
npm run dev          # Servidor de desarrollo
npm run build        # Build de producción
npm run preview      # Preview del build
```

---

## 📝 Variables de Entorno — Backend

| Variable | Descripción | Ejemplo |
|----------|-------------|---------|
| `DATABASE_URL` | URL de conexión MySQL | `mysql://user:pass@host:3306/db` |
| `JWT_SECRET` | Clave secreta para JWT | `clave_muy_larga_y_segura` |
| `JWT_EXPIRES_IN` | Expiración del token | `7d` |
| `PORT` | Puerto del servidor | `4000` |
| `EMAIL_HOST` | Host SMTP | `smtp.gmail.com` |
| `EMAIL_PORT` | Puerto SMTP | `587` |
| `EMAIL_USER` | Correo remitente | `tu@gmail.com` |
| `EMAIL_PASS` | App Password de Google | `xxxx xxxx xxxx xxxx` |
| `EMAIL_FROM` | Nombre del remitente | `GymReservas <tu@gmail.com>` |
| `FRONTEND_URL` | URL del frontend | `http://localhost:5173` |

---

## 🤝 Contribución

1. Fork del repositorio
2. Crea una branch: `git checkout -b feature/nueva-funcionalidad`
3. Commit: `git commit -m 'feat: nueva funcionalidad'`
4. Push: `git push origin feature/nueva-funcionalidad`
5. Abre un Pull Request

---

Admin Barbería: https://endurance-frontend.onrender.com/barberia-ricardo/login
Cliente Barbería: endurance-frontend.onrender.com/barberia-ricardo/register
    mario@gmail.com
    Carlos24
SuperAdmin: endurance-frontend.onrender.com/login
    super@saas.com
    super123



---endurance fitness exploration
    Correo admin: adminendurance@gmail.com
Acceso: /endurancefitnessexploration/login
http://endurance-frontend.onrender.com/endurancefitnessexploration/login









-- Ver todos los negocios
SELECT id, name, slug, type, isActive FROM tenants;

-- Ver todos los usuarios
SELECT id, name, email, phone, role, tenantId, isActive FROM users;

-- Ver usuarios con su negocio
SELECT u.id, u.name, u.email, u.role, t.name as negocio 
FROM users u 
LEFT JOIN tenants t ON u.tenantId = t.id
ORDER BY t.name, u.role;

--------------------------------------
https://endurance-frontend.onrender.com/endurance-gym/login
Usuario Endurence Diego
admindiego@gmail.com
password123


--------------------------------------
https://endurance-frontend.onrender.com/barberia-ricardo/login
Usuario Barberia Ricardo
adminricardo@gmail.com
password123