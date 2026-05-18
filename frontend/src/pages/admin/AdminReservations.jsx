import { useState, useEffect } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import { toast } from 'react-hot-toast';
import { es } from 'date-fns/locale';
import { format, parseISO } from 'date-fns';
import api from '../../services/api';

const statusColors = {
  CONFIRMED: '#3b82f6',
  CANCELLED: '#6b7280',
  ATTENDED: '#22c55e',
};

const statusLabels = { CONFIRMED: 'Confirmada', CANCELLED: 'Cancelada', ATTENDED: 'Asistida' };

// Parsear fecha sin desfase de zona horaria
const parseDate = (dateStr) => {
  const d = dateStr.split('T')[0]; // "2026-05-20"
  const [y, m, day] = d.split('-').map(Number);
  return new Date(y, m - 1, day); // fecha local, sin UTC
};

const formatDate = (dateStr) => {
  return format(parseDate(dateStr), 'dd MMM yyyy', { locale: es });
};

export default function AdminReservations() {
  const [reservations, setReservations] = useState([]);
  const [view, setView] = useState('table');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [saving, setSaving] = useState(false);

  const fetchData = () => {
    setLoading(true);
    api.get('/reservations?limit=100')
      .then((r) => setReservations(r.data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchData(); }, []);

  const handleCancel = async (r) => {
    if (!confirm('¿Cancelar esta reservación?')) return;
    setSaving(true);
    try {
      await api.patch(`/reservations/${r.id}/cancel`);
      toast.success('Reservación cancelada');
      setSelected(null);
      fetchData();
    } catch {
      toast.error('Error al cancelar');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (r, status) => {
    try {
      await api.put(`/reservations/${r.id}`, { status });
      toast.success('Estado actualizado');
      setSelected(null);
      fetchData();
    } catch {
      toast.error('Error');
    }
  };

  const calendarEvents = reservations
    .filter((r) => r.status !== 'CANCELLED')
    .map((r) => ({
      id: r.id.toString(),
      title: `${r.user.name} — ${r.schedule.label}`,
      date: r.date.split('T')[0], // solo "2026-05-20", FullCalendar lo trata como fecha local
      backgroundColor: statusColors[r.status],
      extendedProps: { reservation: r },
    }));

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-white">Reservaciones</h2>
          <p className="text-gray-500 text-sm">Gestión de todas las reservaciones</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setView('table')} className={view === 'table' ? 'btn-primary px-4' : 'btn-secondary px-4'}>📋 Tabla</button>
          <button onClick={() => setView('calendar')} className={view === 'calendar' ? 'btn-primary px-4' : 'btn-secondary px-4'}>📅 Calendario</button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" /></div>
      ) : view === 'calendar' ? (
        <div className="card">
          <FullCalendar
            plugins={[dayGridPlugin, interactionPlugin]}
            initialView="dayGridMonth"
            locale="es"
            events={calendarEvents}
            eventClick={(info) => setSelected(info.event.extendedProps.reservation)}
            height={600}
            headerToolbar={{ left: 'prev,next today', center: 'title', right: 'dayGridMonth,dayGridWeek' }}
          />
        </div>
      ) : (
        <div className="card p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-dark-600 bg-dark-700">
                  {['Usuario', 'Horario', 'Fecha', 'Estado', 'Acciones'].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-600">
                {reservations.map((r) => (
                  <tr key={r.id} className="hover:bg-dark-700 transition-colors">
                    <td className="px-4 py-3">
                      <div>
                        <p className="text-sm font-semibold text-white">{r.user.name}</p>
                        <p className="text-xs text-gray-500">{r.user.email}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-sm text-gray-300">{r.schedule.label}</span>
                      <p className="text-xs text-gray-500 font-mono">{r.schedule.startTime}–{r.schedule.endTime}</p>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-300">
                      {formatDate(r.date)}
                    </td>
                    <td className="px-4 py-3">
                      <span className={r.status === 'CONFIRMED' ? 'badge-confirmed' : r.status === 'CANCELLED' ? 'badge-cancelled' : 'badge-active'}>
                        {statusLabels[r.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        {r.status === 'CONFIRMED' && (
                          <>
                            <button onClick={() => handleStatusChange(r, 'ATTENDED')} className="text-xs text-green-400 hover:bg-green-900/20 px-2 py-1 rounded transition-colors">✓ Asistió</button>
                            <button onClick={() => handleCancel(r)} className="text-xs text-red-400 hover:bg-red-900/20 px-2 py-1 rounded transition-colors">✕ Cancelar</button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {!reservations.length && (
                  <tr><td colSpan={5} className="text-center py-8 text-gray-500">No hay reservaciones</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/70" onClick={() => setSelected(null)} />
          <div className="relative bg-dark-800 border border-dark-600 rounded-2xl p-6 w-full max-w-sm shadow-2xl animate-fade-in">
            <h3 className="text-lg font-black text-white mb-4">Detalle de Reservación</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between"><span className="text-gray-400">Usuario</span><span className="text-white font-semibold">{selected.user.name}</span></div>
              <div className="flex justify-between"><span className="text-gray-400">Horario</span><span className="text-white">{selected.schedule.label}</span></div>
              <div className="flex justify-between"><span className="text-gray-400">Fecha</span><span className="text-white">{formatDate(selected.date)}</span></div>
              <div className="flex justify-between"><span className="text-gray-400">Estado</span>
                <span className={selected.status === 'CONFIRMED' ? 'badge-confirmed' : selected.status === 'CANCELLED' ? 'badge-cancelled' : 'badge-active'}>{statusLabels[selected.status]}</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 mt-6">
              {selected.status === 'CONFIRMED' && (
                <>
                  <button onClick={() => handleStatusChange(selected, 'ATTENDED')} className="btn-primary flex-1 text-sm">✓ Marcar Asistencia</button>
                  <button onClick={() => handleCancel(selected)} disabled={saving} className="btn-danger flex-1 text-sm">✕ Cancelar</button>
                </>
              )}
              <button onClick={() => setSelected(null)} className="btn-secondary w-full text-sm">Cerrar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
