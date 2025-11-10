import { Link } from 'react-router-dom';
export default function Navbar(){
  return (
    <nav className="p-4 border-b flex gap-4">
      <Link to="/">Calendario</Link>
      <Link to="/reservar">Reservar</Link>
      <Link to="/dashboard">Dashboard</Link>
    </nav>
  );
}