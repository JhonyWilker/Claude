import { NavLink, Outlet } from 'react-router-dom';
import {
  BarChart3,
  CalculatorIcon,
  ClipboardList,
  LineChart,
  Settings,
  Utensils,
} from 'lucide-react';
import { useData } from '../lib/store';

const nav = [
  { to: '/dashboard',    label: 'Dashboard',       icon: BarChart3 },
  { to: '/cierre-diario', label: 'Cierre diario',   icon: ClipboardList },
  { to: '/financiero',   label: 'Financiero · P&L', icon: LineChart },
  { to: '/escandallos',  label: 'Escandallos',     icon: CalculatorIcon },
  { to: '/configuracion', label: 'Configuración',   icon: Settings },
];

export default function AppShell() {
  const usingDemo = useData((s) => s.usingDemo);
  const config = useData((s) => s.config);

  return (
    <div className="min-h-screen flex">
      <aside className="w-64 shrink-0 border-r border-white/5 bg-brand-950/80 backdrop-blur sticky top-0 h-screen flex flex-col">
        <div className="px-5 py-5 border-b border-white/5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-accent-500/20 border border-accent-500/40 flex items-center justify-center">
              <Utensils className="w-5 h-5 text-accent-500" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-sm text-brand-50 truncate">
                {config.nombre}
              </div>
              <div className="text-xs text-brand-400 truncate">
                {config.ubicacion}
              </div>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {nav.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors
                 ${isActive
                   ? 'bg-accent-500/15 text-accent-500 border border-accent-500/30'
                   : 'text-brand-200 hover:bg-white/5 hover:text-brand-50 border border-transparent'}`
              }
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-white/5">
          <div
            className={`text-[11px] px-3 py-2 rounded-lg border ${
              usingDemo
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
            }`}
          >
            {usingDemo ? (
              <>
                <div className="font-semibold">Modo demo</div>
                <div className="opacity-80 mt-0.5">
                  Configura Supabase en <code>.env</code> para guardar datos reales.
                </div>
              </>
            ) : (
              <div className="font-semibold">Conectado a Supabase</div>
            )}
          </div>
        </div>
      </aside>

      <main className="flex-1 min-w-0">
        <div className="max-w-[1600px] mx-auto px-6 py-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
