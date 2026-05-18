import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import useAuthStore from '../../store/authStore';
import api from '../../services/api';

export default function RegisterPage() {
  const { slug } = useParams(); // slug desde /:slug/register
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' });
  const [tenants, setTenants] = useState([]);
  const [selectedTenantId, setSelectedTenantId] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingTenants, setLoadingTenants] = useState(true);
  const { register } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    // Cargar negocios activos
    api.get('/tenants/public').then((r) => {
      setTenants(r.data);
      // Si hay slug en la URL, preseleccionar ese tenant
      if (slug) {
        const match = r.data.find((t) => t.slug === slug);
        if (match) setSelectedTenantId(match.id.toString());
      }
    }).catch(() => {
      toast.error('Error al cargar negocios');
    }).finally(() => setLoadingTenants(false));
  }, [slug]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedTenantId) return toast.error('Selecciona un negocio');
    setLoading(true);
    try {
      await register({ ...form, tenantId: selectedTenantId });
      toast.success('¡Cuenta creada exitosamente!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al registrarse');
    } finally {
      setLoading(false);
    }
  };

  const selectedTenant = tenants.find((t) => t.id.toString() === selectedTenantId);

  const BUSINESS_ICONS = { GYM: '🏋️', BARBERIA: '💈', SALON: '💅', CANCHA: '⚽', CONSULTORIO: '🏥' };

  return (
    <div className="min-h-screen noise" style={{ background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px 24px' }}>
      <div style={{ width: '100%', maxWidth: 440 }}>

        {/* Logo / negocio seleccionado */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{
            width: 56, height: 56, background: 'var(--red)', borderRadius: 14,
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 28, boxShadow: '0 8px 24px rgba(255,45,75,0.4)', marginBottom: 12,
          }}>
            {selectedTenant ? (BUSINESS_ICONS[selectedTenant.type] || '🏢') : '🏢'}
          </div>
          <h1 style={{ fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: 28, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text)', lineHeight: 1 }}>
            {selectedTenant ? selectedTenant.name : 'Crear cuenta'}
          </h1>
          {selectedTenant && (
            <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>Regístrate en este negocio</p>
          )}
        </div>

        <div className="card">
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Selector de negocio — oculto si ya viene por slug */}
            {!slug && (
              <div>
                <label className="label">Negocio</label>
                {loadingTenants ? (
                  <div style={{ padding: '10px 0', color: 'var(--muted)', fontSize: 13 }}>Cargando negocios...</div>
                ) : (
                  <select
                    className="input"
                    value={selectedTenantId}
                    onChange={(e) => setSelectedTenantId(e.target.value)}
                    required
                  >
                    <option value="">Selecciona un negocio...</option>
                    {tenants.map((t) => (
                      <option key={t.id} value={t.id}>
                        {BUSINESS_ICONS[t.type] || '🏢'} {t.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            {/* Si viene por slug pero no encontró el tenant */}
            {slug && !loadingTenants && !selectedTenant && (
              <div style={{ padding: '10px 14px', background: 'rgba(255,45,75,0.08)', border: '1px solid rgba(255,45,75,0.2)', borderRadius: 8, fontSize: 13, color: 'var(--red)' }}>
                ⚠️ Negocio "{slug}" no encontrado
              </div>
            )}

            <div>
              <label className="label">Nombre completo</label>
              <input type="text" className="input" placeholder="Juan Pérez" value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>

            <div>
              <label className="label">Correo electrónico</label>
              <input type="email" className="input" placeholder="tu@email.com" value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            </div>

            <div>
              <label className="label">Teléfono (opcional)</label>
              <input type="tel" className="input" placeholder="+506 8888-0000" value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>

            <div>
              <label className="label">Contraseña</label>
              <input type="password" className="input" placeholder="Mínimo 6 caracteres" value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={6} />
            </div>

            <button
              type="submit"
              disabled={loading || !selectedTenantId}
              className="btn-primary btn-glow"
              style={{ width: '100%', padding: '13px', fontSize: 15, marginTop: 4 }}
            >
              {loading ? 'Creando cuenta...' : 'Crear Cuenta →'}
            </button>
          </form>

          <p style={{ textAlign: 'center', color: 'var(--muted)', fontSize: 14, marginTop: 20 }}>
            ¿Ya tienes cuenta?{' '}
            <Link
              to={slug ? `/${slug}/login` : '/login'}
              style={{ color: 'var(--red)', fontWeight: 600, textDecoration: 'none' }}
            >
              Inicia sesión
            </Link>
          </p>
        </div>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
