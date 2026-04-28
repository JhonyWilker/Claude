import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import { useData } from '../lib/store';
import { calcularPL } from '../lib/calc';
import { fmtEuro, fmtPct } from '../lib/format';

type MesKey = string; // YYYY-MM

export default function Financiero() {
  const { cierres, costesFijos, config } = useData();

  const mesesDisponibles = useMemo(() => {
    const set = new Set<MesKey>();
    cierres.forEach((c) => set.add(c.fecha.slice(0, 7)));
    return Array.from(set).sort((a, b) => (a < b ? 1 : -1));
  }, [cierres]);

  const [mes, setMes] = useState<MesKey>(mesesDisponibles[0] ?? new Date().toISOString().slice(0, 7));

  const cierresMes = useMemo(
    () => cierres.filter((c) => c.fecha.startsWith(mes)),
    [cierres, mes]
  );

  const pl = useMemo(
    () => calcularPL(cierresMes, costesFijos, config),
    [cierresMes, costesFijos, config]
  );

  const costesPorCategoria = useMemo(() => {
    const map = new Map<string, number>();
    costesFijos
      .filter((c) => c.activo)
      .forEach((c) => {
        map.set(
          c.categoria,
          (map.get(c.categoria) ?? 0) + Number(c.importe_mensual_equivalente)
        );
      });
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [costesFijos]);

  const serieMensual = useMemo(() => {
    const byMes = new Map<MesKey, { ventas: number; compras: number; personal: number }>();
    cierres.forEach((c) => {
      const k = c.fecha.slice(0, 7);
      const cur = byMes.get(k) ?? { ventas: 0, compras: 0, personal: 0 };
      cur.ventas += Number(c.ventas_totales);
      cur.compras += Number(c.compras_dia);
      cur.personal += Number(c.coste_personal_dia);
      byMes.set(k, cur);
    });
    return Array.from(byMes.entries())
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .slice(-12)
      .map(([k, v]) => ({ mes: k, ...v }));
  }, [cierres]);

  const pieColors = ['#c99a4a', '#6f8799', '#8b5cf6', '#10b981', '#ef4444', '#f59e0b'];

  const exportCSV = () => {
    const header = [
      'fecha',
      'dia',
      'ventas_totales',
      'ventas_cocina',
      'ventas_bebidas',
      'ventas_vinos',
      'ventas_postres',
      'cubiertos',
      'tickets',
      'compras',
      'personal',
      'cortesias',
    ];
    const rows = [...cierresMes]
      .sort((a, b) => (a.fecha < b.fecha ? -1 : 1))
      .map((c) =>
        [
          c.fecha,
          c.dia_semana,
          c.ventas_totales,
          c.ventas_cocina,
          c.ventas_bebidas,
          c.ventas_vinos,
          c.ventas_postres,
          c.cubiertos_totales,
          c.tickets,
          c.compras_dia,
          c.coste_personal_dia,
          c.cortesias_importe,
        ].join(',')
      );
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cierres-${mes}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <PageHeader
        title="Financiero · Cuenta de resultados"
        subtitle="P&L operativo del restaurante con cálculo de EBITDA."
        actions={
          <>
            <select
              className="input w-auto"
              value={mes}
              onChange={(e) => setMes(e.target.value)}
            >
              {mesesDisponibles.length === 0 && (
                <option value={mes}>{mes}</option>
              )}
              {mesesDisponibles.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            <button onClick={exportCSV} className="btn btn-secondary">
              <Download className="w-4 h-4" /> Exportar CSV
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-6">
        <div className="card xl:col-span-2">
          <div className="card-header">
            <h2 className="font-semibold text-brand-50">Cuenta de resultados — {mes}</h2>
            <span className="text-xs text-brand-400">
              {cierresMes.length} días de actividad
            </span>
          </div>
          <div className="card-body p-0">
            <table className="w-full">
              <tbody className="divide-y divide-white/5">
                <PLRow label="Ventas totales" value={pl.ventas} pct={100} bold />
                <PLRow label="  Ventas cocina" value={pl.ventasCocina} pct={(pl.ventasCocina / Math.max(pl.ventas, 1)) * 100} muted />
                <PLRow label="  Ventas bebida + vino" value={pl.ventasBebidas} pct={(pl.ventasBebidas / Math.max(pl.ventas, 1)) * 100} muted />
                <PLRow
                  label="− Coste de materia prima (Food Cost)"
                  value={-pl.foodCost}
                  pct={-pl.foodCostPct}
                  danger
                />
                <PLRow
                  label="= MARGEN BRUTO"
                  value={pl.margenBruto}
                  pct={pl.margenBrutoPct}
                  bold
                  highlight
                />
                <PLRow
                  label="− Coste de personal"
                  value={-pl.costePersonal}
                  pct={-pl.costePersonalPct}
                  danger
                />
                <PLRow
                  label="= MARGEN OPERATIVO (Contribución)"
                  value={pl.margenBruto - pl.costePersonal}
                  pct={((pl.margenBruto - pl.costePersonal) / Math.max(pl.ventas, 1)) * 100}
                  bold
                  highlight
                />
                <PLRow
                  label="− Costes fijos mensuales"
                  value={-pl.costesFijos}
                  pct={-pl.costesFijosPct}
                  danger
                />
                <PLRow
                  label="= EBITDA"
                  value={pl.ebitda}
                  pct={pl.ebitdaPct}
                  bold
                  highlight
                />
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="font-semibold text-brand-50">Costes fijos por categoría</h2>
          </div>
          <div className="card-body h-72">
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={costesPorCategoria}
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={2}
                  dataKey="value"
                  nameKey="name"
                  label={(entry) => entry.name}
                  labelLine={false}
                >
                  {costesPorCategoria.map((_, i) => (
                    <Cell key={i} fill={pieColors[i % pieColors.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#11171f',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                  formatter={(v: number) => fmtEuro(v, true)}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 mb-6">
        <div className="card">
          <div className="card-header">
            <h2 className="font-semibold text-brand-50">Tendencia mensual</h2>
            <span className="text-xs text-brand-400">Últimos 12 meses con datos</span>
          </div>
          <div className="card-body h-80">
            <ResponsiveContainer>
              <BarChart data={serieMensual} margin={{ left: 0, right: 10, top: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                <XAxis dataKey="mes" stroke="#9fb0c0" fontSize={11} />
                <YAxis stroke="#9fb0c0" fontSize={11} tickFormatter={(v) => `${v}€`} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#11171f',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                  formatter={(v: number) => fmtEuro(v, true)}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="ventas" name="Ventas" fill="#c99a4a" radius={[4, 4, 0, 0]} />
                <Bar dataKey="compras" name="Compras" fill="#ef4444" radius={[4, 4, 0, 0]} />
                <Bar dataKey="personal" name="Personal" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="font-semibold text-brand-50">Desglose de costes fijos</h2>
          </div>
          <div className="card-body p-0">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="table-head">Concepto</th>
                  <th className="table-head">Categoría</th>
                  <th className="table-head">Periodicidad</th>
                  <th className="table-head text-right">Importe</th>
                  <th className="table-head text-right">€/mes</th>
                </tr>
              </thead>
              <tbody>
                {costesFijos.map((c) => (
                  <tr key={c.id} className="table-row">
                    <td className="table-cell text-brand-50">{c.concepto}</td>
                    <td className="table-cell">
                      <span className="badge badge-neutral">{c.categoria}</span>
                    </td>
                    <td className="table-cell text-brand-300">{c.periodicidad}</td>
                    <td className="table-cell text-right tabular-nums">
                      {fmtEuro(Number(c.importe))}
                    </td>
                    <td className="table-cell text-right tabular-nums font-semibold text-brand-50">
                      {fmtEuro(Number(c.importe_mensual_equivalente))}
                    </td>
                  </tr>
                ))}
                <tr className="border-t-2 border-white/10">
                  <td className="table-cell font-bold text-brand-50" colSpan={4}>
                    Total costes fijos mensuales
                  </td>
                  <td className="table-cell text-right tabular-nums font-bold text-accent-500">
                    {fmtEuro(pl.costesFijos)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MiniStat
          label="Punto de equilibrio diario"
          value={fmtEuro(pl.puntoEquilibrioDiario)}
          hint={`${pl.diasApertura} días/mes de apertura`}
        />
        <MiniStat
          label="Prime Cost"
          value={fmtPct(pl.primeCostPct)}
          hint={`Objetivo ≤ ${fmtPct(config.prime_cost_objetivo)}`}
          status={pl.primeCostPct <= config.prime_cost_objetivo ? 'verde' : 'rojo'}
        />
        <MiniStat
          label="EBITDA % s/ventas"
          value={fmtPct(pl.ebitdaPct)}
          hint={`Objetivo ≥ ${fmtPct(config.ebitda_objetivo)}`}
          status={pl.ebitdaPct >= config.ebitda_objetivo ? 'verde' : pl.ebitdaPct > 0 ? 'amarillo' : 'rojo'}
        />
        <MiniStat
          label="Días de actividad"
          value={String(cierresMes.length)}
          hint="Días con cierre registrado"
        />
      </div>
    </>
  );
}

function PLRow({
  label,
  value,
  pct,
  bold,
  danger,
  muted,
  highlight,
}: {
  label: string;
  value: number;
  pct: number;
  bold?: boolean;
  danger?: boolean;
  muted?: boolean;
  highlight?: boolean;
}) {
  return (
    <tr className={highlight ? 'bg-accent-500/5' : ''}>
      <td
        className={`px-5 py-3 text-sm ${
          bold ? 'font-bold text-brand-50' : muted ? 'text-brand-300' : 'text-brand-100'
        }`}
      >
        {label}
      </td>
      <td
        className={`px-5 py-3 text-right tabular-nums text-sm ${
          bold ? 'font-bold text-brand-50' : danger ? 'text-rose-300' : 'text-brand-100'
        }`}
      >
        {fmtEuro(value)}
      </td>
      <td
        className={`px-5 py-3 text-right tabular-nums text-xs w-20 ${
          bold ? 'text-brand-50 font-semibold' : 'text-brand-400'
        }`}
      >
        {fmtPct(pct)}
      </td>
    </tr>
  );
}

function MiniStat({
  label,
  value,
  hint,
  status = 'neutral',
}: {
  label: string;
  value: string;
  hint?: string;
  status?: 'verde' | 'amarillo' | 'rojo' | 'neutral';
}) {
  const colors = {
    verde: 'border-emerald-500/30 bg-emerald-500/5',
    amarillo: 'border-amber-500/30 bg-amber-500/5',
    rojo: 'border-rose-500/30 bg-rose-500/5',
    neutral: 'border-white/5 bg-brand-900/60',
  };
  return (
    <div className={`card p-5 ${colors[status]}`}>
      <div className="kpi-label">{label}</div>
      <div className="kpi-value mt-1">{value}</div>
      {hint && <div className="kpi-sub mt-1">{hint}</div>}
    </div>
  );
}
