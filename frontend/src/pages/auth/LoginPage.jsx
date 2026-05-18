import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import useAuthStore from '../../store/authStore';
import api from '../../services/api';

const BUSINESS_INFO = {
  GYM:         { icon: '🏋️', color: 'var(--red)',  tagline: 'Entrena. Reserva. Supérate.', desc: 'Gestiona tus clases, controla tu plan semanal y mantén tu rutina de entrenamiento con un solo clic.' },
  BARBERIA:    { icon: '💈', color: '#8b5cf6',     tagline: 'Agenda. Luce. Destaca.',       desc: 'Reserva tu turno en segundos y llega siempre a tiempo a tu cita.' },
  SALON:       { icon: '💅', color: '#ec4899',     tagline: 'Bella. Relajada. Lista.',       desc: 'Tu cita de belleza a un clic de distancia.' },
  CANCHA:      { icon: '⚽', color: '#22c55e',     tagline: 'Juega. Reserva. Gana.',         desc: 'Reserva tu cancha favorita y disfruta del juego sin complicaciones.' },
  CONSULTORIO: { icon: '🏥', color: '#3b82f6',     tagline: 'Cuida. Agenda. Sana.',          desc: 'Gestiona tus citas médicas de forma fácil y rápida.' },
};

const DEFAULT_INFO = { icon: '🏢', color: 'var(--red)', tagline: 'Reserva. Gestiona. Crece.', desc: 'El sistema de reservas más fácil de usar.' };

export default function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [tenant, setTenant] = useState(null);
  const [loadingTenant, setLoadingTenant] = useState(true);
  const { login } = useAuthStore();
  const navigate = useNavigate();
  const { slug } = useParams();

  useEffect(() => {
    if (slug) {
      api.get('/tenants/public')
        .then((r) => {
          const found = r.data.find((t) => t.slug === slug);
          if (found) setTenant(found);
        })
        .catch(() => {})
        .finally(() => setLoadingTenant(false));
    } else {
      setLoadingTenant(false);
    }
  }, [slug]);

  const bizInfo = tenant ? (BUSINESS_INFO[tenant.type] || DEFAULT_INFO) : DEFAULT_INFO;
  const appName = tenant?.name || 'GymReservas';
  const appIcon = bizInfo.icon;
  const accentColor = bizInfo.color;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      toast.success(`¡Bienvenido, ${user.name.split(' ')[0]}!`);
      if (user.role === 'SUPERADMIN') navigate('/super-admin');
      else if (user.role === 'ADMIN') navigate('/admin');
      else navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Credenciales inválidas');
    } finally {
      setLoading(false);
    }
  };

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
    <div className="min-h-screen noise" style={{ background: 'var(--bg)', display: 'flex' }}>
      {/* Left panel */}
      <div className="hidden lg:flex flex-col justify-between w-[45%] relative overflow-hidden p-12"
        style={{ background: 'linear-gradient(160deg, #0F1319 0%, #080B10 60%)' }}>
        <div style={{ position: 'absolute', inset: 0, opacity: 0.04, backgroundImage: 'linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)', backgroundSize: '48px 48px' }} />
        <div style={{ position: 'absolute', bottom: '-120px', left: '-80px', width: '500px', height: '500px', background: `radial-gradient(circle, ${accentColor}25 0%, transparent 70%)`, pointerEvents: 'none' }} />

        {/* Logo */}
        <div style={{ position: 'relative' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 44, height: 44, background: accentColor, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, boxShadow: `0 8px 24px ${accentColor}66` }}>
              {appIcon}
            </div>
            <span style={{ fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: 22, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text)' }}>
              {appName}
            </span>
          </div>
        </div>

        {/* Tagline */}
        <div style={{ position: 'relative' }}>
          <p style={{ fontFamily: 'Barlow Condensed', fontSize: 11, fontWeight: 700, letterSpacing: '0.2em', textTransform: 'uppercase', color: accentColor, marginBottom: 16 }}>
            Sistema de Reservas
          </p>
          <h1 style={{ fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: 56, lineHeight: 1, textTransform: 'uppercase', color: 'var(--text)', marginBottom: 20 }}>
            {bizInfo.tagline.split('. ').map((line, i, arr) => (
              <span key={i}>
                {i === 1 ? <span style={{ color: accentColor }}>{line}.</span> : `${line}${i < arr.length - 1 ? '.' : ''}`}
                {i < arr.length - 1 && <br />}
              </span>
            ))}
          </h1>
          <p style={{ color: 'var(--muted)', fontSize: 15, lineHeight: 1.6, maxWidth: 340 }}>
            {bizInfo.desc}
          </p>
        </div>

        <div style={{ position: 'relative' }} />
      </div>

      {/* Right panel */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px 24px' }}>
        <div style={{ width: '100%', maxWidth: 400 }} className="anim-fade-up">
          {/* Mobile logo */}
          <div className="lg:hidden" style={{ textAlign: 'center', marginBottom: 32 }}>
            <div style={{ width: 52, height: 52, background: accentColor, borderRadius: 12, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, boxShadow: `0 8px 24px ${accentColor}66`, marginBottom: 12 }}>
              {appIcon}
            </div>
            <h1 style={{ fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: 28, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              {appName}
            </h1>
          </div>

          <div style={{ marginBottom: 32 }}>
            <h2 style={{ fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: 32, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text)', marginBottom: 6 }}>Iniciar Sesión</h2>
            <p style={{ color: 'var(--muted)', fontSize: 14 }}>Ingresa tus credenciales para continuar</p>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
              <label className="label">Correo electrónico</label>
              <input type="email" className="input" placeholder="tu@email.com"
                value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            </div>
            <div>
              <label className="label">Contraseña</label>
              <input type="password" className="input" placeholder="••••••••"
                value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
            </div>
            <button type="submit" disabled={loading} className="btn-primary btn-glow"
              style={{ width: '100%', padding: '13px', fontSize: 15, marginTop: 4, background: accentColor, boxShadow: `0 8px 24px ${accentColor}66` }}>
              {loading ? (
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <svg style={{ animation: 'spin 1s linear infinite', width: 16, height: 16 }} fill="none" viewBox="0 0 24 24">
                    <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path style={{ opacity: 0.75 }} fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                  </svg>
                  Ingresando...
                </span>
              ) : 'Ingresar →'}
            </button>
          </form>

          <p style={{ textAlign: 'center', color: 'var(--muted)', fontSize: 14, marginTop: 24 }}>
            ¿Sin cuenta?{' '}
            <Link to={slug ? `/${slug}/register` : '/register'} style={{ color: accentColor, fontWeight: 600, textDecoration: 'none' }}>
              Regístrate aquí
            </Link>
          </p>
        </div>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
