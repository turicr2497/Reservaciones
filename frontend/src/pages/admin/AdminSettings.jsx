// frontend/src/pages/admin/AdminSettings.jsx

import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import api from '../../services/api';

const WEEK_OPTIONS = [
  { value: '1', label: 'Solo esta semana', description: 'Los miembros solo pueden reservar en la semana actual', icon: '📅' },
  { value: '2', label: '2 semanas', description: 'Semana actual + la siguiente', icon: '📆' },
  { value: '3', label: '3 semanas', description: 'Semana actual + 2 semanas más', icon: '🗓️' },
  { value: '4', label: '4 semanas', description: 'Reservas con hasta un mes de anticipación', icon: '📋' },
];

export default function AdminSettings() {
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState('1');

  useEffect(() => {
    api.get('/settings').then((r) => {
      setSettings(r.data);
      setSelected(r.data.booking_weeks_ahead || '1');
    }).catch(() => toast.error('Error al cargar configuración'))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.post('/settings', { key: 'booking_weeks_ahead', value: selected });
      toast.success('Configuración guardada ✅');
    } catch {
      toast.error('Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
        <div style={{ width: 32, height: 32, border: '3px solid var(--border)', borderTopColor: 'var(--red)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        <style>{`@keyframes spin{to{transform:rotate(360deg);}}`}</style>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28, maxWidth: 680 }}>

      {/* Header */}
      <div>
        <h2 style={{ fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: 32, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text)', lineHeight: 1 }}>
          Configuración
        </h2>
        <p style={{ fontSize: 13, color: 'var(--muted)', marginTop: 4 }}>
          Ajustes generales del sistema de reservas
        </p>
      </div>

      {/* Booking weeks ahead */}
      <div className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Section header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, paddingBottom: 16, borderBottom: '1px solid var(--border)' }}>
          <div style={{
            width: 40, height: 40, borderRadius: 10, flexShrink: 0,
            background: 'rgba(255,45,75,0.1)', border: '1px solid rgba(255,45,75,0.2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18,
          }}>⏳</div>
          <div>
            <p style={{ fontFamily: 'Barlow Condensed', fontWeight: 800, fontSize: 18, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text)' }}>
              Ventana de reservas
            </p>
            <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
              Cuántas semanas hacia adelante pueden reservar los miembros
            </p>
          </div>
        </div>

        {/* Options */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {WEEK_OPTIONS.map((opt) => {
            const isSelected = selected === opt.value;
            return (
              <button
                key={opt.value}
                onClick={() => setSelected(opt.value)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 14,
                  padding: '14px 16px', borderRadius: 10, textAlign: 'left',
                  cursor: 'pointer', transition: 'all 0.15s',
                  background: isSelected ? 'rgba(255,45,75,0.08)' : 'var(--surface2)',
                  border: `1px solid ${isSelected ? 'var(--red)' : 'var(--border)'}`,
                  boxShadow: isSelected ? '0 0 0 1px rgba(255,45,75,0.15)' : 'none',
                }}
              >
                {/* Radio circle */}
                <div style={{
                  width: 18, height: 18, borderRadius: '50%', flexShrink: 0,
                  border: `2px solid ${isSelected ? 'var(--red)' : 'var(--border2)'}`,
                  background: isSelected ? 'var(--red)' : 'transparent',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  transition: 'all 0.15s',
                }}>
                  {isSelected && <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'white' }} />}
                </div>

                <span style={{ fontSize: 22 }}>{opt.icon}</span>

                <div style={{ flex: 1 }}>
                  <p style={{
                    fontFamily: 'Barlow Condensed', fontWeight: 800, fontSize: 16,
                    textTransform: 'uppercase', letterSpacing: '0.03em',
                    color: isSelected ? 'var(--text)' : 'var(--text)',
                  }}>{opt.label}</p>
                  <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>{opt.description}</p>
                </div>

                {isSelected && (
                  <span style={{
                    fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: 11,
                    textTransform: 'uppercase', letterSpacing: '0.08em',
                    color: 'var(--red)', background: 'rgba(255,45,75,0.12)',
                    padding: '3px 10px', borderRadius: 99,
                    border: '1px solid rgba(255,45,75,0.25)',
                  }}>Activo</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Save button */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 8, borderTop: '1px solid var(--border)' }}>
          <button
            className="btn-primary"
            onClick={handleSave}
            disabled={saving}
            style={{ minWidth: 140 }}
          >
            {saving ? 'Guardando...' : '💾 Guardar cambios'}
          </button>
        </div>
      </div>

      {/* Info card */}
      <div style={{
        padding: '12px 16px', borderRadius: 10,
        background: 'rgba(59,130,246,0.06)', border: '1px solid rgba(59,130,246,0.15)',
        display: 'flex', gap: 10, alignItems: 'flex-start',
      }}>
        <span style={{ fontSize: 16, flexShrink: 0 }}>ℹ️</span>
        <p style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.6 }}>
          Este ajuste aplica inmediatamente para todos los miembros. Si configuras 2 semanas, los miembros podrán reservar clases de la semana actual y la siguiente al mismo tiempo.
        </p>
      </div>
    </div>
  );
}
