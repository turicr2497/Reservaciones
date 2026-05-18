import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import api from '../../services/api';

const EMPTY = { name: '', daysPerWeek: 3, durationDays: 30, price: '', description: '', isActive: true };

export default function AdminPlans() {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [selected, setSelected] = useState(null);
  const [saving, setSaving] = useState(false);

  const fetch = () => {
    api.get('/plans').then((r) => setPlans(r.data)).catch(console.error).finally(() => setLoading(false));
  };

  useEffect(() => { fetch(); }, []);

  const openCreate = () => { setForm(EMPTY); setSelected(null); setModal('form'); };
  const openEdit = (p) => { setForm({ ...p, price: Number(p.price) }); setSelected(p); setModal('form'); };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (selected) {
        await api.put(`/plans/${selected.id}`, form);
        toast.success('Plan actualizado');
      } else {
        await api.post('/plans', form);
        toast.success('Plan creado');
      }
      setModal(null);
      fetch();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p) => {
    if (!confirm(`¿Eliminar el plan "${p.name}"?`)) return;
    try {
      await api.delete(`/plans/${p.id}`);
      toast.success('Plan eliminado');
      fetch();
    } catch {
      toast.error('Error al eliminar');
    }
  };

  const dayColors = { 3: 'bg-blue-900/30 text-blue-300 border-blue-700/50', 4: 'bg-yellow-900/30 text-yellow-300 border-yellow-700/50', 5: 'bg-accent/10 text-accent border-accent/30' };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-white">Planes</h2>
          <p className="text-gray-500 text-sm">Planes de membresía</p>
        </div>
        <button onClick={openCreate} className="btn-primary flex items-center gap-2">+ Nuevo Plan</button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {plans.map((p) => (
            <div key={p.id} className={`card hover:border-accent/30 transition-all duration-200 ${!p.isActive ? 'opacity-60' : ''}`}>
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="font-black text-white text-lg">{p.name}</h3>
                  <p className="text-gray-500 text-xs mt-0.5">{p.durationDays} días de duración</p>
                </div>
                <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border ${dayColors[p.daysPerWeek] || 'bg-dark-600 text-gray-300'}`}>
                  {p.daysPerWeek} días/sem
                </span>
              </div>
              {p.description && <p className="text-gray-400 text-sm mb-4">{p.description}</p>}
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-dark-600">
                <p className="text-2xl font-black text-accent">₡{Number(p.price).toLocaleString()}</p>
                <div className="flex gap-2">
                  <button onClick={() => openEdit(p)} className="btn-secondary px-3 py-1.5 text-sm">✏️ Editar</button>
                  <button onClick={() => handleDelete(p)} className="btn-danger px-3 py-1.5 text-sm">🗑️</button>
                </div>
              </div>
            </div>
          ))}
          {!plans.length && <p className="col-span-3 text-center text-gray-500 py-12">No hay planes creados</p>}
        </div>
      )}

      {modal === 'form' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/70" onClick={() => setModal(null)} />
          <div className="relative bg-dark-800 border border-dark-600 rounded-2xl p-6 w-full max-w-md shadow-2xl animate-fade-in">
            <h3 className="text-lg font-black text-white mb-5">{selected ? 'Editar Plan' : 'Nuevo Plan'}</h3>
            <div className="space-y-4">
              <div><label className="label">Nombre del plan</label>
                <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Plan Básico" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Días por semana</label>
                  <select className="input" value={form.daysPerWeek} onChange={(e) => setForm({ ...form, daysPerWeek: parseInt(e.target.value) })}>
                    <option value={3}>3 días</option>
                    <option value={4}>4 días</option>
                    <option value={5}>5 días</option>
                  </select>
                </div>
                <div><label className="label">Duración (días)</label>
                  <input type="number" className="input" value={form.durationDays} onChange={(e) => setForm({ ...form, durationDays: parseInt(e.target.value) })} min={1} /></div>
              </div>
              <div><label className="label">Precio (₡)</label>
                <input type="number" className="input" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="25000" min={0} /></div>
              <div><label className="label">Descripción</label>
                <textarea className="input resize-none h-20" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div className="flex items-center gap-3">
                <input type="checkbox" id="pActive" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="accent-accent w-4 h-4" />
                <label htmlFor="pActive" className="text-sm text-gray-300">Plan activo</label>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setModal(null)} className="btn-secondary flex-1">Cancelar</button>
              <button onClick={handleSave} disabled={saving} className="btn-primary flex-1">{saving ? 'Guardando...' : 'Guardar'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
