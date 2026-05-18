import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import api from '../../services/api';
import useAuthStore from '../../store/authStore';

const DAYS = [
  { value: '1', short: 'LUN', long: 'Lunes' },
  { value: '2', short: 'MAR', long: 'Martes' },
  { value: '3', short: 'MIÉ', long: 'Miércoles' },
  { value: '4', short: 'JUE', long: 'Jueves' },
  { value: '5', short: 'VIE', long: 'Viernes' },
  { value: '6', short: 'SÁB', long: 'Sábado' },
  { value: '0', short: 'DOM', long: 'Domingo' },
];

// Capacidad por defecto según tipo de negocio
const DEFAULT_CAPACITY_BY_TYPE = {
  GYM: 20, BARBERIA: 1, SALON: 1, CANCHA: 10, CONSULTORIO: 1,
};

const parseDays = (daysStr) => (daysStr || '1,2,3,4,5').split(',').map((d) => d.trim()).filter(Boolean);
const formatDays = (arr) => arr.join(',');

const DayPills = ({ daysStr }) => {
  const active = parseDays(daysStr);
  return (
    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
      {DAYS.map((d) => (
        <span key={d.value} className={`day-pill ${active.includes(d.value) ? 'day-pill-on' : 'day-pill-off'}`}>
          {d.short.charAt(0)}
        </span>
      ))}
    </div>
  );
};

export default function AdminSchedules() {
  const { user } = useAuthStore();
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(null);
  const [selected, setSelected] = useState(null);
  const [saving, setSaving] = useState(false);
  const [tenantType, setTenantType] = useState('GYM');

  useEffect(() => {
    // Obtener tipo de negocio
    api.get('/tenants/public').then((r) => {
      const t = r.data.find((t) => t.id === user?.tenantId);
      if (t) setTenantType(t.type);
    }).catch(() => {});
  }, [user]);

  const getEmptyForm = () => ({
    label: '',
    startTime: '08:00',
    endTime: '09:00',
    maxCapacity: DEFAULT_CAPACITY_BY_TYPE[tenantType] || 1,
    days: ['1', '2', '3', '4', '5', '6'],
    isActive: true,
  });

  const fetch = () => {
    api.get('/schedules').then((r) => setSchedules(r.data)).catch(console.error).finally(() => setLoading(false));
  };

  useEffect(() => { fetch(); }, []);

  const openCreate = () => { setForm(getEmptyForm()); setSelected(null); setModal(true); };
  const openEdit = (s) => {
    setForm({ ...s, days: parseDays(s.days) });
    setSelected(s);
    setModal(true);
  };

  const toggleDay = (val) => {
    setForm((f) => ({
      ...f,
      days: f.days.includes(val) ? f.days.filter((d) => d !== val) : [...f.days, val],
    }));
  };

  const handleSave = async () => {
    if (form.days.length === 0) return toast.error('Selecciona al menos un día');
    setSaving(true);
    try {
      const payload = { ...form, days: formatDays(form.days) };
      if (selected) {
        await api.put(`/schedules/${selected.id}`, payload);
        toast.success('Horario actualizado');
      } else {
        await api.post('/schedules', payload);
        toast.success('Horario creado');
      }
      setModal(false);
      fetch();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (s) => {
    try {
      await api.put(`/schedules/${s.id}`, { isActive: !s.isActive });
      toast.success(s.isActive ? 'Desactivado' : 'Activado');
      fetch();
    } catch { toast.error('Error'); }
  };

  const handleDelete = async (s) => {
    if (!confirm(`¿Eliminar el horario "${s.label}"?`)) return;
    try {
      await api.delete(`/schedules/${s.id}`);
      toast.success('Horario eliminado');
      fetch();
    } catch { toast.error('Error al eliminar'); }
  };

  const isBarberia = ['BARBERIA', 'SALON', 'CONSULTORIO'].includes(tenantType);
  const scheduleLabel = isBarberia ? 'Turno' : 'Horario';
  const capacityLabel = isBarberia ? 'Cupos por turno' : 'Capacidad máxima';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <style>{`@keyframes spin{to{transform:rotate(360deg);}}`}</style>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: 32, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            {isBarberia ? 'Turnos' : 'Horarios'}
          </h2>
          <p style={{ fontSize: 13, color: 'var(--muted)', marginTop: 2 }}>
            {isBarberia ? 'Turnos disponibles por día' : 'Horarios disponibles y sus días de operación'}
          </p>
        </div>
        <button onClick={openCreate} className="btn-primary">+ Nuevo {scheduleLabel}</button>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
          <div style={{ width: 36, height: 36, border: '3px solid var(--border)', borderTopColor: 'var(--red)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
          {schedules.map((s) => (
            <div key={s.id} className="card" style={{ opacity: s.isActive ? 1 : 0.5, display: 'flex', flexDirection: 'column', gap: 0 }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
                <div>
                  <p style={{ fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: 24, color: 'var(--text)', lineHeight: 1 }}>{s.label}</p>
                  <p style={{ fontSize: 12, color: 'var(--muted)', fontFamily: 'monospace', marginTop: 4 }}>{s.startTime} — {s.endTime}</p>
                </div>
                <span className={`badge ${s.isActive ? 'badge-active' : 'badge-expired'}`}>{s.isActive ? 'Activo' : 'Inactivo'}</span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <div style={{ width: 28, height: 28, background: 'rgba(255,45,75,0.1)', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13 }}>
                  {isBarberia ? '✂️' : '👥'}
                </div>
                <span style={{ fontSize: 13, color: 'var(--muted)' }}>
                  {capacityLabel}: <strong style={{ color: 'var(--text)' }}>{s.maxCapacity} {isBarberia ? 'persona' : 'personas'}{s.maxCapacity !== 1 ? 's' : ''}</strong>
                </span>
              </div>

              <div style={{ marginBottom: 16 }}>
                <p style={{ fontFamily: 'Barlow Condensed', fontSize: 10, fontWeight: 700, letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--muted2)', marginBottom: 8 }}>Días activos</p>
                <DayPills daysStr={s.days} />
              </div>

              <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 14, borderTop: '1px solid var(--border)' }}>
                <button onClick={() => openEdit(s)} className="btn-secondary" style={{ flex: 1, padding: '8px', fontSize: 13 }}>✏ Editar</button>
                <button onClick={() => handleToggle(s)} className="btn-ghost" style={{ padding: '8px 12px', fontSize: 13, background: 'var(--surface2)', border: '1px solid var(--border)' }}>
                  {s.isActive ? '⏸' : '▶'}
                </button>
                <button onClick={() => handleDelete(s)} className="btn-danger" style={{ padding: '8px 12px', fontSize: 13 }}>🗑</button>
              </div>
            </div>
          ))}
          {!schedules.length && (
            <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: 60, color: 'var(--muted)' }}>
              <p style={{ fontSize: 40, marginBottom: 12 }}>{isBarberia ? '✂️' : '🕐'}</p>
              <p style={{ fontFamily: 'Barlow Condensed', fontSize: 18, fontWeight: 700, textTransform: 'uppercase' }}>
                No hay {isBarberia ? 'turnos' : 'horarios'}
              </p>
              <p style={{ fontSize: 13, marginTop: 4 }}>Crea el primero con el botón de arriba</p>
            </div>
          )}
        </div>
      )}

      {/* Modal */}
      {modal && form && (
        <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && setModal(false)}>
          <div className="modal-box" style={{ maxWidth: 520 }}>
            <h3 style={{ fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: 24, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 24 }}>
              {selected ? `Editar ${scheduleLabel}` : `Nuevo ${scheduleLabel}`}
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div>
                <label className="label">Etiqueta (ej: 9:00 AM)</label>
                <input className="input" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder="9:00 AM" />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label className="label">Hora inicio</label>
                  <input type="time" className="input" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
                </div>
                <div>
                  <label className="label">Hora fin</label>
                  <input type="time" className="input" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} />
                </div>
              </div>

              <div>
                <label className="label">{capacityLabel}</label>
                <input type="number" className="input" value={form.maxCapacity} min={1} max={500}
                  onChange={(e) => setForm({ ...form, maxCapacity: parseInt(e.target.value) })} />
                {isBarberia && (
                  <p style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>
                    💡 Para barbería se recomienda 1 persona por turno
                  </p>
                )}
              </div>

              <div>
                <label className="label">Días de operación</label>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
                  {DAYS.map((d) => {
                    const on = form.days.includes(d.value);
                    return (
                      <button key={d.value} type="button" onClick={() => toggleDay(d.value)}
                        style={{
                          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                          padding: '10px 12px', borderRadius: 8, cursor: 'pointer', transition: 'all 0.15s',
                          background: on ? 'var(--red)' : 'var(--surface3)',
                          border: `1px solid ${on ? 'var(--red)' : 'var(--border)'}`,
                          color: on ? 'white' : 'var(--muted)',
                          fontFamily: 'Barlow Condensed', fontWeight: 800, fontSize: 13, letterSpacing: '0.06em',
                          boxShadow: on ? '0 4px 16px rgba(255,45,75,0.3)' : 'none',
                          minWidth: 52,
                        }}>
                        <span style={{ fontSize: 18 }}>
                          {d.value === '0' ? '☀' : d.value === '6' ? '✂️' : isBarberia ? '✂️' : '💪'}
                        </span>
                        {d.short}
                      </button>
                    );
                  })}
                </div>
                {form.days.length === 0 && (
                  <p style={{ fontSize: 12, color: 'var(--red)', marginTop: 6 }}>⚠ Selecciona al menos un día</p>
                )}
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                <div onClick={() => setForm({ ...form, isActive: !form.isActive })}
                  style={{ width: 40, height: 22, borderRadius: 99, background: form.isActive ? 'var(--red)' : 'var(--surface3)', border: `1px solid ${form.isActive ? 'var(--red)' : 'var(--border)'}`, position: 'relative', transition: 'all 0.2s', cursor: 'pointer' }}>
                  <div style={{ position: 'absolute', top: 2, left: form.isActive ? 20 : 2, width: 16, height: 16, borderRadius: '50%', background: 'white', transition: 'left 0.2s', boxShadow: '0 1px 4px rgba(0,0,0,0.3)' }} />
                </div>
                <span style={{ fontSize: 14, color: 'var(--text)' }}>{scheduleLabel} activo</span>
              </label>
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: 28 }}>
              <button onClick={() => setModal(false)} className="btn-secondary" style={{ flex: 1 }}>Cancelar</button>
              <button onClick={handleSave} disabled={saving || form.days.length === 0} className="btn-primary" style={{ flex: 1 }}>
                {saving ? 'Guardando...' : `Guardar ${scheduleLabel}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}