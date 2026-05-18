import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import api from '../../services/api';

const typeLabels = {
  RESERVATION_CONFIRMATION: '✅ Confirmación de Reservación',
  RESERVATION_CANCELLATION: '❌ Cancelación de Reservación',
  SUBSCRIPTION_EXPIRY: '⚠️ Aviso de Vencimiento',
  RESERVATION_REMINDER: '🔔 Recordatorio de Reservación',
};

const typeDescriptions = {
  RESERVATION_CONFIRMATION: 'Se envía cuando un usuario confirma una reservación.',
  RESERVATION_CANCELLATION: 'Se envía cuando se cancela una reservación.',
  SUBSCRIPTION_EXPIRY: 'Se envía 3 días antes de que venza la suscripción.',
  RESERVATION_REMINDER: 'Se envía el día anterior a la reservación.',
};

export default function AdminEmailTemplates() {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ subject: '', body: '' });
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(null); // id del template que se está probando
  const [activeTab, setActiveTab] = useState('preview');

  const fetch = () => {
    api.get('/email-templates').then((r) => setTemplates(r.data)).catch(console.error).finally(() => setLoading(false));
  };

  useEffect(() => { fetch(); }, []);

  const openEdit = (t) => {
    setEditing(t);
    setForm({ subject: t.subject, body: t.body });
    setActiveTab('editor');
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put(`/email-templates/${editing.id}`, form);
      toast.success('Template actualizado');
      setEditing(null);
      fetch();
    } catch {
      toast.error('Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (t) => {
    try {
      const res = await api.patch(`/email-templates/${t.id}/toggle`);
      toast.success(res.data.isActive ? 'Template activado' : 'Template desactivado');
      fetch();
    } catch {
      toast.error('Error');
    }
  };

  const handleTest = async (t) => {
    setTesting(t.id);
    try {
      const res = await api.post(`/email-templates/${t.id}/test`);
      toast.success(res.data.message);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al enviar prueba. Verifica el .env');
    } finally {
      setTesting(null);
    }
  };

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
      <div style={{ width: 36, height: 36, border: '3px solid var(--border)', borderTopColor: 'var(--red)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      <style>{`@keyframes spin{to{transform:rotate(360deg);}}`}</style>
    </div>
  );

  // Vista de edición
  if (editing) return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <style>{`@keyframes spin{to{transform:rotate(360deg);}}`}</style>

      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <button onClick={() => setEditing(null)} className="btn-secondary" style={{ padding: '8px 16px' }}>← Volver</button>
        <div style={{ flex: 1 }}>
          <h2 style={{ fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: 24, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{typeLabels[editing.type]}</h2>
          <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>{typeDescriptions[editing.type]}</p>
        </div>
        {/* Botón Probar en vista edición */}
        <button
          onClick={() => handleTest(editing)}
          disabled={testing === editing.id}
          className="btn-secondary"
          style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 18px', border: '1px solid rgba(255,45,75,0.3)', color: 'var(--red)' }}
        >
          {testing === editing.id ? (
            <>
              <div style={{ width: 14, height: 14, border: '2px solid var(--red)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
              Enviando...
            </>
          ) : (
            <> 🧪 Probar Template </>
          )}
        </button>
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <label className="label">Asunto del correo</label>
          <input className="input" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
        </div>

        <div style={{ display: 'flex', gap: 8, borderBottom: '1px solid var(--border)', paddingBottom: 12 }}>
          {['editor', 'preview'].map((tab) => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              style={{
                padding: '6px 16px', borderRadius: 6, fontFamily: 'Barlow Condensed', fontWeight: 700,
                fontSize: 13, letterSpacing: '0.06em', textTransform: 'uppercase', cursor: 'pointer', border: 'none',
                background: activeTab === tab ? 'var(--red)' : 'var(--surface3)',
                color: activeTab === tab ? 'white' : 'var(--muted)',
                transition: 'all 0.15s',
              }}>
              {tab === 'editor' ? '✏️ Editor HTML' : '👁 Vista Previa'}
            </button>
          ))}
        </div>

        {activeTab === 'editor' ? (
          <div>
            <label className="label">Cuerpo HTML</label>
            <p style={{ fontSize: 11, color: 'var(--muted2)', marginBottom: 8, fontFamily: 'monospace' }}>
              Variables: {`{{userName}} {{date}} {{scheduleLabel}} {{planName}} {{endDate}} {{daysLeft}} {{frontendUrl}}`}
            </p>
            <textarea className="input" style={{ minHeight: 420, fontFamily: 'monospace', fontSize: 12, resize: 'vertical' }}
              value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
          </div>
        ) : (
          <div>
            <label className="label">Vista previa (con datos de ejemplo)</label>
            <div style={{ background: 'white', borderRadius: 8, overflow: 'hidden', marginTop: 8 }}>
              <iframe
                srcDoc={form.body
                  .replaceAll('{{userName}}', 'Carlos Rodríguez')
                  .replaceAll('{{date}}', 'Lunes, 15 de Enero 2024')
                  .replaceAll('{{scheduleLabel}}', '6:00 AM (06:00 - 07:00)')
                  .replaceAll('{{planName}}', 'Plan Estándar')
                  .replaceAll('{{endDate}}', '15/02/2024')
                  .replaceAll('{{daysLeft}}', '3')
                  .replaceAll('{{frontendUrl}}', '#')}
                style={{ width: '100%', height: 500, border: 'none' }}
                title="Email preview"
              />
            </div>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
        <button onClick={() => setEditing(null)} className="btn-secondary">Cancelar</button>
        <button onClick={handleSave} disabled={saving} className="btn-primary">
          {saving ? 'Guardando...' : '💾 Guardar Template'}
        </button>
      </div>
    </div>
  );

  // Vista principal — lista de templates
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <style>{`@keyframes spin{to{transform:rotate(360deg);}}`}</style>

      <div>
        <h2 style={{ fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: 32, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Email Templates</h2>
        <p style={{ fontSize: 13, color: 'var(--muted)', marginTop: 2 }}>Gestión de plantillas de correo electrónico</p>
      </div>

      {/* Info box */}
      <div style={{ background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)', borderRadius: 10, padding: '12px 16px', display: 'flex', gap: 10, alignItems: 'flex-start' }}>
        <span style={{ fontSize: 16, flexShrink: 0 }}>ℹ️</span>
        <p style={{ fontSize: 13, color: '#93c5fd', lineHeight: 1.5 }}>
          El botón <strong>🧪 Probar</strong> envía el correo con datos de ejemplo al email del administrador. Asegúrate de configurar <code style={{ fontFamily: 'monospace', background: 'rgba(255,255,255,0.1)', padding: '1px 6px', borderRadius: 4 }}>EMAIL_USER</code> y <code style={{ fontFamily: 'monospace', background: 'rgba(255,255,255,0.1)', padding: '1px 6px', borderRadius: 4 }}>EMAIL_PASS</code> en el archivo <code style={{ fontFamily: 'monospace', background: 'rgba(255,255,255,0.1)', padding: '1px 6px', borderRadius: 4 }}>.env</code> del backend.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 16 }}>
        {templates.map((t) => (
          <div key={t.id} className="card" style={{ opacity: t.isActive ? 1 : 0.6, display: 'flex', flexDirection: 'column', gap: 0 }}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 10 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <h3 style={{ fontFamily: 'Barlow Condensed', fontWeight: 800, fontSize: 16, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text)' }}>{typeLabels[t.type]}</h3>
                <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>{typeDescriptions[t.type]}</p>
              </div>
              <span className={`badge ${t.isActive ? 'badge-active' : 'badge-expired'}`} style={{ flexShrink: 0, marginLeft: 8 }}>
                {t.isActive ? 'Activo' : 'Inactivo'}
              </span>
            </div>

            {/* Subject preview */}
            <p style={{ fontSize: 12, color: 'var(--muted)', background: 'var(--surface2)', padding: '8px 12px', borderRadius: 6, fontFamily: 'monospace', marginBottom: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              📧 {t.subject}
            </p>

            {/* Actions */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {/* Editar */}
              <button onClick={() => openEdit(t)} className="btn-secondary" style={{ flex: 1, minWidth: 80, padding: '8px', fontSize: 13 }}>
                ✏️ Editar
              </button>

              {/* Probar */}
              <button
                onClick={() => handleTest(t)}
                disabled={testing === t.id}
                style={{
                  flex: 1, minWidth: 80, padding: '8px', fontSize: 13,
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                  background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.25)',
                  color: '#60a5fa', borderRadius: 8, cursor: testing === t.id ? 'not-allowed' : 'pointer',
                  fontFamily: 'Barlow Condensed', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase',
                  opacity: testing === t.id ? 0.7 : 1, transition: 'all 0.15s',
                }}
              >
                {testing === t.id ? (
                  <div style={{ width: 12, height: 12, border: '2px solid #60a5fa', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                ) : '🧪'}
                {testing === t.id ? 'Enviando...' : 'Probar'}
              </button>

              {/* Activar/Desactivar */}
              <button
                onClick={() => handleToggle(t)}
                style={{
                  padding: '8px 12px', fontSize: 13, borderRadius: 8, cursor: 'pointer', border: 'none',
                  display: 'inline-flex', alignItems: 'center', gap: 4,
                  fontFamily: 'Barlow Condensed', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase',
                  background: t.isActive ? 'rgba(245,166,35,0.1)' : 'rgba(34,197,94,0.1)',
                  color: t.isActive ? '#f5a623' : '#4ade80',
                  transition: 'all 0.15s',
                }}>
                {t.isActive ? '⏸' : '▶'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
