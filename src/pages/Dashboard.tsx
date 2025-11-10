import { useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import dayjs from 'dayjs';
import CardInfo from '../components/CardInfo';

type Reserva = {
  id: number;
  inicio: string;
  fin: string;
  personas: number;
  mesa: { id:number; numero:string; capacidad:number };
  cliente: { id:number; nombre:string };
  estado: string;
};

type Mesa = { id:number; numero:string; capacidad:number; activa:boolean };

export default function Dashboard() {
  const hoyISO = dayjs().format('YYYY-MM-DD');

  const [reservas, setReservas] = useState<Reserva[]>([]);
  const [mesas, setMesas] = useState<Mesa[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Carga reservas del día y mesas
  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const [r, m] = await Promise.all([
          api.get<Reserva[]>('/reservas/del-dia', { params: { fecha: hoyISO } }),
          api.get<Mesa[]>('/mesas'),
        ]);
        setReservas(r.data);
        setMesas(m.data);
        setError(null);
      } catch (e: any) {
        const msg = e?.response?.data?.message || e.message || 'Error al cargar el dashboard';
        setError(Array.isArray(msg) ? msg.join(', ') : msg);
      } finally {
        setLoading(false);
      }
    })();
  }, [hoyISO]);

  // KPIs
  const kpis = useMemo(() => {
    if (!reservas.length) {
      return {
        total: 0,
        clientesUnicos: 0,
        ocupadasAhora: 0,
        ocupacionPorc: 0,
      };
    }
    const total = reservas.length;
    const clientesUnicos = new Set(reservas.map(r => r.cliente.id)).size;
    const now = dayjs();
    const ocupadasAhora = reservas.filter(r => now.isAfter(r.inicio) && now.isBefore(r.fin)).length;

    const mesasActivas = mesas.filter(m => m.activa !== false).length || mesas.length || 0;
    const ocupacionPorc = mesasActivas > 0 ? Math.round((ocupadasAhora / mesasActivas) * 100) : 0;

    return { total, clientesUnicos, ocupadasAhora, ocupacionPorc };
  }, [reservas, mesas]);

  // Horas pico (top 3 por cantidad de reservas)
  const horasPico = useMemo(() => {
    const contador: Record<string, number> = {};
    for (const r of reservas) {
      const h = dayjs(r.inicio).format('HH');
      contador[h] = (contador[h] || 0) + 1;
    }
    return Object.entries(contador)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);
  }, [reservas]);

  // Próximas reservas (siguientes 5 a partir de ahora)
  const proximas = useMemo(() => {
    const now = dayjs();
    return reservas
      .filter(r => dayjs(r.fin).isAfter(now))
      .sort((a, b) => dayjs(a.inicio).valueOf() - dayjs(b.inicio).valueOf())
      .slice(0, 5);
  }, [reservas]);

  return (
    <div className="space-y-6">
      <header className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <p className="text-sm text-gray-500">Resumen del {dayjs(hoyISO).format('DD/MM/YYYY')}</p>
        </div>
      </header>

      {/* Estados */}
      {loading && (
        <div className="animate-pulse grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="h-24 rounded-xl bg-white/60 border" />
          <div className="h-24 rounded-xl bg-white/60 border" />
          <div className="h-24 rounded-xl bg-white/60 border" />
          <div className="h-24 rounded-xl bg-white/60 border" />
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-700">
          {error}
        </div>
      )}

      {!loading && !error && (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <CardInfo title="Reservas hoy" value={kpis.total} />
            <CardInfo title="Clientes únicos" value={kpis.clientesUnicos} />
            <CardInfo title="Mesas ocupadas ahora" value={kpis.ocupadasAhora} />
            <CardInfo title="Ocupación actual" value={`${kpis.ocupacionPorc}%`} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Horas pico */}
            <section className="lg:col-span-1 rounded-2xl border bg-white p-4 shadow-sm">
              <h2 className="font-semibold mb-2">Horas pico</h2>
              {horasPico.length === 0 ? (
                <p className="text-sm text-gray-500">Sin datos por ahora.</p>
              ) : (
                <ul className="divide-y">
                  {horasPico.map(([h, c]) => (
                    <li key={h} className="py-2 flex items-center justify-between">
                      <span className="font-medium">{h}:00</span>
                      <span className="text-sm text-gray-600">{c} reservas</span>
                    </li>
                  ))}
                </ul>
              )}
              <p className="text-xs text-gray-400 mt-3">Basado en reservas creadas para hoy.</p>
            </section>

            {/* Próximas reservas */}
            <section className="lg:col-span-2 rounded-2xl border bg-white p-4 shadow-sm">
              <h2 className="font-semibold mb-2">Próximas reservas</h2>
              {proximas.length === 0 ? (
                <p className="text-sm text-gray-500">No hay reservas próximas.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead>
                      <tr className="text-left text-gray-500 border-b">
                        <th className="py-2 pr-4">Hora</th>
                        <th className="py-2 pr-4">Cliente</th>
                        <th className="py-2 pr-4">Mesa</th>
                        <th className="py-2 pr-4">Personas</th>
                        <th className="py-2 pr-4">Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {proximas.map(r => (
                        <tr key={r.id} className="border-b last:border-0">
                          <td className="py-2 pr-4">
                            {dayjs(r.inicio).format('HH:mm')} – {dayjs(r.fin).format('HH:mm')}
                          </td>
                          <td className="py-2 pr-4">{r.cliente?.nombre ?? '-'}</td>
                          <td className="py-2 pr-4">Mesa {r.mesa?.numero}</td>
                          <td className="py-2 pr-4">{r.personas}</td>
                          <td className="py-2 pr-4">
                            <span
                              className={`px-2 py-1 rounded text-xs ${
                                r.estado === 'CONFIRMADA'
                                  ? 'bg-green-50 text-green-700 border border-green-200'
                                  : r.estado === 'CANCELADA'
                                  ? 'bg-red-50 text-red-700 border border-red-200'
                                  : 'bg-gray-50 text-gray-700 border border-gray-200'
                              }`}
                            >
                              {r.estado}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
