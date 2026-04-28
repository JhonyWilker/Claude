import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  Euro,
  PercentIcon,
  Users,
  Utensils,
  TrendingUp,
} from 'lucide-react';
import PageHeader from '../components/PageHeader';
import KpiCard from '../components/KpiCard';
import { useData } from '../lib/store';
import {
  calcularPL,
  semaforoFoodCost,
  semaforoPersonal,
  semaforoPrimeCost,
} from '../lib/calc';
import { fmtDateShort, fmtEuro, fmtNum, fmtPct } from '../lib/format';

type Periodo = '7d' | '30d' | 'mes' | 'ytd';

const PERIODS: { id: Periodo; label: string }[] = [
  { id: '7d', label: '7 días' },
  { id: '30d', label: '30 días' },
  { id: 'mes', label: 'Mes en curso' },
  { id: 'ytd', label: 'Año en curso' },
];

export default function Dashboard() {
  const { cierres, costesFijos, config } = useData();
  const [periodo, setPeriodo] = useState<Periodo>('30d');

  const cierresPeriodo = useMemo(() => {
    const hoy = new Date();
    let desde = new Date();
    if (periodo === '7d') desde.setDate(hoy.getDate() - 7);
    else if (periodo === '30d') desde.setDate(hoy.getDate() - 30);
    else if (periodo === 'mes') desde = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
    else desde = new Date(hoy.getFullYear(), 0, 1);
    return cierres.filter((c) => new Date(c.fecha) >= desde);
  }, [cierres, periodo]);

  const pl = useMemo(
    () => calcularPL(cierresPeriodo, costesFijos, config),
    [cierresPeriodo, costesFijos, config]
  );

  const ticketMedio =
    cierresPeriodo.reduce((a, c) => a + c.cubiertos_totales, 0) > 0
      ? pl.ventas / cierresPeriodo.reduce((a, c) => a + c.cubiertos_totales, 0)
      : 0;

  const cubiertos = cierresPeriodo.reduce((a, c) => a + c.cubiertos_totales, 0);

  const serieVentas = useMemo(
    () =>
      [...cierresPeriodo]
        .sort((a, b) => (a.fecha < b.fecha ? -1 : 1))
        .map((c) => ({
          fecha: fmtDateShort(c.fecha),
          ventas: Number(c.ventas_totales),
          cocina: Number(c.ventas_cocina),
          bebidas: Number(c.ventas_bebidas) + Number(c.ventas_vinos),
          compras: Number(c.compras_dia),
          personal: Number(c.coste_personal_dia),
        })),
    [cierresPeriodo]
  );

  const top5 = useMemo(
    () =>
      [...cierresPeriodo]
        .sort((a, b) => Number(b.ventas_totales) - Number(a.ventas_totales))
        .slice(0, 5),
    [cierresPeriodo]
  );

  const diasConDatos = cierresPeriodo.length;
  const puntoEquilibrio = pl.puntoEquilibrioDiario;
  const ventaMediaDia = diasConDatos > 0 ? pl.ventas / diasConDatos : 0;
  const diasSobreBreakeven = cierresPeriodo.filter(
    (c) => Number(c.ventas_totales) >= puntoEquilibrio
  ).length;

  const alertas: string[] = [];
  if (pl.primeCostPct > config.prime_cost_objetivo)
    alertas.push(
      `Prime Cost en ${fmtPct(pl.primeCostPct)} (objetivo ≤ ${fmtPct(config.prime_cost_objetivo)}).`
    );
  if (pl.foodCostPct > config.food_cost_objetivo + 2)
    alertas.push(
      `Food Cost en ${fmtPct(pl.foodCostPct)} sobre ventas cocina (objetivo ≤ ${fmtPct(
        config.food_cost_objetivo
      )}).`
    );
  if (pl.costePersonalPct > config.personal_cost_objetivo + 2)
    alertas.push(
      `Coste personal en ${fmtPct(pl.costePersonalPct)} (objetivo ≤ ${fmtPct(
        config.personal_cost_objetivo
      )}).`
    );
  if (ventaMediaDia > 0 && ventaMediaDia < puntoEquilibrio)
    alertas.push(
      `Venta media/día (${fmtEuro(ventaMediaDia)}) por debajo del punto de equilibrio (${fmtEuro(
        puntoEquilibrio
      )}).`
    );

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle="Visión de control del negocio en tiempo real"
        actions={
          <div className="flex gap-1 bg-brand-900/60 border border-white/5 rounded-lg p-1">
            {PERIODS.map((p) => (
              <button
                key={p.id}
                onClick={() => setPeriodo(p.id)}
                className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
                  periodo === p.id
                    ? 'bg-accent-500 text-brand-950 font-medium'
                    : 'text-brand-200 hover:bg-white/5'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        }
      />

      {alertas.length > 0 && (
        <div className="card bg-amber-500/5 border-amber-500/20 mb-6">
          <div className="p-4 flex gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-semibold text-amber-200 text-sm">
                Alertas operativas
              </div>
              <ul className="text-sm text-amber-100/80 space-y-0.5 list-disc list-inside">
                {alertas.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KpiCard
          label="Ventas"
          value={fmtEuro(pl.ventas, true)}
          sub={`${diasConDatos} días · media ${fmtEuro(ventaMediaDia, true)}/día`}
          status="neutral"
          icon={<Euro className="w-4 h-4" />}
        />
        <KpiCard
          label="Ticket medio"
          value={fmtEuro(ticketMedio)}
          sub={`${fmtNum(cubiertos)} cubiertos`}
          status="neutral"
          icon={<Users className="w-4 h-4" />}
        />
        <KpiCard
          label="Food Cost"
          value={fmtPct(pl.foodCostPct)}
          sub={`Objetivo ≤ ${fmtPct(config.food_cost_objetivo)}`}
          status={semaforoFoodCost(pl.foodCostPct, config.food_cost_objetivo)}
          icon={<Utensils className="w-4 h-4" />}
        />
        <KpiCard
          label="Coste personal"
          value={fmtPct(pl.costePersonalPct)}
          sub={`Objetivo ≤ ${fmtPct(config.personal_cost_objetivo)}`}
          status={semaforoPersonal(pl.costePersonalPct, config.personal_cost_objetivo)}
          icon={<Users className="w-4 h-4" />}
        />
        <KpiCard
          label="Prime Cost"
          value={fmtPct(pl.primeCostPct)}
          sub={`Food + personal · máx ${fmtPct(config.prime_cost_objetivo)}`}
          status={semaforoPrimeCost(pl.primeCostPct, config.prime_cost_objetivo)}
          icon={<PercentIcon className="w-4 h-4" />}
        />
        <KpiCard
          label="EBITDA estimado"
          value={fmtEuro(pl.ebitda, true)}
          sub={`${fmtPct(pl.ebitdaPct)} sobre ventas`}
          status={pl.ebitdaPct >= config.ebitda_objetivo ? 'verde' : pl.ebitdaPct > 0 ? 'amarillo' : 'rojo'}
          icon={<TrendingUp className="w-4 h-4" />}
        />
        <KpiCard
          label="Costes fijos /mes"
          value={fmtEuro(pl.costesFijos, true)}
          sub={`${pl.diasApertura} días apertura/mes`}
          status="neutral"
        />
        <KpiCard
          label="Punto de equilibrio"
          value={fmtEuro(puntoEquilibrio, true)}
          sub={`${diasSobreBreakeven}/${diasConDatos} días superan break-even`}
          status={
            diasConDatos > 0 && diasSobreBreakeven / diasConDatos >= 0.75
              ? 'verde'
              : diasSobreBreakeven / Math.max(diasConDatos, 1) >= 0.5
                ? 'amarillo'
                : 'rojo'
          }
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-6">
        <div className="card xl:col-span-2">
          <div className="card-header">
            <div>
              <h2 className="font-semibold text-brand-50">Evolución de ventas</h2>
              <p className="text-xs text-brand-400 mt-0.5">
                Cocina vs. bebidas/vinos por día
              </p>
            </div>
          </div>
          <div className="card-body h-80">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={serieVentas} margin={{ left: 0, right: 10, top: 10, bottom: 0 }}>
                <defs>
                  <linearGradient id="gCocina" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#c99a4a" stopOpacity={0.6} />
                    <stop offset="100%" stopColor="#c99a4a" stopOpacity={0.05} />
                  </linearGradient>
                  <linearGradient id="gBeb" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6f8799" stopOpacity={0.6} />
                    <stop offset="100%" stopColor="#6f8799" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                <XAxis dataKey="fecha" stroke="#9fb0c0" fontSize={11} />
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
                <Area
                  type="monotone"
                  dataKey="cocina"
                  name="Cocina"
                  stroke="#c99a4a"
                  fill="url(#gCocina)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="bebidas"
                  name="Bebidas + vinos"
                  stroke="#6f8799"
                  fill="url(#gBeb)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="font-semibold text-brand-50">Costes vs. ventas</h2>
          </div>
          <div className="card-body h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={serieVentas} margin={{ left: 0, right: 10, top: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                <XAxis dataKey="fecha" stroke="#9fb0c0" fontSize={11} />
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
                <Bar dataKey="compras" name="Compras" fill="#ef4444" radius={[4, 4, 0, 0]} />
                <Bar dataKey="personal" name="Personal" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="card xl:col-span-2">
          <div className="card-header">
            <h2 className="font-semibold text-brand-50">Resumen por categoría</h2>
          </div>
          <div className="card-body">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="p-3 rounded-lg bg-brand-950/50 border border-white/5">
                <div className="text-xs text-brand-400">Ventas cocina</div>
                <div className="text-lg font-bold text-brand-50 mt-1">
                  {fmtEuro(pl.ventasCocina, true)}
                </div>
                <div className="text-xs text-brand-400 mt-0.5">
                  {fmtPct((pl.ventasCocina / Math.max(pl.ventas, 1)) * 100)}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-brand-950/50 border border-white/5">
                <div className="text-xs text-brand-400">Bebidas + vinos</div>
                <div className="text-lg font-bold text-brand-50 mt-1">
                  {fmtEuro(pl.ventasBebidas, true)}
                </div>
                <div className="text-xs text-brand-400 mt-0.5">
                  {fmtPct((pl.ventasBebidas / Math.max(pl.ventas, 1)) * 100)}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-brand-950/50 border border-white/5">
                <div className="text-xs text-brand-400">Compras</div>
                <div className="text-lg font-bold text-brand-50 mt-1">
                  {fmtEuro(pl.foodCost, true)}
                </div>
                <div className="text-xs text-brand-400 mt-0.5">
                  {fmtPct((pl.foodCost / Math.max(pl.ventas, 1)) * 100)}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-brand-950/50 border border-white/5">
                <div className="text-xs text-brand-400">Personal</div>
                <div className="text-lg font-bold text-brand-50 mt-1">
                  {fmtEuro(pl.costePersonal, true)}
                </div>
                <div className="text-xs text-brand-400 mt-0.5">
                  {fmtPct(pl.costePersonalPct)}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="font-semibold text-brand-50">Top 5 días</h2>
          </div>
          <div className="card-body">
            {top5.length === 0 ? (
              <p className="text-sm text-brand-400">Sin datos en el periodo.</p>
            ) : (
              <ul className="divide-y divide-white/5">
                {top5.map((c) => (
                  <li key={c.id} className="py-2.5 flex items-center justify-between">
                    <div>
                      <div className="text-sm text-brand-50 font-medium">
                        {fmtDateShort(c.fecha)}
                      </div>
                      <div className="text-xs text-brand-400">
                        {c.cubiertos_totales} cub · {c.tickets} tickets
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-brand-50 tabular-nums">
                        {fmtEuro(Number(c.ventas_totales), true)}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
