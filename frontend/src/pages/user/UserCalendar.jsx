import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { format, startOfWeek, addWeeks, isWithinInterval, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import api from '../../services/api';

const DAY_NAMES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const DAY_NAMES_SHORT = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];

const isSchedulePast = (selectedDate, startTime) => {
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  if (selectedDate !== todayStr) return false;
  const [hours, minutes] = startTime.split(':').map(Number);
  const scheduleTime = new Date();
  scheduleTime.setHours(hours, minutes, 0, 0);
  return scheduleTime <= now;
};

const getAllowedRange = (weeksAhead = 1) => {
  const now = new Date();
  const start = startOfWeek(now, { weekStartsOn: 1 });
  const end = addWeeks(start, weeksAhead);
  end.setDate(end.getDate() - 1);
  end.setHours(23, 59, 59, 999);
  return { start, end };
};

export default function UserCalendar() {
  const [selectedDate, setSelectedDate] = useState(null);
  const [schedules, setSchedules] = useState([]);
  const [weeklyStatus, setWeeklyStatus] = useState(null);
  const [myReservations, setMyReservations] = useState([]);
  const [booking, setBooking] = useState(false);
  const [loadingSchedules, setLoadingSchedules] = useState(false);
  const [cancelling, setCancelling] = useState(null);
  const [weeksAhead, setWeeksAhead] = useState(1);
  const [activeWeek, setActiveWeek] = useState(0);

  const fetchStatus = async () => {
    const [s, r, cfg] = await Promise.all([
      api.get(`/reservations/weekly-status?weekOffset=${activeWeek}`),
      api.get('/reservations/my'),
      api.get('/settings'),
    ]);
    setWeeklyStatus(s.data);
    setMyReservations(r.data);
    const wa = parseInt(cfg.data?.booking_weeks_ahead || '1');
    setWeeksAhead(wa);
  };

  useEffect(() => { fetchStatus(); }, [activeWeek]);

  const now = new Date();
  const baseWeekStart = startOfWeek(now, { weekStartsOn: 1 });
  const visibleWeekStart = addWeeks(baseWeekStart, activeWeek);
  const visibleWeekEnd = addWeeks(visibleWeekStart, 1);
  visibleWeekEnd.setDate(visibleWeekEnd.getDate() - 1);
  visibleWeekEnd.setHours(23, 59, 59, 999);

  const { start: allowedStart, end: allowedEnd } = getAllowedRange(weeksAhead);

  const handleDateClick = async (dateStr) => {
    const clicked = parseISO(dateStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (!isWithinInterval(clicked, { start: allowedStart, end: allowedEnd })) {
      toast.error('Fecha fuera del rango permitido');
      return;
    }
    if (clicked < today) {
      toast.error('No puedes reservar en fechas pasadas');
      return;
    }
    setSelectedDate(dateStr);
    setLoadingSchedules(true);
    try {
      const r = await api.get(`/reservations/capacity?date=${dateStr}`);
      setSchedules(r.data);
    } catch {
      toast.error('Error al cargar horarios');
    } finally {
      setLoadingSchedules(false);
    }
  };

  const handleBook = async (scheduleId) => {
    if (weeklyStatus?.requiresPlan && !weeklyStatus?.hasActivePlan) {
      return toast.error('No tienes un plan activo');
    }
    if (weeklyStatus?.requiresPlan && weeklyStatus.remaining <= 0) {
      return toast.error('Has alcanzado el límite semanal de tu plan');
    }
    setBooking(true);
    try {
      const [year, month, day] = selectedDate.split('-').map(Number);
      const safeDateISO = new Date(Date.UTC(year, month - 1, day, 12, 0, 0)).toISOString();
      await api.post('/reservations', { scheduleId, date: safeDateISO });
      toast.success('¡Reservación confirmada! 🎉');
      setSelectedDate(null);
      setSchedules([]);
      await fetchStatus();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al reservar');
    } finally {
      setBooking(false);
    }
  };

  const handleCancel = async (reservationId) => {
    setCancelling(reservationId);
    try {
      await api.patch(`/reservations/${reservationId}/cancel`);
      toast.success('Reservación cancelada');
      await fetchStatus();
      if (selectedDate) {
        const r = await api.get(`/reservations/capacity?date=${selectedDate}`);
        setSchedules(r.data);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al cancelar');
    } finally {
      setCancelling(null);
    }
  };

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const weekDays = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(visibleWeekStart);
    d.setDate(d.getDate() + i);
    const dateStr = d.toISOString().split('T')[0];
    const isPast = d < today;
    const isToday = d.getTime() === today.getTime();
    const hasReservation = myReservations.some(
      (r) => r.date.split('T')[0] === dateStr && r.status !== 'CANCELLED'
    );
    weekDays.push({ d, dateStr, isPast, isToday, hasReservation, dayName: DAY_NAMES[d.getDay()], dayShort: DAY_NAMES_SHORT[d.getDay()] });
  }

  const todayReservation = selectedDate
    ? myReservations.find((r) => r.date.split('T')[0] === selectedDate && r.status !== 'CANCELLED')
    : null;

  const selectedDay = selectedDate ? new Date(selectedDate + 'T12:00:00') : null;
  const requiresPlan = weeklyStatus?.requiresPlan !== false; // true por defecto (gym)
  const progressPct = weeklyStatus?.requiresPlan
    ? Math.min(100, (weeklyStatus.weeklyUsed / (weeklyStatus.weeklyLimit || 1)) * 100)
    : 0;

  const weekLabel = (offset) => {
    const ws = addWeeks(baseWeekStart, offset);
    const we = addWeeks(ws, 1);
    we.setDate(we.getDate() - 1);
    return `${format(ws, 'd MMM', { locale: es })} – ${format(we, 'd MMM', { locale: es })}`;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 960, width: '100%' }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <div>
          <p style={{ fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: 'clamp(22px, 4vw, 32px)', textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text)', lineHeight: 1 }}>
            {requiresPlan ? 'Reservar Clase' : 'Reservar Turno'}
          </p>
          <p style={{ fontSize: 13, color: 'var(--muted)', marginTop: 4 }}>
            Selecciona un día para ver los {requiresPlan ? 'horarios' : 'turnos'} disponibles
          </p>
        </div>
        <LiveClock />
      </div>

      {/* Plan Status Bar — solo para gym */}
      {weeklyStatus && requiresPlan && (
        <div className="card" style={{ padding: '14px 18px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 38, height: 38, flexShrink: 0, background: 'rgba(255,45,75,0.1)', border: '1px solid rgba(255,45,75,0.2)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>💪</div>
              <div>
                <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>{weeklyStatus.plan?.name || 'Sin plan activo'}</p>
                <p style={{ fontSize: 12, color: 'var(--muted)' }}>
                  {weeklyStatus.weeklyUsed} de {weeklyStatus.weeklyLimit} clases —{' '}
                  {activeWeek === 0 ? 'esta semana' : activeWeek === 1 ? 'semana siguiente' : `semana +${activeWeek}`}
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ display: 'flex', gap: 5 }}>
                {Array.from({ length: weeklyStatus.weeklyLimit || 0 }).map((_, i) => (
                  <div key={i} style={{ width: 10, height: 10, borderRadius: '50%', background: i < weeklyStatus.weeklyUsed ? 'var(--red)' : 'var(--surface3)', border: i < weeklyStatus.weeklyUsed ? 'none' : '1px solid var(--border2)', transition: 'all 0.3s' }} />
                ))}
              </div>
              <div style={{ textAlign: 'right' }}>
                <p style={{ fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: 32, lineHeight: 1, color: weeklyStatus.remaining > 0 ? 'var(--red)' : 'var(--muted)' }}>{weeklyStatus.remaining}</p>
                <p style={{ fontSize: 10, color: 'var(--muted)', fontFamily: 'Barlow Condensed', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>disponibles</p>
              </div>
            </div>
          </div>
          <div className="progress-bar" style={{ marginTop: 12 }}>
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
      )}

      {/* Week Tabs */}
      {weeksAhead > 1 && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {Array.from({ length: weeksAhead }).map((_, i) => {
            const isActive = activeWeek === i;
            return (
              <button key={i} onClick={() => { setActiveWeek(i); setSelectedDate(null); setSchedules([]); }}
                style={{
                  padding: '8px 16px', borderRadius: 8, cursor: 'pointer',
                  fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: 13,
                  textTransform: 'uppercase', letterSpacing: '0.06em', transition: 'all 0.15s',
                  background: isActive ? 'var(--red)' : 'var(--surface2)',
                  border: `1px solid ${isActive ? 'var(--red)' : 'var(--border)'}`,
                  color: isActive ? 'white' : 'var(--muted)',
                  boxShadow: isActive ? '0 4px 12px rgba(255,45,75,0.3)' : 'none',
                }}>
                {i === 0 ? '🗓 Esta semana' : i === 1 ? '📅 Siguiente' : `Semana +${i}`}
                <span style={{ display: 'block', fontSize: 10, fontWeight: 400, opacity: 0.7, textTransform: 'none', letterSpacing: 0 }}>{weekLabel(i)}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Week Day Pills */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
        {weekDays.map(({ d, dateStr, isPast, isToday, hasReservation, dayName, dayShort }) => {
          const isSelected = selectedDate === dateStr;
          return (
            <button key={dateStr} onClick={() => !isPast && handleDateClick(dateStr)} disabled={isPast}
              style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3,
                padding: 'clamp(6px, 1.5vw, 10px) 2px', borderRadius: 10,
                cursor: isPast ? 'not-allowed' : 'pointer',
                border: `1px solid ${isSelected ? 'var(--red)' : isToday ? 'rgba(255,45,75,0.35)' : 'var(--border)'}`,
                background: isSelected ? 'var(--red)' : isToday ? 'rgba(255,45,75,0.06)' : 'var(--surface)',
                opacity: isPast ? 0.3 : 1, transition: 'all 0.15s',
                boxShadow: isSelected ? '0 4px 16px rgba(255,45,75,0.3)' : 'none',
              }}>
              <span style={{ fontFamily: 'Barlow Condensed', fontWeight: 800, fontSize: 'clamp(9px, 1.5vw, 11px)', letterSpacing: '0.06em', textTransform: 'uppercase', color: isSelected ? 'rgba(255,255,255,0.75)' : 'var(--muted)' }}>
                <span className="day-full">{dayName}</span>
                <span className="day-short" style={{ display: 'none' }}>{dayShort}</span>
              </span>
              <span style={{ fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: 'clamp(16px, 3vw, 22px)', lineHeight: 1, color: isSelected ? 'white' : isToday ? 'var(--red)' : 'var(--text)' }}>{d.getDate()}</span>
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: hasReservation ? '#4ade80' : 'transparent', border: hasReservation ? 'none' : '1px solid var(--border)' }} />
            </button>
          );
        })}
      </div>

      {/* Schedule Panel */}
      {!selectedDate ? (
        <div className="card" style={{ padding: 40, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: 10, minHeight: 200 }}>
          <span style={{ fontSize: 40 }}>👆</span>
          <p style={{ fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: 18, textTransform: 'uppercase', color: 'var(--text)' }}>Selecciona un día</p>
          <p style={{ fontSize: 13, color: 'var(--muted)', maxWidth: 260, lineHeight: 1.6 }}>Toca cualquier día para ver los {requiresPlan ? 'horarios' : 'turnos'} disponibles</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <div>
              <p style={{ fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: 'clamp(20px,4vw,28px)', textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text)', lineHeight: 1 }}>
                {format(selectedDay, 'EEEE', { locale: es })}
              </p>
              <p style={{ fontSize: 13, color: 'var(--muted)', marginTop: 2 }}>{format(selectedDay, "dd 'de' MMMM yyyy", { locale: es })}</p>
            </div>
            <button onClick={() => { setSelectedDate(null); setSchedules([]); }} className="btn-ghost" style={{ fontSize: 12 }}>✕ Cerrar</button>
          </div>

          {todayReservation && (
            <div style={{ padding: '12px 16px', background: 'rgba(74,222,128,0.08)', border: '1px solid rgba(74,222,128,0.2)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>✅</span>
                <div>
                  <p style={{ fontSize: 13, fontWeight: 600, color: '#4ade80' }}>
                    {requiresPlan ? 'Reserva confirmada' : 'Turno confirmado'}
                  </p>
                  <p style={{ fontSize: 12, color: 'var(--muted)' }}>{todayReservation.schedule.label} · {todayReservation.schedule.startTime} — {todayReservation.schedule.endTime}</p>
                </div>
              </div>
              <button className="btn-danger" style={{ fontSize: 11, padding: '6px 12px' }} onClick={() => handleCancel(todayReservation.id)} disabled={cancelling === todayReservation.id}>
                {cancelling === todayReservation.id ? '...' : '✕ Cancelar'}
              </button>
            </div>
          )}

          {loadingSchedules ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}>
              <div style={{ width: 28, height: 28, border: '3px solid var(--border)', borderTopColor: 'var(--red)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
              <style>{`@keyframes spin{to{transform:rotate(360deg);}}`}</style>
            </div>
          ) : schedules.length === 0 ? (
            <div className="card" style={{ padding: 32, textAlign: 'center' }}>
              <p style={{ fontSize: 32, marginBottom: 8 }}>🚫</p>
              <p style={{ fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: 15, textTransform: 'uppercase', color: 'var(--text)' }}>Sin {requiresPlan ? 'horarios' : 'turnos'}</p>
              <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>No hay disponibilidad este día</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 10 }}>
              {schedules.map((s) => {
                const isFull = s.available === 0;
                const isBooked = !!todayReservation;
                const noRemaining = requiresPlan && (!weeklyStatus?.remaining || weeklyStatus.remaining <= 0);
                const isPast = isSchedulePast(selectedDate, s.startTime);
                const canBook = !isFull && !isBooked && weeklyStatus?.hasActivePlan && !noRemaining && !isPast;
                const isMySlot = todayReservation?.scheduleId === s.id;
                return (
                  <button key={s.id} onClick={() => canBook && !booking && handleBook(s.id)} disabled={!canBook || booking}
                    style={{
                      display: 'flex', flexDirection: 'column', gap: 6, padding: '14px 16px', borderRadius: 10, textAlign: 'left',
                      cursor: canBook ? 'pointer' : 'default', opacity: (!canBook && !isMySlot) ? 0.4 : 1,
                      background: isMySlot ? 'rgba(74,222,128,0.08)' : 'var(--surface2)',
                      border: `1px solid ${isMySlot ? 'rgba(74,222,128,0.3)' : 'var(--border)'}`, transition: 'all 0.15s',
                    }}
                    onMouseEnter={(e) => { if (canBook) { e.currentTarget.style.borderColor = 'var(--red)'; e.currentTarget.style.background = 'rgba(255,45,75,0.06)'; } }}
                    onMouseLeave={(e) => { e.currentTarget.style.borderColor = isMySlot ? 'rgba(74,222,128,0.3)' : 'var(--border)'; e.currentTarget.style.background = isMySlot ? 'rgba(74,222,128,0.08)' : 'var(--surface2)'; }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <p style={{ fontFamily: 'Barlow Condensed', fontWeight: 800, fontSize: 16, color: isPast && !isMySlot ? 'var(--muted)' : 'var(--text)', letterSpacing: '0.02em' }}>{s.label}</p>
                      {isPast && !isMySlot ? (
                        <span className="badge badge-cancelled" style={{ fontSize: 9 }}>Finalizado</span>
                      ) : isFull ? (
                        <span className="badge badge-expired" style={{ fontSize: 9 }}>Lleno</span>
                      ) : isMySlot ? (
                        <span className="badge badge-active" style={{ fontSize: 9 }}>Reservado</span>
                      ) : (
                        <span style={{ fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: 20, color: 'var(--red)', lineHeight: 1 }}>{s.available}</span>
                      )}
                    </div>
                    <p style={{ fontSize: 11, color: 'var(--muted)', fontFamily: 'monospace' }}>{s.startTime} — {s.endTime}</p>
                    {!isFull && !isMySlot && !isPast && (
                      <p style={{ fontSize: 10, color: 'var(--muted2)' }}>
                        {s.available === 1 ? 'Disponible' : `${s.available} cupos disponibles`}
                      </p>
                    )}
                    {canBook && (
                      <div style={{ marginTop: 4, padding: '5px 0', borderTop: '1px solid var(--border)', fontSize: 11, color: 'var(--red)', fontFamily: 'Barlow Condensed', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                        {booking ? 'Reservando...' : 'Toca para reservar →'}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Aviso sin plan — solo gym */}
          {requiresPlan && weeklyStatus?.hasActivePlan && weeklyStatus.remaining === 0 && (
            <div style={{ fontSize: 12, color: 'var(--gold)', textAlign: 'center', background: 'rgba(245,166,35,0.08)', padding: '10px 14px', borderRadius: 8, border: '1px solid rgba(245,166,35,0.2)' }}>
              ⚠️ Llegaste al límite de {weeklyStatus.weeklyLimit} clases esta semana
            </div>
          )}
          {requiresPlan && weeklyStatus && !weeklyStatus.hasActivePlan && (
            <div style={{ fontSize: 12, color: 'var(--red)', textAlign: 'center', background: 'rgba(255,45,75,0.08)', padding: '10px 14px', borderRadius: 8, border: '1px solid rgba(255,45,75,0.2)' }}>
              ⚠️ No tienes un plan activo — contacta al administrador
            </div>
          )}
        </div>
      )}

      <style>{`
        @media (max-width: 480px) {
          .day-full { display: none !important; }
          .day-short { display: inline !important; }
        }
        @media (min-width: 481px) {
          .day-short { display: none !important; }
        }
      `}</style>
    </div>
  );
}

function LiveClock() {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <div style={{ padding: '8px 14px', borderRadius: 10, background: 'var(--surface2)', border: '1px solid var(--border)', textAlign: 'right', flexShrink: 0 }}>
      <p style={{ fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: 'clamp(18px, 3vw, 24px)', color: 'var(--text)', lineHeight: 1, letterSpacing: '0.02em' }}>
        {format(time, 'hh:mm a')}
      </p>
      <p style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>
        {format(time, "EEEE, d MMM", { locale: es })}
      </p>
    </div>
  );
}