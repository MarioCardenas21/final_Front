import FullCalendar from '@fullcalendar/react';
import timeGridPlugin from '@fullcalendar/timegrid';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import esLocale from '@fullcalendar/core/locales/es';
import { EventInput } from '@fullcalendar/core';
import { useEffect, useState } from 'react';
import { api } from '../api';
import dayjs from 'dayjs';

export default function Calendario() {
  // 👇 FullCalendar tipado correcto
  const [events, setEvents] = useState<EventInput[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load(date: Date) {
    try {
      setLoading(true);
      setError(null);
      const d = dayjs(date).format('YYYY-MM-DD');
      const { data } = await api.get('/reservas/del-dia', { params: { fecha: d } });

      const evts: EventInput[] = data.map((r: any) => ({
        id: String(r.id),                               // 👈 id como string
        title: `Mesa ${r.mesa?.numero ?? '-'} (${r.personas})`,
        start: r.inicio,                                // ISO con Z
        end: r.fin,
        // extendedProps: { estado: r.estado }          // (opcional para estilos por estado)
      }));

      setEvents(evts);
    } catch (e: any) {
      const msg = e?.response?.data?.message || e.message || 'Error al cargar reservas';
      setError(Array.isArray(msg) ? msg.join(', ') : msg);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(new Date()); }, []);

  return (
    <div className="p-4 space-y-3">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Calendario de Reservas</h1>
          <p className="text-sm text-gray-500">Vista diaria/semanal/mensual</p>
        </div>
        {loading && <span className="text-xs text-gray-500">Cargando…</span>}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-red-700">
          {error}
        </div>
      )}

      <div className="rounded-xl border bg-white p-2 shadow-sm">
        <FullCalendar
          plugins={[timeGridPlugin, dayGridPlugin, interactionPlugin]}
          locales={[esLocale]}
          locale="es"
          timeZone="UTC"                 // tus horas vienen en Z, así no se desfasan
          initialView="timeGridDay"
          height="80vh"

          headerToolbar={{
            left: 'prev,next today',
            center: 'title',
            right: 'timeGridDay,timeGridWeek,dayGridMonth',
          }}
          buttonText={{ today: 'hoy', month: 'mes', week: 'semana', day: 'día' }}

          businessHours={{ daysOfWeek: [0,1,2,3,4,5,6], startTime: '10:00', endTime: '22:00' }}
          slotMinTime="06:00:00"
          slotMaxTime="23:00:00"
          slotDuration="00:30:00"
          slotLabelInterval="01:00"
          nowIndicator
          stickyHeaderDates

          events={events}               // 👈 ya tipado correctamente

          datesSet={(arg) => load(arg.start)}

          eventTimeFormat={{ hour: '2-digit', minute: '2-digit', meridiem: false }}
          eventDisplay="block"
          eventOverlap={false}
          eventClassNames={() => ['bg-blue-600', 'border-0', 'text-white', 'rounded-md', 'px-2']}
          dayMaxEvents

          eventClick={(info) => {
            const ev = info.event;
            const start = dayjs(ev.start!).format('HH:mm');
            const end = dayjs(ev.end!).format('HH:mm');
            alert(`${ev.title}\n${start} – ${end}`);
          }}
        />
      </div>
    </div>
  );
}
