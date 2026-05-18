import { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-hot-toast';
import api from '../../services/api';

const EMPTY = { name: '', email: '', password: '', phone: '', role: 'USER', isActive: true };

const LABELS = {
  GYM:         { title: 'Usuarios',   desc: 'Gestión de miembros del gimnasio',       newBtn: 'Nuevo Usuario' },
  BARBERIA:    { title: 'Clientes',   desc: 'Gestión de clientes de la barbería',      newBtn: 'Nuevo Cliente' },
  SALON:       { title: 'Clientes',   desc: 'Gestión de clientes del salón',           newBtn: 'Nuevo Cliente' },
  CANCHA:      { title: 'Clientes',   desc: 'Gestión de clientes de la cancha',        newBtn: 'Nuevo Cliente' },
  CONSULTORIO: { title: 'Pacientes',  desc: 'Gestión de pacientes del consultorio',    newBtn: 'Nuevo Paciente' },
};

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [plans, setPlans] = useState([]);
  const [tenantType, setTenantType] = useState('GYM');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [planForm, setPlanForm] = useState({ planId: '', startDate: '' });
  const [saving, setSaving] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  const fetchUsers = useCallback(() => {
    setLoading(true);
    api.get(`/users?search=${search}&limit=50`)
      .then((r) => setUsers(r.data.data))
      .catch(() => toast.error('Error al cargar usuarios'))
      .finally(() => setLoading(false));
  }, [search]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  useEffect(() => {
    api.get('/plans').then((r) => setPlans(r.data)).catch(console.error);
    api.get('/tenants/public').then((r) => {
      if (r.data.length > 0) setTenantType(r.data[0].type);
    }).catch(console.error);
  }, []);

  const labels = LABELS[tenantType] || LABELS.GYM;

  const openCreate = () => { setForm(EMPTY); setModal('create'); };
  const openEdit = (user) => {
    setForm({ name: user.name, email: user.email, phone: user.phone || '', role: user.role, isActive: user.isActive, password: '' });
    setSelectedUser(user);
    setModal('edit');
  };
  const openPlan = (user) => {
    setSelectedUser(user);
    setPlanForm({ planId: '', startDate: new Date().toISOString().split('T')[0] });
    setModal('plan');
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (modal === 'create') {
        await api.post('/users', form);
        toast.success('Usuario creado');
      } else {
        await api.put(`/users/${selectedUser.id}`, form);
        toast.success('Usuario actualizado');
      }
      setModal(null);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (user) => {
    if (!confirm(`¿Eliminar a ${user.name}?`)) return;
    try {
      await api.delete(`/users/${user.id}`);
      toast.success('Usuario eliminado');
      fetchUsers();
    } catch {
      toast.error('Error al eliminar');
    }
  };

  const handleAssignPlan = async () => {
    setSaving(true);
    try {
      await api.post(`/users/${selectedUser.id}/assign-plan`, planForm);
      toast.success('Plan asignado exitosamente');
      setModal(null);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al asignar plan');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-white">{labels.title}</h2>
          <p className="text-gray-500 text-sm">{labels.desc}</p>
        </div>
        <button onClick={openCreate} className="btn-primary flex items-center gap-2">
          <span>+</span> {labels.newBtn}
        </button>
      </div>

      <div className="card p-4">
        <input className="input" placeholder="Buscar por nombre o correo..." value={search}
          onChange={(e) => setSearch(e.target.value)} />
      </div>

      <div className="card p-0 overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-dark-600 bg-dark-700">
                  {['Usuario', 'Correo', 'Teléfono', 'Rol', 'Plan Activo', 'Estado', 'Acciones'].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-600">
                {users.map((user) => {
                  const activeSub = user.subscriptions?.[0];
                  return (
                    <tr key={user.id} className="hover:bg-dark-700 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-accent/10 rounded-lg flex items-center justify-center text-accent font-bold text-sm">
                            {user.name.charAt(0)}
                          </div>
                          <span className="font-semibold text-white text-sm">{user.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-400 text-sm">{user.email}</td>
                      <td className="px-4 py-3 text-gray-400 text-sm">{user.phone || '—'}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-bold px-2 py-0.5 rounded ${user.role === 'ADMIN' ? 'bg-purple-900/50 text-purple-300' : 'bg-dark-600 text-gray-300'}`}>
                          {user.role}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm">
                        {activeSub ? (
                          <span className="badge-active">{activeSub.plan.name}</span>
                        ) : (
                          <span className="text-gray-500 text-xs">Sin plan</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className={user.isActive ? 'badge-active' : 'badge-expired'}>
                          {user.isActive ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <button onClick={() => openEdit(user)} className="p-1.5 text-gray-400 hover:text-white hover:bg-dark-600 rounded-lg transition-colors text-sm" title="Editar">✏️</button>
                          <button onClick={() => openPlan(user)} className="p-1.5 text-gray-400 hover:text-white hover:bg-dark-600 rounded-lg transition-colors text-sm" title="Asignar plan">💳</button>
                          <button onClick={() => handleDelete(user)} className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-red-900/20 rounded-lg transition-colors text-sm" title="Eliminar">🗑️</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {!users.length && (
                  <tr><td colSpan={7} className="text-center py-8 text-gray-500">No hay usuarios</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      {(modal === 'create' || modal === 'edit') && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/70" onClick={() => setModal(null)} />
          <div className="relative bg-dark-800 border border-dark-600 rounded-2xl p-6 w-full max-w-md shadow-2xl animate-fade-in">
            <h3 className="text-lg font-black text-white mb-5">
              {modal === 'create' ? labels.newBtn : `Editar ${labels.title.slice(0, -1)}`}
            </h3>
            <div className="space-y-4">
              <div><label className="label">Nombre</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div><label className="label">Correo</label><input type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              <div><label className="label">Teléfono</label><input className="input" placeholder="88889999" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
              <div><label className="label">Contraseña {modal === 'edit' && '(dejar vacío para no cambiar)'}</label>
                <input type="password" className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="••••••••" /></div>
              <div><label className="label">Rol</label>
                <select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                  <option value="USER">Usuario</option>
                  <option value="ADMIN">Administrador</option>
                </select>
              </div>
              <div className="flex items-center gap-3">
                <input type="checkbox" id="isActive" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="accent-accent w-4 h-4" />
                <label htmlFor="isActive" className="text-sm text-gray-300">Cuenta activa</label>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setModal(null)} className="btn-secondary flex-1">Cancelar</button>
              <button onClick={handleSave} disabled={saving} className="btn-primary flex-1">{saving ? 'Guardando...' : 'Guardar'}</button>
            </div>
          </div>
        </div>
      )}

      {/* Assign Plan Modal */}
      {modal === 'plan' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/70" onClick={() => setModal(null)} />
          <div className="relative bg-dark-800 border border-dark-600 rounded-2xl p-6 w-full max-w-sm shadow-2xl animate-fade-in">
            <h3 className="text-lg font-black text-white mb-1">Asignar Plan</h3>
            <p className="text-gray-500 text-sm mb-5">Para: <span className="text-accent">{selectedUser?.name}</span></p>
            <div className="space-y-4">
              <div><label className="label">Plan</label>
                <select className="input" value={planForm.planId} onChange={(e) => setPlanForm({ ...planForm, planId: parseInt(e.target.value) })}>
                  <option value="">Seleccionar plan...</option>
                  {plans.map((p) => <option key={p.id} value={p.id}>{p.name} — {p.daysPerWeek} días/sem</option>)}
                </select>
              </div>
              <div><label className="label">Fecha de inicio</label>
                <input type="date" className="input" value={planForm.startDate} onChange={(e) => setPlanForm({ ...planForm, startDate: e.target.value })} />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setModal(null)} className="btn-secondary flex-1">Cancelar</button>
              <button onClick={handleAssignPlan} disabled={saving || !planForm.planId} className="btn-primary flex-1">
                {saving ? 'Asignando...' : 'Asignar Plan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
