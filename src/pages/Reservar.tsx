import { useEffect, useMemo, useState } from 'react';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import { api } from '../api';
dayjs.extend(utc);

type Cliente = { id:number; nombre:string; telefono?:string };
type Mesa = { id:number; numero:string; capacidad:number };
type Slot = { inicio:string; fin:string };

// --- Modal de nuevo cliente -----------------------
function NuevoClienteModal({
  open, onClose, onCreated
}:{ open:boolean; onClose:()=>void; onCreated:(c:Cliente)=>void }) {
  const [nombre, setNombre]   = useState('');
  const [telefono, setTel]    = useState('');
  const [saving, setSaving]   = useState(false);
  if(!open) return null;

  const save = async ()=>{
    if(!nombre.trim()) return alert('Nombre es obligatorio');
    try{
      setSaving(true);
      const { data } = await api.post('/clientes', { nombre, telefono:telefono||undefined });
      onCreated(data);
      setNombre(''); setTel(''); onClose();
    }catch(e:any){
      const m = e?.response?.data?.message || e.message;
      alert(Array.isArray(m)? m.join(', '): m);
    }finally{ setSaving(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/40 grid place-items-center z-50">
      <div className="card w-full max-w-md p-5 space-y-3">
        <h3 className="text-lg font-semibold">Nuevo cliente</h3>
        <input className="border rounded-lg p-2 w-full" placeholder="Nombre"
               value={nombre} onChange={e=>setNombre(e.target.value)}/>
        <input className="border rounded-lg p-2 w-full" placeholder="Teléfono (opcional)"
               value={telefono} onChange={e=>setTel(e.target.value)}/>
        <div className="flex justify-end gap-2">
          <button className="btn btn-outline" onClick={onClose} disabled={saving}>Cancelar</button>
          <button className="btn" onClick={save} disabled={saving}>
            {saving?'Guardando…':'Guardar'}
          </button>
        </div>
      </div>
    </div>
  );
}

// --- Componente principal -------------------------
export default function Reservar(){
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [mesas, setMesas]       = useState<Mesa[]>([]);
  const [fecha, setFecha]       = useState(dayjs().format('YYYY-MM-DD'));
  const [slots, setSlots]       = useState<Slot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [sending, setSending]   = useState(false);
  const [showNuevoCliente, setShowNuevo] = useState(false);

  const [form, setForm] = useState({
    clienteId:'', mesaId:'', personas:1, inicio:''
  });

  // Cargar combos
  useEffect(()=>{ (async ()=>{
    const [c, m] = await Promise.all([ api.get('/clientes'), api.get('/mesas') ]);
    setClientes(c.data); setMesas(m.data);
  })(); }, []);

  // Cargar disponibilidad del backend (los slots se verán bonitos abajo)
  useEffect(()=>{ (async ()=>{
    setLoadingSlots(true);
    try{
      const { data } = await api.get('/reservas/disponibilidad', { params:{ fecha } });
      setSlots(data);
      setForm(f => ({ ...f, inicio: data.some((s:Slot)=>s.inicio===f.inicio) ? f.inicio : '' }));
    } finally { setLoadingSlots(false); }
  })(); }, [fecha]);

  const mesaSel = useMemo(()=> mesas.find(m=>m.id===Number(form.mesaId)), [mesas, form.mesaId]);
  const sobreCap   = !!mesaSel && Number(form.personas) > mesaSel.capacidad;

  async function reservar(){
    if(!form.clienteId || !form.mesaId || !form.inicio) return alert('Completa cliente, mesa y horario.');
    if(sobreCap) return alert('Personas exceden la capacidad de la mesa.');
    try{
      setSending(true);
      await api.post('/reservas', {
        ...form,
        clienteId:Number(form.clienteId),
        mesaId:Number(form.mesaId),
        personas:Number(form.personas),
      });
      setForm(f=>({ ...f, inicio:'' }));
      alert('Reserva creada ✅');
    }catch(e:any){
      const m = e?.response?.data?.message || e.message;
      alert(`No se pudo reservar: ${Array.isArray(m)? m.join(', '): m}`);
    }finally{ setSending(false); }
  }

  // --- UI ---
  return (
    <>
      {/* Hero */}
      <section className="mb-6">
        <div className="card p-6 shadow-soft bg-gradient-to-r from-white to-[#fff7f7]">
          <h1 className="text-2xl md:text-3xl font-bold">Crear reserva</h1>
          <p className="text-sm text-gray-600 mt-1">
            Selecciona cliente, mesa y un horario disponible. Horario del local: <b>10:00–22:00</b>, intervalos de <b>90 min</b>.
          </p>
        </div>
      </section>

      {/* Layout 2 columnas en desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Columna izquierda: filtros/formulario */}
        <div className="lg:col-span-1 card p-5 space-y-4">
          {/* Cliente */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="font-semibold">Cliente</label>
              <button className="btn btn-outline !py-1" onClick={()=>setShowNuevo(true)}>+ Nuevo</button>
            </div>
            <select className="border p-2 rounded-lg w-full"
              value={form.clienteId}
              onChange={e=>setForm({...form, clienteId:e.target.value})}>
              <option value="">Seleccione</option>
              {clientes.map(c=> <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
          </div>

          {/* Mesa / personas */}
          <div className="grid grid-cols-5 gap-3">
            <div className="col-span-3">
              <label className="font-semibold block mb-2">Mesa</label>
              <select className="border p-2 rounded-lg w-full"
                value={form.mesaId}
                onChange={e=>setForm({...form, mesaId:e.target.value})}>
                <option value="">Seleccione</option>
                {mesas.map(m=>(
                  <option key={m.id} value={m.id}>Mesa {m.numero} (cap. {m.capacidad})</option>
                ))}
              </select>
            </div>
            <div className="col-span-2">
              <label className="font-semibold block mb-2">Personas</label>
              <input type="number" min={1}
                     className="border p-2 rounded-lg w-full"
                     value={form.personas}
                     onChange={e=>setForm({...form, personas:Number(e.target.value)})}/>
              {sobreCap && <div className="text-xs text-red-500 mt-1">Excede capacidad</div>}
            </div>
          </div>

          {/* Fecha */}
          <div>
            <label className="font-semibold block mb-2">Fecha</label>
            <input type="date" className="border p-2 rounded-lg w-full"
                   value={fecha} onChange={e=>setFecha(e.target.value)}/>
          </div>

          {/* Resumen y CTA */}
          <div className="border-t pt-4 flex items-center justify-between">
            <div className="text-sm">
              {form.inicio
                ? <span className="badge">Seleccionado: {dayjs(form.inicio).format('DD/MM HH:mm')}</span>
                : <span className="text-gray-500">Selecciona un horario</span>}
            </div>
            <button
              onClick={reservar}
              className="btn"
              disabled={sending || !form.clienteId || !form.mesaId || !form.inicio || sobreCap}
            >
              {sending ? 'Reservando…' : 'Reservar'}
            </button>
          </div>
        </div>

        {/* Columna derecha: grid de horarios */}
        <div className="lg:col-span-2">
          <div className="card p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold">Horarios disponibles</h3>
              <span className="text-sm text-gray-500">{loadingSlots?'Cargando…':`${slots.length} opciones`}</span>
            </div>

            {slots.length === 0 && !loadingSlots && (
              <div className="p-6 text-center text-gray-500">No hay horarios para esta fecha.</div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {slots.map((s, i)=>{
                const sel = form.inicio === s.inicio;
                return (
                  <button key={i}
                    onClick={()=>setForm({...form, inicio:s.inicio})}
                    className={[
                      "w-full text-left border rounded-xl p-3 transition",
                      "hover:border-[var(--color-primary)] hover:shadow-soft",
                      sel ? "bg-[var(--color-primary)] text-white border-[var(--color-primary)]" : "bg-white"
                    ].join(' ')}
                  >
                    <div className="font-semibold">
                      {dayjs(s.inicio).format('HH:mm')} – {dayjs(s.fin).format('HH:mm')}
                    </div>
                    <div className={sel?"text-white/90":"text-gray-500 text-sm"}>
                      Duración 90 min
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <NuevoClienteModal
        open={showNuevoCliente}
        onClose={()=>setShowNuevo(false)}
        onCreated={(c)=>{ setClientes(p=>[c, ...p]); setForm(f=>({...f, clienteId:String(c.id)})); }}
      />
    </>
  );
}
