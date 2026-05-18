import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import api from '../../services/api';

const BUSINESS_TYPES = {
  GYM: { label: 'Gym / CrossFit', icon: '🏋️', color: '#ef4444' },
  BARBERIA: { label: 'Barbería', icon: '💈', color: '#8b5cf6' },
  SALON: { label: 'Salón de belleza', icon: '💅', color: '#ec4899' },
  CANCHA: { label: 'Cancha deportiva', icon: '⚽', color: '#22c55e' },
  CONSULTORIO: { label: 'Consultorio', icon: '🏥', color: '#3b82f6' },
};

const EMPTY = {
  name: '', slug: '', type: 'GYM', email: '', phone: '', address: '',
  timezone: 'America/Costa_Rica', adminPassword: '',
};

export default function SuperAdminDashboard() {
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editTenant, setEditTenant] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [adminPassword, setAdminPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchTenants = async () => {
    try {
      const r = await api.get('/tenants');
      setTenants(r.data);
    } catch {
      toast.error('Error al cargar negocios');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchTenants(); }, []);

  const generateSlug = (name) =>
    name.toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();

  const handleNameChange = (e) => {
    const name = e.target.value;
    // En edición, actualizar slug automáticamente igual que al crear
    setForm({ ...form, name, slug: generateSlug(name) });
  };

  const handleSave = async () => {
    if (!form.name || !form.slug) return toast.error('Nombre y slug son requeridos');
    setSaving(true);
    try {
      if (modal === 'edit' && editTenant) {
        await api.patch(`/tenants/${editTenant.id}`, form);
        // Si se ingresó una nueva contraseña, actualizar el admin del tenant
        if (adminPassword.trim()) {
          const usersResp = await api.get(`/tenants/${editTenant.id}/admin`);
          if (usersResp.data?.id) {
            await api.put(`/users/${usersResp.data.id}`, { password: adminPassword });
          }
        }
        toast.success('Negocio actualizado');
      } else {
        if (!form.adminPassword) return toast.error('La contraseña del admin es requerida');
        const newTenant = await api.post('/tenants', form);
        // Crear usuario admin automáticamente
        await api.post('/tenants/create-admin', {
          tenantId: newTenant.data.id,
          name: form.name + ' Admin',
          email: form.email,
          password: form.adminPassword,
        });
        toast.success('Negocio y admin creados exitosamente');
      }
      setModal(false);
      setEditTenant(null);
      setForm(EMPTY);
      fetchTenants();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (tenant) => {
    setEditTenant(tenant);
    setForm({
      name: tenant.name,
      slug: tenant.slug,
      type: tenant.type,
      email: tenant.email || '',
      phone: tenant.phone || '',
      address: tenant.address || '',
      timezone: tenant.timezone || 'America/Costa_Rica',
    });
    setAdminPassword('');
    setShowPassword(false);
    setModal('edit');
  };

  const handleToggle = async (tenant) => {
    try {
      await api.patch(`/tenants/${tenant.id}`, { isActive: !tenant.isActive });
      toast.success(tenant.isActive ? 'Negocio desactivado' : 'Negocio activado');
      fetchTenants();
    } catch {
      toast.error('Error al actualizar');
    }
  };

  const handleDelete = async (tenant) => {
    if (!confirm(`¿Eliminar "${tenant.name}"? Esta acción no se puede deshacer.`)) return;
    try {
      await api.delete(`/tenants/${tenant.id}`);
      toast.success('Negocio eliminado');
      fetchTenants();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al eliminar');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      <style>{`@keyframes spin{to{transform:rotate(360deg);}}`}</style>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: 32, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text)', lineHeight: 1 }}>
            Negocios registrados
          </h2>
          <p style={{ fontSize: 13, color: 'var(--muted)', marginTop: 4 }}>
            {tenants.length} negocio{tenants.length !== 1 ? 's' : ''} en el sistema
          </p>
        </div>
        <button className="btn-primary" onClick={() => { setForm(EMPTY); setAdminPassword(''); setShowPassword(false); setEditTenant(null); setModal('create'); }}
          style={{ background: '#a855f7', borderColor: '#a855f7' }}>
          + Nuevo negocio
        </button>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 16 }}>
        {[
          { label: 'Total negocios', value: tenants.length, icon: '🏢', color: '#a855f7' },
          { label: 'Activos', value: tenants.filter(t => t.isActive).length, icon: '✅', color: '#22c55e' },
          { label: 'Inactivos', value: tenants.filter(t => !t.isActive).length, icon: '⏸', color: '#f5a623' },
        ].map((s) => (
          <div key={s.label} className="card" style={{ padding: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <p style={{ fontSize: 11, color: 'var(--muted)', fontFamily: 'Barlow Condensed', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em' }}>{s.label}</p>
                <p style={{ fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: 36, color: 'var(--text)', lineHeight: 1, marginTop: 4 }}>{s.value}</p>
              </div>
              <span style={{ fontSize: 28 }}>{s.icon}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Tenants list */}
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
          <div style={{ width: 36, height: 36, border: '3px solid var(--border)', borderTopColor: '#a855f7', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
          {tenants.map((tenant) => {
            const typeInfo = BUSINESS_TYPES[tenant.type] || { label: tenant.type, icon: '🏢', color: '#666' };
            const loginUrl = `/${tenant.slug}/login`;
            const registerUrl = `/${tenant.slug}/register`;
            return (
              <div key={tenant.id} className="card" style={{ opacity: tenant.isActive ? 1 : 0.6 }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{
                      width: 42, height: 42, borderRadius: 10, flexShrink: 0,
                      background: `${typeInfo.color}20`, border: `1px solid ${typeInfo.color}40`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20,
                    }}>
                      {typeInfo.icon}
                    </div>
                    <div>
                      <p style={{ fontFamily: 'Barlow Condensed', fontWeight: 800, fontSize: 16, textTransform: 'uppercase', color: 'var(--text)', letterSpacing: '0.04em' }}>
                        {tenant.name}
                      </p>
                      <p style={{ fontSize: 11, color: typeInfo.color, fontWeight: 600, marginTop: 1 }}>
                        {typeInfo.label}
                      </p>
                    </div>
                  </div>
                  <span style={{
                    fontSize: 10, fontFamily: 'Barlow Condensed', fontWeight: 700,
                    textTransform: 'uppercase', letterSpacing: '0.08em',
                    padding: '3px 8px', borderRadius: 99,
                    background: tenant.isActive ? 'rgba(34,197,94,0.1)' : 'rgba(255,45,75,0.1)',
                    color: tenant.isActive ? '#22c55e' : 'var(--red)',
                    border: `1px solid ${tenant.isActive ? 'rgba(34,197,94,0.25)' : 'rgba(255,45,75,0.25)'}`,
                  }}>
                    {tenant.isActive ? 'Activo' : 'Inactivo'}
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginBottom: 14 }}>
                  <p style={{ fontSize: 12, color: 'var(--muted)', fontFamily: 'monospace' }}>🔗 /{tenant.slug}</p>
                  {tenant.email && <p style={{ fontSize: 12, color: 'var(--muted)' }}>📧 {tenant.email}</p>}
                  {tenant.phone && <p style={{ fontSize: 12, color: 'var(--muted)' }}>📞 {tenant.phone}</p>}
                  <p style={{ fontSize: 11, color: 'var(--muted2)' }}>ID: {tenant.id} · {tenant.timezone}</p>
                </div>

                {/* URLs de acceso */}
                <div style={{ background: 'var(--surface2)', borderRadius: 8, padding: '10px 12px', marginBottom: 14, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <p style={{ fontSize: 10, color: 'var(--muted)', fontFamily: 'Barlow Condensed', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 4 }}>URLs de acceso</p>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <code style={{ fontSize: 11, color: 'var(--muted)', fontFamily: 'monospace' }}>{loginUrl}</code>
                    <button
                      onClick={() => { navigator.clipboard.writeText(window.location.origin + loginUrl); toast.success('URL copiada'); }}
                      style={{ fontSize: 11, color: '#a855f7', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>
                      Copiar
                    </button>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <code style={{ fontSize: 11, color: 'var(--muted)', fontFamily: 'monospace' }}>{registerUrl}</code>
                    <button
                      onClick={() => { navigator.clipboard.writeText(window.location.origin + registerUrl); toast.success('URL copiada'); }}
                      style={{ fontSize: 11, color: '#a855f7', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>
                      Copiar
                    </button>
                  </div>
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', gap: 8, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                  <button onClick={() => handleEdit(tenant)} style={{
                    flex: 1, padding: '8px', borderRadius: 8, cursor: 'pointer',
                    fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: 12,
                    textTransform: 'uppercase', letterSpacing: '0.06em',
                    background: 'rgba(168,85,247,0.1)', border: '1px solid rgba(168,85,247,0.3)',
                    color: '#a855f7',
                  }}>
                    ✏️ Editar
                  </button>
                  <button onClick={() => handleToggle(tenant)} style={{
                    flex: 1, padding: '8px', borderRadius: 8, cursor: 'pointer',
                    fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: 12,
                    textTransform: 'uppercase', letterSpacing: '0.06em',
                    background: tenant.isActive ? 'rgba(245,166,35,0.1)' : 'rgba(34,197,94,0.1)',
                    border: `1px solid ${tenant.isActive ? 'rgba(245,166,35,0.3)' : 'rgba(34,197,94,0.3)'}`,
                    color: tenant.isActive ? '#f5a623' : '#22c55e',
                  }}>
                    {tenant.isActive ? '⏸' : '▶'}
                  </button>
                  <button onClick={() => handleDelete(tenant)} style={{
                    padding: '8px 12px', borderRadius: 8, cursor: 'pointer',
                    fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: 12,
                    textTransform: 'uppercase', letterSpacing: '0.06em',
                    background: 'rgba(255,45,75,0.1)', border: '1px solid rgba(255,45,75,0.3)',
                    color: 'var(--red)',
                  }}>
                    🗑
                  </button>
                </div>
              </div>
            );
          })}

          {tenants.length === 0 && (
            <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: 60, color: 'var(--muted)' }}>
              <p style={{ fontSize: 48, marginBottom: 12 }}>🏢</p>
              <p style={{ fontFamily: 'Barlow Condensed', fontSize: 20, fontWeight: 700, textTransform: 'uppercase' }}>No hay negocios registrados</p>
              <p style={{ fontSize: 13, marginTop: 4 }}>Crea el primer negocio con el botón de arriba</p>
            </div>
          )}
        </div>
      )}

      {/* Modal crear negocio */}
      {(modal === 'create' || modal === 'edit') && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)' }} onClick={() => setModal(false)} />
          <div style={{
            position: 'relative', background: 'var(--surface)', border: '1px solid var(--border)',
            borderRadius: 16, padding: 28, width: '100%', maxWidth: 480,
            boxShadow: '0 25px 50px rgba(0,0,0,0.5)',
          }}>
            <h3 style={{ fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: 22, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text)', marginBottom: 24 }}>
              {modal === 'edit' ? 'Editar Negocio' : 'Nuevo Negocio'}
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label className="label">Nombre del negocio</label>
                <input className="input" value={form.name} onChange={handleNameChange} placeholder="Barbería Don José" />
              </div>
              <div>
                <label className="label">Slug (URL)</label>
                <input className="input" value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  placeholder="barberia-don-jose" style={{ fontFamily: 'monospace' }} />
                <p style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>
                  Acceso: <code style={{ color: '#a855f7' }}>/{form.slug || 'slug'}/login</code>
                  {modal === 'edit' && editTenant && form.slug !== editTenant.slug && (
                    <span style={{ color: '#f5a623', marginLeft: 8 }}>⚠️ El slug cambiará — actualiza los links compartidos</span>
                  )}
                </p>
              </div>
              <div>
                <label className="label">Tipo de negocio</label>
                <select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  {Object.entries(BUSINESS_TYPES).map(([key, val]) => (
                    <option key={key} value={key}>{val.icon} {val.label}</option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label className="label">Email</label>
                  <input type="email" className="input" value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="admin@negocio.com" />
                </div>
                <div>
                  <label className="label">Teléfono</label>
                  <input className="input" value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+506 8888-0000" />
                </div>
              </div>
              <div>
                <label className="label">Dirección</label>
                <input className="input" value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="San José, Costa Rica" />
              </div>
              {modal === 'create' && (
                <div>
                  <label className="label">Contraseña del Admin <span style={{ color: 'var(--red)' }}>*</span></label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      className="input"
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="Contraseña para el administrador"
                      style={{ paddingRight: 44 }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, color: 'var(--muted)' }}
                    >
                      {showPassword ? '🙈' : '👁️'}
                    </button>
                  </div>
                  <p style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>Se creará un usuario admin con el email y esta contraseña</p>
                </div>
              )}
              {modal === 'edit' && (
                <div>
                  <label className="label">Contraseña del Admin {adminPassword && <span style={{ color: '#f5a623' }}>(se actualizará)</span>}</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      className="input"
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="Dejar vacío para no cambiar"
                      style={{ paddingRight: 44 }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, color: 'var(--muted)' }}
                    >
                      {showPassword ? '🙈' : '👁️'}
                    </button>
                  </div>
                  <p style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>
                    Esta es la contraseña del admin del negocio.{' '}
                    <span style={{ color: '#f5a623' }}>Si nunca la cambiaste, la clave por defecto es <code style={{ background: 'var(--surface2)', padding: '1px 5px', borderRadius: 4 }}>Gym2024!</code></span>
                  </p>
                </div>
              )}
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 24 }}>
              <button onClick={() => setModal(false)} className="btn-secondary" style={{ flex: 1 }}>Cancelar</button>
              <button onClick={handleSave} disabled={saving} style={{
                flex: 1, padding: '10px', borderRadius: 8, cursor: 'pointer',
                fontFamily: 'Barlow Condensed', fontWeight: 800, fontSize: 14,
                textTransform: 'uppercase', letterSpacing: '0.06em',
                background: '#a855f7', border: 'none', color: 'white',
                opacity: saving ? 0.7 : 1,
              }}>
                {saving ? 'Guardando...' : modal === 'edit' ? 'Guardar Cambios' : 'Crear Negocio'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
