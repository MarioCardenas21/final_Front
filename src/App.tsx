import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Calendario from './pages/Calendario';
import Reservar from './pages/Reservar';
import Dashboard from './pages/Dashboard';
import Mesas from './pages/Mesas';

export default function App() {
  return (
    <div className="min-h-screen bg-[var(--color-muted)] text-gray-800">
      {/* Barra superior */}
      <Navbar />

      {/* Contenido principal */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        <Routes>
          <Route path="/" element={<Calendario />} />
          <Route path="/reservar" element={<Reservar />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/mesas" element={<Mesas />} />
        </Routes>
      </main>

      {/* Footer minimal */}
      <footer className="border-t text-center text-sm text-gray-500 py-4 mt-10">
        © {new Date().getFullYear()} RestoReservas — Todos los derechos reservados
      </footer>
    </div>
  );
}
