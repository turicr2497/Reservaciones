import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import api from '../../services/api';

const statusBadge = { CONFIRMED: 'badge-confirmed', CANCELLED: 'badge-cancelled', ATTENDED: 'badge-active' };
const statusLabel = { CONFIRMED: 'Confirmada', CANCELLED: 'Cancelada', ATTENDED: 'Asistida' };

export default function UserReservations() {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetch = () => {
    api.get('/reservations/my')
      .then((r) => setReservations(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetch(); }, []);

  const handleCancel = async (r) => {
    if (!confirm('¿Cancelar esta reservación?')) return;
    try {
      await api.patch(`/reservations/${r.id}/cancel`);
      toast.success('Reservación cancelada');
      fetch();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al cancelar');
    }
  };

  const upcoming = reservations.filter((r) => {
    const resDate = r.date.split('T')[0];
    const todayStr = new Date().toISOString().split('T')[0];
    return resDate >= todayStr && r.status !== 'CANCELLED';
  });

  const past = reservations.filter((r) => {
    const resDate = r.date.split('T')[0];
    const todayStr = new Date().toISOString().split('T')[0];
    return resDate < todayStr || r.status === 'CANCELLED';
  });

  const canCancel = (r) => {
    const resDate = r.date.split('T')[0];
    const todayStr = new Date().toISOString().split('T')[0];
    return r.status === 'CONFIRMED' && resDate >= todayStr;
  };

  const ReservationCard = ({ r }) => (
    <div className="flex items-center gap-4 py-3 border-b border-dark-600 last:border-0">
      <div className="w-14 h-14 bg-dark-700 rounded-xl flex flex-col items-center justify-center shrink-0">
        <span className="text-accent font-black text-lg leading-none">{format(new Date(r.date), 'dd')}</span>
        <span className="text-gray-500 text-xs">{format(new Date(r.date), 'MMM', { locale: es })}</span>
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-white">{r.schedule.label}</p>
        <p className="text-xs text-gray-500 font-mono">{r.schedule.startTime} — {r.schedule.endTime}</p>
        <p className="text-xs text-gray-600 mt-0.5">{format(new Date(r.date), 'EEEE dd \'de\' MMMM', { locale: es })}</p>
      </div>
      <div className="flex flex-col items-end gap-2">
        <span className={statusBadge[r.status]}>{statusLabel[r.status]}</span>
        {canCancel(r) && (
          <button onClick={() => handleCancel(r)} className="text-xs text-red-400 hover:underline">Cancelar</button>
        )}
      </div>
    </div>
  );

  if (loading) return <div className="flex justify-center py-12"><div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-5 max-w-2xl">
      <div>
        <h2 className="text-2xl font-black text-white">Mis Reservaciones</h2>
        <p className="text-gray-500 text-sm">Historial completo de tus clases</p>
      </div>

      <div className="card">
        <h3 className="font-bold text-white mb-4">Próximas ({upcoming.length})</h3>
        {upcoming.length > 0
          ? upcoming.map((r) => <ReservationCard key={r.id} r={r} />)
          : <p className="text-gray-500 text-sm text-center py-6">No tienes reservaciones próximas</p>}
      </div>

      {past.length > 0 && (
        <div className="card opacity-80">
          <h3 className="font-bold text-gray-400 mb-4">Pasadas ({past.length})</h3>
          {past.map((r) => <ReservationCard key={r.id} r={r} />)}
        </div>
      )}
    </div>
  );
}
