import { useEffect, useState } from 'react';
import { api } from '../api';

type Mesa = { id:number; numero:string; capacidad:number; ubicacion?:string; activa:boolean };

export default function Mesas(){
  const [mesas, setMesas] = useState<Mesa[]>([]);
  const [modo, setModo] = useState<'crear'|'editar'>('crear');
  const [form, setForm] = useState<Partial<Mesa>>({ numero:'', capacidad:2, ubicacion:'', activa:true });
  const [editId, setEditId] = useState<number|undefined>(undefined);

  async function load() {
    const { data } = await api.get('/mesas');
    setMesas(data);
  }
  useEffect(()=>{ load(); }, []);

  function onChange<K extends keyof Mesa>(k:K, v:any) {
    setForm({ ...form, [k]: v });
  }

  async function crear(e:any){
    e.preventDefault();
    await api.post('/mesas', { numero: form.numero, capacidad:+(form.capacidad||1), ubicacion: form.ubicacion, activa: form.activa });
    setForm({ numero:'', capacidad:2, ubicacion:'', activa:true });
    await load();
  }

  function toEditar(m:Mesa){
    setModo('editar'); setEditId(m.id);
    setForm({ numero:m.numero, capacidad:m.capacidad, ubicacion:m.ubicacion, activa:m.activa });
  }

  async function guardarEdicion(e:any){
    e.preventDefault();
    if(!editId) return;
    await api.patch(`/mesas/${editId}`, { numero: form.numero, capacidad:+(form.capacidad||1), ubicacion: form.ubicacion, activa: form.activa });
    setModo('crear'); setEditId(undefined);
    setForm({ numero:'', capacidad:2, ubicacion:'', activa:true });
    await load();
  }

  async function eliminar(id:number){
    if(!confirm('¿Eliminar mesa?')) return;
    await api.delete(`/mesas/${id}`);
    await load();
  }

  return (
    <div className="p-4">
      <h1 className="text-2xl font-semibold mb-4">Mesas</h1>

      {/* Formulario */}
      <form className="grid grid-cols-1 md:grid-cols-5 gap-2 items-end mb-6" onSubmit={modo==='crear'?crear:guardarEdicion}>
        <label className="block">
          <div>Número</div>
          <input className="border p-2 w-full" value={form.numero||''} onChange={e=>onChange('numero', e.target.value)} required />
        </label>
        <label className="block">
          <div>Capacidad</div>
          <input type="number" min={1} className="border p-2 w-full" value={form.capacidad||1} onChange={e=>onChange('capacidad', +e.target.value)} required />
        </label>
        <label className="block">
          <div>Ubicación</div>
          <input className="border p-2 w-full" value={form.ubicacion||''} onChange={e=>onChange('ubicacion', e.target.value)} />
        </label>
        <label className="block">
          <div>Activa</div>
          <select className="border p-2 w-full" value={String(form.activa)} onChange={e=>onChange('activa', e.target.value === 'true')}>
            <option value="true">Sí</option>
            <option value="false">No</option>
          </select>
        </label>
        <button className="bg-black text-white px-4 py-2 rounded">
          {modo==='crear' ? 'Crear' : 'Guardar'}
        </button>
      </form>

      {/* Tabla */}
      <div className="overflow-x-auto">
        <table className="min-w-full border">
          <thead>
            <tr className="bg-gray-100">
              <th className="p-2 border">#</th>
              <th className="p-2 border">Capacidad</th>
              <th className="p-2 border">Ubicación</th>
              <th className="p-2 border">Activa</th>
              <th className="p-2 border">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {mesas.map(m=>(
              <tr key={m.id}>
                <td className="p-2 border">Mesa {m.numero}</td>
                <td className="p-2 border">{m.capacidad}</td>
                <td className="p-2 border">{m.ubicacion||'-'}</td>
                <td className="p-2 border">{m.activa ? 'Sí' : 'No'}</td>
                <td className="p-2 border space-x-2">
                  <button className="px-2 py-1 border rounded" onClick={()=>toEditar(m)}>Editar</button>
                  <button className="px-2 py-1 border rounded" onClick={()=>eliminar(m.id)}>Eliminar</button>
                </td>
              </tr>
            ))}
            {mesas.length===0 && <tr><td className="p-2 border" colSpan={5}>Sin mesas</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
