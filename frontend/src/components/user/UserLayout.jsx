import { useState, useEffect } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import useAuthStore from '../../store/authStore';
import { toast } from 'react-hot-toast';
import api from '../../services/api';

const BUSINESS_INFO = {
  GYM:         { icon: '🏋️', color: 'var(--red)',  memberLabel: 'Miembro' },
  BARBERIA:    { icon: '💈', color: '#8b5cf6',     memberLabel: 'Cliente' },
  SALON:       { icon: '💅', color: '#ec4899',     memberLabel: 'Cliente' },
  CANCHA:      { icon: '⚽', color: '#22c55e',     memberLabel: 'Cliente' },
  CONSULTORIO: { icon: '🏥', color: '#3b82f6',     memberLabel: 'Paciente' },
};

const NAV_BY_TYPE = {
  GYM: [
    { to: '/dashboard', label: 'Mi Panel', icon: '▣', end: true },
    { to: '/dashboard/calendar', label: 'Reservar', icon: '◷' },
    { to: '/dashboard/reservations', label: 'Mis Reservas', icon: '◫' },
  ],
  BARBERIA: [
    { to: '/dashboard/calendar', label: 'Reservar Turno', icon: '✂️', end: false },
    { to: '/dashboard/reservations', label: 'Mis Turnos', icon: '◫' },
  ],
  SALON: [
    { to: '/dashboard/calendar', label: 'Reservar Cita', icon: '💅', end: false },
    { to: '/dashboard/reservations', label: 'Mis Citas', icon: '◫' },
  ],
  CANCHA: [
    { to: '/dashboard/calendar', label: 'Reservar', icon: '⚽', end: false },
    { to: '/dashboard/reservations', label: 'Mis Reservas', icon: '◫' },
  ],
  CONSULTORIO: [
    { to: '/dashboard/calendar', label: 'Pedir Cita', icon: '🏥', end: false },
    { to: '/dashboard/reservations', label: 'Mis Citas', icon: '◫' },
  ],
};

export default function UserLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [tenant, setTenant] = useState(null);

  useEffect(() => {
    api.get('/tenants/public').then((r) => {
      const t = r.data.find((t) => t.id === user?.tenantId);
      if (t) setTenant(t);
    }).catch(() => {});
  }, [user]);

  const handleLogout = () => {
    logout();
    toast.success('Sesión cerrada');
    navigate('/login');
  };

  const tenantType = tenant?.type || 'GYM';
  const bizInfo = BUSINESS_INFO[tenantType] || BUSINESS_INFO.GYM;
  const navItems = NAV_BY_TYPE[tenantType] || NAV_BY_TYPE.GYM;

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
              color: 'var(--text)', maxWidth: 140,
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            }}>
              {tenant?.name || '...'}
            </p>
            <p style={{ fontSize: 10, color: bizInfo.color, fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
              {bizInfo.memberLabel}
            </p>
          </div>
        </div>
      </div>

      <nav style={{ flex: 1, padding: '16px 12px', display: 'flex', flexDirection: 'column', gap: 2 }}>
        <p style={{ fontFamily: 'Barlow Condensed', fontSize: 10, fontWeight: 700, letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--muted2)', padding: '4px 12px 8px' }}>Navegación</p>
        {navItems.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.end} onClick={() => setMobileOpen(false)}
            className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
            <span style={{ fontSize: 16, width: 20, textAlign: 'center', flexShrink: 0 }}>{item.icon}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div style={{ padding: '16px 12px', borderTop: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', background: 'var(--surface2)', borderRadius: 8, marginBottom: 8 }}>
          <div style={{
            width: 32, height: 32, background: `${bizInfo.color}20`,
            border: `1px solid ${bizInfo.color}30`,
            borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: bizInfo.color, fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: 14, flexShrink: 0,
          }}>
            {user?.name?.charAt(0)}
          </div>
          <div style={{ overflow: 'hidden' }}>
            <p style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.name}</p>
            <p style={{ fontSize: 11, color: 'var(--muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.email}</p>
          </div>
        </div>
        <button onClick={handleLogout} className="btn-ghost" style={{ width: '100%', justifyContent: 'flex-start' }}>↩ Cerrar Sesión</button>
      </div>
    </div>
  );

  return (
    <div style={{ display: 'flex', height: '100vh', background: 'var(--bg)', overflow: 'hidden' }}>
      <aside className="hidden lg:block" style={{ width: 220, background: 'var(--surface)', borderRight: '1px solid var(--border)', flexShrink: 0, height: '100vh', overflowY: 'auto' }}>
        <SidebarContent />
      </aside>

      {mobileOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex' }}>
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }} onClick={() => setMobileOpen(false)} />
          <aside style={{ position: 'relative', width: 220, background: 'var(--surface)', borderRight: '1px solid var(--border)', height: '100vh', overflowY: 'auto' }}>
            <SidebarContent />
          </aside>
        </div>
      )}

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
        <header className="lg:hidden" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', background: 'var(--surface)', borderBottom: '1px solid var(--border)' }}>
          <button onClick={() => setMobileOpen(true)} style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', padding: 4 }}>
            <svg width="22" height="22" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 20 }}>{bizInfo.icon}</span>
            <span style={{ fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: 18, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              {tenant?.name || '...'}
            </span>
          </div>
          <div style={{ width: 30 }} />
        </header>
        <main style={{ flex: 1, overflowY: 'auto', padding: '28px 24px' }} className="anim-fade-up">
          <Outlet />
        </main>
      </div>
    </div>
  );
}