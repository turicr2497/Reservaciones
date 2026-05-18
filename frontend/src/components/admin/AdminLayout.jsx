import { useState, useEffect } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import useAuthStore from '../../store/authStore';
import { toast } from 'react-hot-toast';
import api from '../../services/api';

// Menú según tipo de negocio
const NAV_BY_TYPE = {
  GYM: [
    { to: '/admin', label: 'Dashboard', icon: '▣', end: true },
    { to: '/admin/users', label: 'Usuarios', icon: '◈' },
    { to: '/admin/plans', label: 'Planes', icon: '◉' },
    { to: '/admin/schedules', label: 'Horarios', icon: '◷' },
    { to: '/admin/reservations', label: 'Reservaciones', icon: '◫' },
    { to: '/admin/email-templates', label: 'Email Templates', icon: '◎' },
    { to: '/admin/settings', label: 'Configuración', icon: '⚙' },
    { to: '/admin/whatsapp', label: 'WhatsApp Bot', icon: '💬' },
    { to: '/admin/whatsapp/conversations', label: 'Conversaciones', icon: '📨' },
  ],
  BARBERIA: [
    { to: '/admin/users', label: 'Clientes', icon: '◈' },
    { to: '/admin/schedules', label: 'Horarios', icon: '◷' },
    { to: '/admin/reservations', label: 'Reservaciones', icon: '◫' },
    { to: '/admin/settings', label: 'Configuración', icon: '⚙' },
    { to: '/admin/whatsapp', label: 'WhatsApp Bot', icon: '💬' },
    { to: '/admin/whatsapp/conversations', label: 'Conversaciones', icon: '📨' },
  ],
  SALON: [
    { to: '/admin/users', label: 'Clientes', icon: '◈' },
    { to: '/admin/schedules', label: 'Horarios', icon: '◷' },
    { to: '/admin/reservations', label: 'Reservaciones', icon: '◫' },
    { to: '/admin/settings', label: 'Configuración', icon: '⚙' },
    { to: '/admin/whatsapp', label: 'WhatsApp Bot', icon: '💬' },
    { to: '/admin/whatsapp/conversations', label: 'Conversaciones', icon: '📨' },
  ],
  CANCHA: [
    { to: '/admin/users', label: 'Clientes', icon: '◈' },
    { to: '/admin/schedules', label: 'Horarios', icon: '◷' },
    { to: '/admin/reservations', label: 'Reservaciones', icon: '◫' },
    { to: '/admin/settings', label: 'Configuración', icon: '⚙' },
    { to: '/admin/whatsapp', label: 'WhatsApp Bot', icon: '💬' },
    { to: '/admin/whatsapp/conversations', label: 'Conversaciones', icon: '📨' },
  ],
  CONSULTORIO: [
    { to: '/admin/users', label: 'Pacientes', icon: '◈' },
    { to: '/admin/schedules', label: 'Horarios', icon: '◷' },
    { to: '/admin/reservations', label: 'Citas', icon: '◫' },
    { to: '/admin/settings', label: 'Configuración', icon: '⚙' },
    { to: '/admin/whatsapp', label: 'WhatsApp Bot', icon: '💬' },
    { to: '/admin/whatsapp/conversations', label: 'Conversaciones', icon: '📨' },
  ],
};

const BUSINESS_INFO = {
  GYM:         { icon: '🏋️', color: 'var(--red)',  label: 'Admin' },
  BARBERIA:    { icon: '💈', color: '#8b5cf6',     label: 'Admin' },
  SALON:       { icon: '💅', color: '#ec4899',     label: 'Admin' },
  CANCHA:      { icon: '⚽', color: '#22c55e',     label: 'Admin' },
  CONSULTORIO: { icon: '🏥', color: '#3b82f6',     label: 'Admin' },
};

// Capacidad por defecto según tipo
export const DEFAULT_CAPACITY = {
  GYM: 20, BARBERIA: 1, SALON: 1, CANCHA: 10, CONSULTORIO: 1,
};

export default function AdminLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [tenant, setTenant] = useState(null);
  const [loadingTenant, setLoadingTenant] = useState(true);

  useEffect(() => {
    api.get('/tenants/public').then((r) => {
      const t = r.data.find((t) => t.id === user?.tenantId);
      if (t) setTenant(t);
    }).catch(() => {}).finally(() => setLoadingTenant(false));
  }, [user]);

  const handleLogout = () => {
    const slug = tenant?.slug;
    logout();
    toast.success('Sesión cerrada');
    navigate(slug ? `/${slug}/login` : '/login');
  };

  const tenantType = tenant?.type || 'GYM';
  const navItems = NAV_BY_TYPE[tenantType] || NAV_BY_TYPE.GYM;
  const bizInfo = BUSINESS_INFO[tenantType] || BUSINESS_INFO.GYM;

  const SidebarContent = () => (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Logo / nombre del negocio */}
      <div style={{ padding: '24px 20px 20px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 8, flexShrink: 0,
            background: `${bizInfo.color}20`, border: `1px solid ${bizInfo.color}40`,
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18,
            boxShadow: `0 4px 16px ${bizInfo.color}30`,
          }}>
            {bizInfo.icon}
          </div>
          <div>
            <p style={{
              fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: 15,
              letterSpacing: '0.06em', textTransform: 'uppercase', lineHeight: 1,
              color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              maxWidth: 140,
            }}>
              {tenant?.name || 'Cargando...'}
            </p>
            <p style={{ fontSize: 10, color: bizInfo.color, fontWeight: 700, letterSpacing: '0.15em', textTransform: 'uppercase' }}>
              {bizInfo.label}
            </p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '16px 12px', display: 'flex', flexDirection: 'column', gap: 2 }}>
        <p style={{ fontFamily: 'Barlow Condensed', fontSize: 10, fontWeight: 700, letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--muted2)', padding: '4px 12px 8px' }}>
          Menú Principal
        </p>
        {navItems.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.end} onClick={() => setSidebarOpen(false)}
            className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
            <span style={{ fontSize: 16, width: 20, textAlign: 'center', flexShrink: 0 }}>{item.icon}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      {/* User footer */}
      <div style={{ padding: '16px 12px', borderTop: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', background: 'var(--surface2)', borderRadius: 8, marginBottom: 8 }}>
          <div style={{
            width: 32, height: 32, background: `${bizInfo.color}20`, border: `1px solid ${bizInfo.color}30`,
            borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: bizInfo.color, fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: 14, flexShrink: 0,
          }}>
            {user?.name?.charAt(0)}
          </div>
          <div style={{ overflow: 'hidden' }}>
            <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.name}</p>
            <p style={{ fontSize: 11, color: 'var(--muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.email}</p>
          </div>
        </div>
        <button onClick={handleLogout} className="btn-ghost" style={{ width: '100%', justifyContent: 'flex-start', color: 'var(--muted)' }}>
          <span>↩</span> Cerrar Sesión
        </button>
      </div>
    </div>
  );

  if (loadingTenant) {
    return (
      <div style={{ display: 'flex', height: '100vh', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)', flexDirection: 'column', gap: 16 }}>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        <div style={{ width: 48, height: 48, border: '3px solid var(--border)', borderTopColor: 'var(--red)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        <p style={{ fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: 14, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--muted)' }}>Cargando...</p>
      </div>
    );
  }

  if (loadingTenant) {
    return (
      <div style={{ display: 'flex', height: '100vh', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)', flexDirection: 'column', gap: 16 }}>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        <div style={{ width: 48, height: 48, border: '3px solid var(--border)', borderTopColor: 'var(--red)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        <p style={{ fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: 14, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--muted)' }}>Cargando...</p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', height: '100vh', background: 'var(--bg)', overflow: 'hidden' }}>
      {/* Desktop sidebar */}
      <aside className="hidden lg:block" style={{ width: 220, background: 'var(--surface)', borderRight: '1px solid var(--border)', flexShrink: 0, height: '100vh', overflowY: 'auto' }}>
        <SidebarContent />
      </aside>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex' }}>
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }} onClick={() => setSidebarOpen(false)} />
          <aside style={{ position: 'relative', width: 220, background: 'var(--surface)', borderRight: '1px solid var(--border)', height: '100vh', overflowY: 'auto' }}>
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
        {/* Mobile topbar */}
        <header className="lg:hidden" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', background: 'var(--surface)', borderBottom: '1px solid var(--border)' }}>
          <button onClick={() => setSidebarOpen(true)} style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', padding: 4 }}>
            <svg width="22" height="22" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
          </button>
          <span style={{ fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: 18, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            {tenant?.name || 'Admin'}
          </span>
          <div style={{ width: 30 }} />
        </header>

        <main style={{ flex: 1, overflowY: 'auto', padding: '28px 24px' }} className="anim-fade-up">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
