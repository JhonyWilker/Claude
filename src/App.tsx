import { useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import AppShell from './components/AppShell';
import Dashboard from './pages/Dashboard';
import CierreDiario from './pages/CierreDiario';
import Financiero from './pages/Financiero';
import Escandallos from './pages/Escandallos';
import Configuracion from './pages/Configuracion';
import { useData } from './lib/store';

export default function App() {
  const loadAll = useData((s) => s.loadAll);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/cierre-diario" element={<CierreDiario />} />
        <Route path="/financiero" element={<Financiero />} />
        <Route path="/escandallos" element={<Escandallos />} />
        <Route path="/configuracion" element={<Configuracion />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>
    </Routes>
  );
}
