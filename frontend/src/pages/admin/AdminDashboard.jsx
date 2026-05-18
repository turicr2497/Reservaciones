import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import api from '../../services/api';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

const S = {
  page: { display: 'flex', flexDirection: 'column', gap: 24 },
  header: { display: 'flex', flexDirection: 'column', gap: 4 },
  title: { fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: 32, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text)' },
  sub: { fontSize: 13, color: 'var(--muted)' },
  grid4: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16 },
  grid2: { display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20 },
};

const StatCard = ({ label, value, icon, color = 'var(--red)' }) => (
  <div className="stat-card" style={{ animation: 'fadeUp 0.4s ease forwards' }}>
    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
      <div>
        <p style={{ fontFamily: 'Barlow Condensed', fontSize: 11, fontWeight: 700, letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--muted)', marginBottom: 8 }}>{label}</p>
        <p style={{ fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: 40, lineHeight: 1, color: 'var(--text)' }}>{value ?? '—'}</p>
      </div>
      <div style={{ width: 40, height: 40, background: `${color}18`, border: `1px solid ${color}30`, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>
        {icon}
      </div>
    </div>
  </div>
);

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: 'var(--surface2)', border: '1px solid var(--border2)', borderRadius: 8, padding: '10px 14px' }}>
      <p style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 4 }}>{label}</p>
      <p style={{ fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: 22, color: 'var(--red)' }}>{payload[0].value}</p>
    </div>
  );
};

const statusStyle = { CONFIRMED: 'badge badge-confirmed', CANCELLED: 'badge badge-cancelled', ATTENDED: 'badge badge-attended' };
const statusLabel = { CONFIRMED: 'Confirmada', CANCELLED: 'Cancelada', ATTENDED: 'Asistida' };

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/stats').then((r) => setStats(r.data)).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300 }}>
      <div style={{ width: 36, height: 36, border: '3px solid var(--border)', borderTopColor: 'var(--red)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } } @keyframes fadeUp { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }`}</style>
    </div>
  );

  return (
    <div style={S.page}>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } } @keyframes fadeUp { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }`}</style>
      <div style={S.header}>
        <h2 style={S.title}>Dashboard</h2>
        <p style={S.sub}>Resumen operacional del gimnasio</p>
      </div>

      <div style={S.grid4} className="stagger anim-fade-up">
        <StatCard label="Total Usuarios" value={stats?.totalUsers} icon="👥" />
        <StatCard label="Suscripciones Activas" value={stats?.activeSubscriptions} icon="💳" color="#22c55e" />
        <StatCard label="Reservas Hoy" value={stats?.todayReservations} icon="📅" color="#3b82f6" />
        <StatCard label="Reservas Este Mes" value={stats?.monthReservations} icon="📊" color="#f5a623" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,2fr) minmax(0,1fr)', gap: 20 }}>
        {/* Chart */}
        <div className="card">
          <p style={{ fontFamily: 'Barlow Condensed', fontWeight: 800, fontSize: 16, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 20, color: 'var(--text)' }}>Reservaciones — Últimos 7 días</p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={stats?.last7Days || []} barSize={28}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="date" tick={{ fill: 'var(--muted)', fontSize: 11, fontFamily: 'Barlow Condensed', fontWeight: 700 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'var(--muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,45,75,0.06)' }} />
              <Bar dataKey="count" name="Reservaciones" fill="var(--red)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Quick stats */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
          <p style={{ fontFamily: 'Barlow Condensed', fontWeight: 800, fontSize: 16, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 20, color: 'var(--text)' }}>Resumen</p>
          {[
            { label: 'Planes Activos', value: stats?.totalPlans, color: 'var(--red)' },
            { label: 'Tasa de Ocupación', value: stats?.todayReservations > 0 ? `${Math.round((stats.todayReservations / (stats.totalPlans * 10)) * 100)}%` : '0%', color: '#22c55e' },
            { label: 'Reservas/Usuario', value: stats?.totalUsers > 0 ? (stats.monthReservations / stats.totalUsers).toFixed(1) : '0', color: '#3b82f6' },
          ].map((item) => (
            <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 0', borderBottom: '1px solid var(--border)' }}>
              <p style={{ fontSize: 13, color: 'var(--muted)' }}>{item.label}</p>
              <p style={{ fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: 22, color: item.color }}>{item.value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Recent reservations */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)' }}>
          <p style={{ fontFamily: 'Barlow Condensed', fontWeight: 800, fontSize: 16, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text)' }}>Actividad Reciente</p>
        </div>
        <div>
          {stats?.recentReservations?.map((r, i) => (
            <div key={r.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 24px', borderBottom: i < stats.recentReservations.length - 1 ? '1px solid var(--border)' : 'none' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 34, height: 34, background: 'rgba(255,45,75,0.1)', border: '1px solid rgba(255,45,75,0.2)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: 14, color: 'var(--red)', flexShrink: 0 }}>
                  {r.user.name.charAt(0)}
                </div>
                <div>
                  <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>{r.user.name}</p>
                  <p style={{ fontSize: 12, color: 'var(--muted)' }}>{r.schedule.label} · {format(new Date(r.date), 'dd MMM', { locale: es })}</p>
                </div>
              </div>
              <span className={statusStyle[r.status] || 'badge badge-cancelled'}>{statusLabel[r.status] || r.status}</span>
            </div>
          ))}
          {!stats?.recentReservations?.length && (
            <p style={{ textAlign: 'center', padding: '32px', color: 'var(--muted)', fontSize: 14 }}>Sin actividad reciente</p>
          )}
        </div>
      </div>
    </div>
  );
}
