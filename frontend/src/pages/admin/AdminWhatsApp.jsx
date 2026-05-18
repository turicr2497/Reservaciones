import { useState, useEffect, useRef } from 'react';
import { toast } from 'react-hot-toast';
import api from '../../services/api';

export default function AdminWhatsApp() {
  const [status, setStatus] = useState('loading');
  const [qrImage, setQrImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(null);
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [togglingId, setTogglingId] = useState(null);
  const qrIntervalRef = useRef(null);
  const countdownRef = useRef(null);

  // ── Status ──
  const fetchStatus = async () => {
    try {
      const r = await api.get('/whatsapp/status');
      setStatus(r.data.status);
      return r.data.status;
    } catch {
      setStatus('error');
      return 'error';
    }
  };

  // ── QR ──
  const fetchQR = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const r = await api.get('/whatsapp/qr');
      if (r.data.qr) {
        setQrImage(r.data.qr);
        setStatus('qr');
        setCountdown(20);
      } else if (!silent) {
        toast.error(r.data.message || 'No hay QR disponible aún, espera unos segundos');
        fetchStatus();
      }
    } catch {
      if (!silent) toast.error('Error al obtener QR');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const startQRAutoRefresh = () => {
    stopQRAutoRefresh();
    fetchQR(false);
    qrIntervalRef.current = setInterval(() => fetchQR(true), 20000);
    setCountdown(20);
    countdownRef.current = setInterval(() => {
      setCountdown(prev => (prev <= 1 ? 20 : prev - 1));
    }, 1000);
  };

  const stopQRAutoRefresh = () => {
    if (qrIntervalRef.current) { clearInterval(qrIntervalRef.current); qrIntervalRef.current = null; }
    if (countdownRef.current) { clearInterval(countdownRef.current); countdownRef.current = null; }
    setCountdown(null);
  };

  // ── Usuarios ──
  const fetchUsers = async () => {
    setLoadingUsers(true);
    try {
      const r = await api.get('/users?limit=100');
      // El endpoint devuelve { data: [...], total, page, limit }
      const list = r.data?.data || r.data || [];
      // Solo mostrar usuarios con rol USER
      setUsers(list.filter(u => u.role === 'USER'));
    } catch {
      toast.error('Error al cargar usuarios');
    } finally {
      setLoadingUsers(false);
    }
  };

  const toggleUser = async (userId, current) => {
    setTogglingId(userId);
    try {
      await api.patch(`/users/${userId}/whatsapp-bot`, { whatsappBot: !current });
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, whatsappBot: !current } : u));
    } catch {
      toast.error('Error al actualizar');
    } finally {
      setTogglingId(null);
    }
  };

  const toggleAll = async (value) => {
    try {
      await Promise.all(users.map(u => api.patch(`/users/${u.id}/whatsapp-bot`, { whatsappBot: value })));
      setUsers(prev => prev.map(u => ({ ...u, whatsappBot: value })));
      toast.success(value ? 'Bot activado para todos' : 'Bot desactivado para todos');
    } catch {
      toast.error('Error al actualizar');
    }
  };

  // ── Effects ──
  useEffect(() => {
    fetchStatus();
    fetchUsers();
    const interval = setInterval(fetchStatus, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (status === 'connected') { setQrImage(null); stopQRAutoRefresh(); }
  }, [status]);

  useEffect(() => () => stopQRAutoRefresh(), []);

  // ── Estilos ──
  const statusConfig = {
    connected:    { color: '#4ade80', bg: 'rgba(74,222,128,0.1)',  border: 'rgba(74,222,128,0.25)',  icon: '✅', label: 'Conectado' },
    qr:           { color: '#f5a623', bg: 'rgba(245,166,35,0.1)',  border: 'rgba(245,166,35,0.25)',  icon: '📱', label: 'Esperando escaneo' },
    disconnected: { color: 'var(--red)', bg: 'rgba(255,45,75,0.1)', border: 'rgba(255,45,75,0.25)', icon: '❌', label: 'Desconectado' },
    loading:      { color: 'var(--muted)', bg: 'var(--surface2)',   border: 'var(--border)',          icon: '⏳', label: 'Cargando...' },
    error:        { color: 'var(--red)', bg: 'rgba(255,45,75,0.1)', border: 'rgba(255,45,75,0.25)', icon: '⚠️', label: 'Error' },
  };
  const cfg = statusConfig[status] || statusConfig.disconnected;
  const showingQR = !!qrImage && status !== 'connected';
  const allOn = users.length > 0 && users.every(u => u.whatsappBot);
  const allOff = users.length > 0 && users.every(u => !u.whatsappBot);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 640 }}>
      <style>{`@keyframes spin{to{transform:rotate(360deg);}}`}</style>

      {/* Header */}
      <div>
        <h2 style={{ fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: 32, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text)', lineHeight: 1 }}>
          WhatsApp Bot
        </h2>
        <p style={{ fontSize: 13, color: 'var(--muted)', marginTop: 4 }}>Gestión del bot de WhatsApp para reservaciones</p>
      </div>

      {/* Status card */}
      <div className="card" style={{ padding: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 44, height: 44, borderRadius: 10, background: cfg.bg, border: `1px solid ${cfg.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>
              {cfg.icon}
            </div>
            <div>
              <p style={{ fontFamily: 'Barlow Condensed', fontWeight: 800, fontSize: 18, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text)' }}>Estado del Bot</p>
              <p style={{ fontSize: 13, color: cfg.color, fontWeight: 600, marginTop: 2 }}>{cfg.label}</p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 10, height: 10, borderRadius: '50%', background: cfg.color, boxShadow: `0 0 8px ${cfg.color}` }} />
            <span style={{ fontSize: 12, color: 'var(--muted)', fontFamily: 'Barlow Condensed', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              {status === 'connected' ? 'En línea' : 'Fuera de línea'}
            </span>
          </div>
        </div>
      </div>

      {/* QR Section */}
      {status !== 'connected' && (
        <div className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'center', textAlign: 'center' }}>
          <p style={{ fontFamily: 'Barlow Condensed', fontWeight: 800, fontSize: 18, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text)' }}>
            Vincular WhatsApp
          </p>
          {!showingQR && (
            <p style={{ fontSize: 13, color: 'var(--muted)', maxWidth: 400, lineHeight: 1.6 }}>
              Haz click en <strong style={{ color: 'var(--text)' }}>Iniciar vinculación</strong>. Escanea con WhatsApp → Dispositivos vinculados → Vincular dispositivo.
            </p>
          )}
          {showingQR && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
              <div style={{ background: 'white', padding: 16, borderRadius: 12 }}>
                <img src={qrImage} alt="WhatsApp QR" style={{ width: 240, height: 240, display: 'block' }} />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px', background: 'var(--surface2)', borderRadius: 8 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#f5a623', animation: 'spin 2s linear infinite' }} />
                <span style={{ fontSize: 12, color: 'var(--muted)' }}>
                  QR se actualiza en <strong style={{ color: 'var(--text)' }}>{countdown}s</strong> — escanea ahora
                </span>
              </div>
              <p style={{ fontSize: 12, color: 'var(--muted)' }}>WhatsApp → ⋮ → Dispositivos vinculados → Vincular dispositivo</p>
            </div>
          )}
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
            {!showingQR ? (
              <button className="btn-primary" onClick={startQRAutoRefresh} disabled={loading} style={{ minWidth: 180 }}>
                {loading ? (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ width: 14, height: 14, border: '2px solid white', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                    Cargando...
                  </span>
                ) : '📱 Iniciar vinculación'}
              </button>
            ) : (
              <button className="btn-secondary" onClick={() => { stopQRAutoRefresh(); setQrImage(null); }} style={{ minWidth: 120 }}>
                ✕ Cancelar
              </button>
            )}
            <button className="btn-secondary" onClick={fetchStatus} style={{ minWidth: 120 }}>🔃 Actualizar estado</button>
          </div>
        </div>
      )}

      {/* Connected info */}
      {status === 'connected' && (
        <div style={{ padding: '16px 20px', background: 'rgba(74,222,128,0.08)', border: '1px solid rgba(74,222,128,0.2)', borderRadius: 12 }}>
          <p style={{ fontFamily: 'Barlow Condensed', fontWeight: 800, fontSize: 16, textTransform: 'uppercase', color: '#4ade80', marginBottom: 8 }}>
            ✅ Bot activo y funcionando
          </p>
          <p style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.6 }}>
            El bot responde automáticamente. Los usuarios pueden escribir <strong style={{ color: 'var(--text)' }}>hola</strong> para ver el menú.
          </p>
        </div>
      )}

      {/* Usuarios */}
      <div className="card" style={{ padding: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
          <p style={{ fontFamily: 'Barlow Condensed', fontWeight: 800, fontSize: 16, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text)' }}>
            Usuarios ({users.length})
          </p>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className="btn-secondary"
              onClick={() => toggleAll(true)}
              disabled={allOn}
              style={{ fontSize: 12, padding: '6px 12px', opacity: allOn ? 0.4 : 1 }}
            >
              ✅ Activar todos
            </button>
            <button
              className="btn-secondary"
              onClick={() => toggleAll(false)}
              disabled={allOff}
              style={{ fontSize: 12, padding: '6px 12px', opacity: allOff ? 0.4 : 1 }}
            >
              ❌ Desactivar todos
            </button>
          </div>
        </div>

        {loadingUsers ? (
          <div style={{ textAlign: 'center', padding: 20, color: 'var(--muted)', fontSize: 13 }}>Cargando usuarios...</div>
        ) : users.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 20, color: 'var(--muted)', fontSize: 13 }}>No hay usuarios registrados</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {users.map(u => (
              <div key={u.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', background: 'var(--surface2)', borderRadius: 8 }}>
                <div>
                  <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>{u.name}</p>
                  <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>{u.phone || 'Sin teléfono'}</p>
                </div>
                <button
                  onClick={() => toggleUser(u.id, u.whatsappBot)}
                  disabled={togglingId === u.id}
                  style={{
                    padding: '6px 14px',
                    borderRadius: 6,
                    border: 'none',
                    cursor: togglingId === u.id ? 'not-allowed' : 'pointer',
                    fontWeight: 700,
                    fontSize: 12,
                    background: u.whatsappBot ? 'rgba(74,222,128,0.15)' : 'rgba(255,45,75,0.1)',
                    color: u.whatsappBot ? '#4ade80' : 'var(--red)',
                    opacity: togglingId === u.id ? 0.5 : 1,
                    transition: 'all 0.2s',
                  }}
                >
                  {togglingId === u.id ? '...' : u.whatsappBot ? '✅ Activo' : '❌ Inactivo'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Comandos */}
      <div className="card" style={{ padding: 20 }}>
        <p style={{ fontFamily: 'Barlow Condensed', fontWeight: 800, fontSize: 16, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text)', marginBottom: 14 }}>
          Comandos del bot
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {[
            { cmd: 'hola / menu', desc: 'Muestra el menú principal' },
            { cmd: '1', desc: 'Ver turnos disponibles esta semana' },
            { cmd: '2', desc: 'Reservar un turno (elige día y horario)' },
            { cmd: '3', desc: 'Mis reservaciones próximas' },
            { cmd: '4', desc: 'Cancelar una reservación' },
            { cmd: '0 (admin)', desc: 'Ver todas las citas de esta semana' },
          ].map(item => (
            <div key={item.cmd} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', background: 'var(--surface2)', borderRadius: 8 }}>
              <code style={{ fontFamily: 'monospace', fontSize: 13, color: 'var(--red)', background: 'rgba(255,45,75,0.1)', padding: '2px 8px', borderRadius: 4, flexShrink: 0 }}>
                {item.cmd}
              </code>
              <span style={{ fontSize: 13, color: 'var(--muted)' }}>{item.desc}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
