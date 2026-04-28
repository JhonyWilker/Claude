import { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import { ChefHat, Plus, Trash2 } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import { useData } from '../lib/store';
import { calcularEscandallo, clasificarMenu, semaforoFoodCost } from '../lib/calc';
import { fmtEuro, fmtNum, fmtPct } from '../lib/format';
import type { Plato } from '../lib/types';

const CATEGORIAS = ['arroz', 'brasa', 'marisco', 'pescado', 'tapa', 'postre', 'entrante', 'principal', 'bebida'];

const CLASIF_MAP = {
  estrella: { label: '⭐ Estrella', clase: 'badge-green',    accion: 'Potenciar y proteger' },
  vaca:     { label: '🐄 Vaca',     clase: 'badge-yellow',   accion: 'Mejorar margen sin perder demanda' },
  puzzle:   { label: '❓ Puzzle',   clase: 'badge-neutral',  accion: 'Promocionar en sala / rediseñar' },
  perro:    { label: '🐕 Perro',    clase: 'badge-red',      accion: 'Eliminar o reformular' },
} as const;

export default function Escandallos() {
  const {
    platos, ingredientes, platoIngredientes, config,
    upsertPlato, deletePlato,
    upsertIngrediente, deleteIngrediente,
    upsertPlatoIngrediente, deletePlatoIngrediente,
  } = useData();

  const [selectedPlato, setSelectedPlato] = useState<string | null>(platos[0]?.id ?? null);
  const [tab, setTab] = useState<'platos' | 'ingredientes' | 'ingenieria'>('platos');

  const escandallos = useMemo(() => {
    const base = platos.map((p) =>
      calcularEscandallo(p, platoIngredientes.filter((pi) => pi.plato_id === p.id), ingredientes)
    );
    return clasificarMenu(base);
  }, [platos, platoIngredientes, ingredientes]);

  const escandalloActivo = escandallos.find((e) => e.plato.id === selectedPlato);
  const ingPlato = platoIngredientes.filter((pi) => pi.plato_id === selectedPlato);

  const [nuevoPlato, setNuevoPlato] = useState({ nombre: '', categoria: 'principal', precio_venta: 0 });

  const addPlato = async () => {
    if (!nuevoPlato.nombre) return;
    await upsertPlato(nuevoPlato);
    setNuevoPlato({ nombre: '', categoria: 'principal', precio_venta: 0 });
  };

  return (
    <>
      <PageHeader
        title="Escandallos y rentabilidad por plato"
        subtitle="Calcula el coste real, food cost y margen de cada plato de la carta."
        actions={
          <div className="flex gap-1 bg-brand-900/60 border border-white/5 rounded-lg p-1">
            {(['platos', 'ingredientes', 'ingenieria'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`px-3 py-1.5 text-sm rounded-md transition-colors capitalize ${
                  tab === t ? 'bg-accent-500 text-brand-950 font-medium' : 'text-brand-200 hover:bg-white/5'
                }`}
              >
                {t === 'ingenieria' ? 'Ingeniería de carta' : t}
              </button>
            ))}
          </div>
        }
      />

      {tab === 'platos' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          <div className="card xl:col-span-1">
            <div className="card-header">
              <h2 className="font-semibold text-brand-50">Carta</h2>
              <span className="text-xs text-brand-400">{platos.length} platos</span>
            </div>
            <div className="card-body space-y-3">
              <div className="flex gap-2">
                <input
                  className="input"
                  placeholder="Nombre del plato"
                  value={nuevoPlato.nombre}
                  onChange={(e) => setNuevoPlato((p) => ({ ...p, nombre: e.target.value }))}
                />
                <input
                  type="number"
                  step="0.01"
                  className="input w-24"
                  placeholder="PVP"
                  value={nuevoPlato.precio_venta || ''}
                  onChange={(e) =>
                    setNuevoPlato((p) => ({ ...p, precio_venta: Number(e.target.value || 0) }))
                  }
                />
                <button onClick={addPlato} className="btn btn-primary shrink-0">
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <ul className="divide-y divide-white/5 max-h-[70vh] overflow-y-auto">
                {escandallos.map((e) => {
                  const status = semaforoFoodCost(e.food_cost_pct, config.food_cost_objetivo);
                  const colorDot =
                    status === 'verde' ? 'bg-emerald-400' : status === 'amarillo' ? 'bg-amber-400' : 'bg-rose-400';
                  return (
                    <li
                      key={e.plato.id}
                      onClick={() => setSelectedPlato(e.plato.id)}
                      className={`p-3 cursor-pointer rounded-md transition-colors ${
                        selectedPlato === e.plato.id ? 'bg-accent-500/10 border-l-2 border-accent-500' : 'hover:bg-white/[0.03]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className={`w-2 h-2 rounded-full ${colorDot} shrink-0`} />
                          <div className="min-w-0">
                            <div className="text-sm text-brand-50 font-medium truncate">
                              {e.plato.nombre}
                            </div>
                            <div className="text-xs text-brand-400">
                              {e.plato.categoria} · FC {fmtPct(e.food_cost_pct)}
                            </div>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-sm font-semibold text-brand-50">
                            {fmtEuro(e.plato.precio_venta)}
                          </div>
                          <div className="text-xs text-brand-400">margen {fmtEuro(e.margen_eur)}</div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          <div className="xl:col-span-2 space-y-4">
            {escandalloActivo ? (
              <EscandalloDetalle
                escandalloId={escandalloActivo.plato.id}
                onDelete={() => {
                  if (confirm(`¿Eliminar "${escandalloActivo.plato.nombre}"?`)) {
                    deletePlato(escandalloActivo.plato.id).then(() => setSelectedPlato(null));
                  }
                }}
              />
            ) : (
              <div className="card p-10 text-center">
                <ChefHat className="w-12 h-12 mx-auto text-brand-400" />
                <p className="mt-4 text-brand-300">
                  Selecciona un plato o crea uno nuevo para editar su escandallo.
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {ingPlato.length > 0 && escandalloActivo && (
                <>
                  <MiniBox label="Coste ingredientes" value={fmtEuro(escandalloActivo.coste_total)} />
                  <MiniBox label="+ Merma limpieza" value={fmtEuro(escandalloActivo.coste_con_merma - escandalloActivo.coste_total)} />
                  <MiniBox label="PVP" value={fmtEuro(escandalloActivo.plato.precio_venta)} />
                  <MiniBox
                    label="Food Cost"
                    value={fmtPct(escandalloActivo.food_cost_pct)}
                    status={semaforoFoodCost(escandalloActivo.food_cost_pct, config.food_cost_objetivo)}
                  />
                  <MiniBox label="Margen €" value={fmtEuro(escandalloActivo.margen_eur)} />
                  <MiniBox label="Margen %" value={fmtPct(escandalloActivo.margen_pct)} />
                  <MiniBox
                    label={`Precio recomendado @${fmtPct(config.food_cost_objetivo)} FC`}
                    value={fmtEuro(escandalloActivo.coste_con_merma / (config.food_cost_objetivo / 100))}
                  />
                  <MiniBox label="Uds vendidas/mes" value={fmtNum(escandalloActivo.plato.unidades_vendidas_mes)} />
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'ingredientes' && (
        <IngredientesTab />
      )}

      {tab === 'ingenieria' && (
        <IngenieriaTab />
      )}
    </>
  );

  function EscandalloDetalle({ escandalloId, onDelete }: { escandalloId: string; onDelete: () => void }) {
    const plato = platos.find((p) => p.id === escandalloId)!;
    const [editing, setEditing] = useState<Plato>(plato);
    const [nuevoIng, setNuevoIng] = useState<{ ingrediente_id: string; cantidad: number }>({
      ingrediente_id: '',
      cantidad: 0,
    });

    return (
      <div className="card">
        <div className="card-header">
          <h2 className="font-semibold text-brand-50">Escandallo de plato</h2>
          <button onClick={onDelete} className="btn btn-ghost text-rose-400 text-sm">
            <Trash2 className="w-4 h-4" /> Eliminar plato
          </button>
        </div>
        <div className="card-body space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="md:col-span-2">
              <label className="label">Nombre</label>
              <input
                className="input"
                value={editing.nombre}
                onChange={(e) => setEditing((p) => ({ ...p, nombre: e.target.value }))}
                onBlur={() => upsertPlato(editing)}
              />
            </div>
            <div>
              <label className="label">Categoría</label>
              <select
                className="input"
                value={editing.categoria}
                onChange={(e) => {
                  const nuevo = { ...editing, categoria: e.target.value };
                  setEditing(nuevo);
                  upsertPlato(nuevo);
                }}
              >
                {CATEGORIAS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">PVP (€)</label>
              <input
                className="input"
                type="number"
                step="0.01"
                value={editing.precio_venta}
                onChange={(e) =>
                  setEditing((p) => ({ ...p, precio_venta: Number(e.target.value || 0) }))
                }
                onBlur={() => upsertPlato(editing)}
              />
            </div>
            <div>
              <label className="label">Uds vendidas/mes</label>
              <input
                className="input"
                type="number"
                value={editing.unidades_vendidas_mes}
                onChange={(e) =>
                  setEditing((p) => ({ ...p, unidades_vendidas_mes: Number(e.target.value || 0) }))
                }
                onBlur={() => upsertPlato(editing)}
              />
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-brand-50 mb-2">Ingredientes del plato</h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="table-head">Ingrediente</th>
                    <th className="table-head text-right">Cantidad</th>
                    <th className="table-head">Unidad</th>
                    <th className="table-head text-right">€/unidad</th>
                    <th className="table-head text-right">Merma</th>
                    <th className="table-head text-right">Coste</th>
                    <th className="table-head w-10" />
                  </tr>
                </thead>
                <tbody>
                  {ingPlato.map((pi) => {
                    const ing = ingredientes.find((i) => i.id === pi.ingrediente_id);
                    if (!ing) return null;
                    const coste = Number(pi.cantidad) * Number(ing.precio_unitario);
                    const costeMerma = coste * (1 + Number(ing.merma_limpieza_pct) / 100);
                    return (
                      <tr key={pi.id} className="table-row">
                        <td className="table-cell text-brand-50">{ing.nombre}</td>
                        <td className="table-cell text-right">
                          <input
                            className="input w-24 text-right"
                            type="number"
                            step="0.0001"
                            defaultValue={pi.cantidad}
                            onBlur={(e) =>
                              upsertPlatoIngrediente({
                                ...pi,
                                cantidad: Number(e.target.value || 0),
                              })
                            }
                          />
                        </td>
                        <td className="table-cell text-brand-300">{ing.unidad}</td>
                        <td className="table-cell text-right tabular-nums">
                          {fmtEuro(Number(ing.precio_unitario))}
                        </td>
                        <td className="table-cell text-right text-brand-400">
                          {fmtPct(Number(ing.merma_limpieza_pct))}
                        </td>
                        <td className="table-cell text-right tabular-nums font-semibold text-brand-50">
                          {fmtEuro(costeMerma)}
                        </td>
                        <td className="table-cell text-center">
                          <button
                            onClick={() => deletePlatoIngrediente(pi.id)}
                            className="text-rose-400 hover:text-rose-300"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  <tr className="border-t-2 border-white/10">
                    <td className="table-cell">
                      <select
                        className="input"
                        value={nuevoIng.ingrediente_id}
                        onChange={(e) =>
                          setNuevoIng((x) => ({ ...x, ingrediente_id: e.target.value }))
                        }
                      >
                        <option value="">— Añadir ingrediente —</option>
                        {ingredientes.map((i) => (
                          <option key={i.id} value={i.id}>
                            {i.nombre}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="table-cell">
                      <input
                        className="input w-24 text-right"
                        type="number"
                        step="0.0001"
                        value={nuevoIng.cantidad || ''}
                        onChange={(e) =>
                          setNuevoIng((x) => ({ ...x, cantidad: Number(e.target.value || 0) }))
                        }
                      />
                    </td>
                    <td className="table-cell" colSpan={4}>
                      <button
                        className="btn btn-secondary"
                        disabled={!nuevoIng.ingrediente_id || !nuevoIng.cantidad}
                        onClick={async () => {
                          await upsertPlatoIngrediente({
                            plato_id: escandalloId,
                            ingrediente_id: nuevoIng.ingrediente_id,
                            cantidad: nuevoIng.cantidad,
                          });
                          setNuevoIng({ ingrediente_id: '', cantidad: 0 });
                        }}
                      >
                        <Plus className="w-4 h-4" /> Añadir al escandallo
                      </button>
                    </td>
                    <td />
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    );
  }

  function IngredientesTab() {
    const [nuevo, setNuevo] = useState({
      nombre: '',
      categoria: 'general',
      unidad: 'kg',
      precio_unitario: 0,
      merma_limpieza_pct: 0,
      proveedor: '',
    });
    return (
      <div className="card">
        <div className="card-header">
          <h2 className="font-semibold text-brand-50">Catálogo de ingredientes</h2>
          <span className="text-xs text-brand-400">{ingredientes.length} items</span>
        </div>
        <div className="card-body p-0">
          <table className="w-full">
            <thead>
              <tr>
                <th className="table-head">Ingrediente</th>
                <th className="table-head">Categoría</th>
                <th className="table-head">Unidad</th>
                <th className="table-head text-right">€/unidad</th>
                <th className="table-head text-right">% merma</th>
                <th className="table-head">Proveedor</th>
                <th className="table-head w-10" />
              </tr>
            </thead>
            <tbody>
              {ingredientes.map((i) => (
                <tr key={i.id} className="table-row">
                  <td className="table-cell">
                    <input
                      className="input"
                      defaultValue={i.nombre}
                      onBlur={(e) => upsertIngrediente({ ...i, nombre: e.target.value })}
                    />
                  </td>
                  <td className="table-cell">
                    <select
                      className="input"
                      defaultValue={i.categoria}
                      onChange={(e) => upsertIngrediente({ ...i, categoria: e.target.value })}
                    >
                      {['pescado', 'marisco', 'carne', 'verdura', 'seco', 'bebida', 'general'].map(
                        (c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        )
                      )}
                    </select>
                  </td>
                  <td className="table-cell">
                    <select
                      className="input"
                      defaultValue={i.unidad}
                      onChange={(e) => upsertIngrediente({ ...i, unidad: e.target.value })}
                    >
                      {['kg', 'g', 'l', 'ml', 'ud'].map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="table-cell">
                    <input
                      className="input text-right"
                      type="number"
                      step="0.0001"
                      defaultValue={i.precio_unitario}
                      onBlur={(e) =>
                        upsertIngrediente({ ...i, precio_unitario: Number(e.target.value || 0) })
                      }
                    />
                  </td>
                  <td className="table-cell">
                    <input
                      className="input text-right"
                      type="number"
                      step="0.1"
                      defaultValue={i.merma_limpieza_pct}
                      onBlur={(e) =>
                        upsertIngrediente({
                          ...i,
                          merma_limpieza_pct: Number(e.target.value || 0),
                        })
                      }
                    />
                  </td>
                  <td className="table-cell">
                    <input
                      className="input"
                      defaultValue={i.proveedor ?? ''}
                      onBlur={(e) => upsertIngrediente({ ...i, proveedor: e.target.value })}
                    />
                  </td>
                  <td className="table-cell text-center">
                    <button
                      onClick={() => {
                        if (confirm(`¿Eliminar "${i.nombre}"?`)) deleteIngrediente(i.id);
                      }}
                      className="text-rose-400 hover:text-rose-300"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              <tr className="border-t-2 border-white/10 bg-brand-950/40">
                <td className="table-cell">
                  <input
                    className="input"
                    placeholder="Nuevo ingrediente"
                    value={nuevo.nombre}
                    onChange={(e) => setNuevo((n) => ({ ...n, nombre: e.target.value }))}
                  />
                </td>
                <td className="table-cell">
                  <select
                    className="input"
                    value={nuevo.categoria}
                    onChange={(e) => setNuevo((n) => ({ ...n, categoria: e.target.value }))}
                  >
                    {['pescado', 'marisco', 'carne', 'verdura', 'seco', 'bebida', 'general'].map(
                      (c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      )
                    )}
                  </select>
                </td>
                <td className="table-cell">
                  <select
                    className="input"
                    value={nuevo.unidad}
                    onChange={(e) => setNuevo((n) => ({ ...n, unidad: e.target.value }))}
                  >
                    {['kg', 'g', 'l', 'ml', 'ud'].map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="table-cell">
                  <input
                    className="input text-right"
                    type="number"
                    step="0.0001"
                    value={nuevo.precio_unitario || ''}
                    onChange={(e) =>
                      setNuevo((n) => ({ ...n, precio_unitario: Number(e.target.value || 0) }))
                    }
                  />
                </td>
                <td className="table-cell">
                  <input
                    className="input text-right"
                    type="number"
                    step="0.1"
                    value={nuevo.merma_limpieza_pct || ''}
                    onChange={(e) =>
                      setNuevo((n) => ({ ...n, merma_limpieza_pct: Number(e.target.value || 0) }))
                    }
                  />
                </td>
                <td className="table-cell">
                  <input
                    className="input"
                    placeholder="Proveedor"
                    value={nuevo.proveedor}
                    onChange={(e) => setNuevo((n) => ({ ...n, proveedor: e.target.value }))}
                  />
                </td>
                <td className="table-cell text-center">
                  <button
                    onClick={async () => {
                      if (!nuevo.nombre) return;
                      await upsertIngrediente(nuevo);
                      setNuevo({
                        nombre: '',
                        categoria: 'general',
                        unidad: 'kg',
                        precio_unitario: 0,
                        merma_limpieza_pct: 0,
                        proveedor: '',
                      });
                    }}
                    className="text-accent-500 hover:text-accent-600"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  function IngenieriaTab() {
    const scatterData = escandallos.map((e) => ({
      x: e.plato.unidades_vendidas_mes,
      y: e.margen_eur,
      name: e.plato.nombre,
      clasificacion: e.clasificacion_menu ?? 'perro',
      aporte: e.margen_eur * e.plato.unidades_vendidas_mes,
    }));

    const colorByClass: Record<string, string> = {
      estrella: '#10b981',
      vaca: '#f59e0b',
      puzzle: '#6f8799',
      perro: '#ef4444',
    };

    const ranking = [...escandallos]
      .map((e) => ({ ...e, aporte: e.margen_eur * e.plato.unidades_vendidas_mes }))
      .sort((a, b) => b.aporte - a.aporte);

    return (
      <>
        <div className="card mb-4">
          <div className="card-header">
            <h2 className="font-semibold text-brand-50">Matriz popularidad × margen</h2>
            <span className="text-xs text-brand-400">
              Eje X: unidades/mes · Eje Y: margen por unidad (€)
            </span>
          </div>
          <div className="card-body h-96">
            <ResponsiveContainer>
              <ScatterChart margin={{ top: 20, right: 30, bottom: 20, left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                <XAxis
                  dataKey="x"
                  name="Unidades/mes"
                  stroke="#9fb0c0"
                  fontSize={11}
                  label={{ value: 'Unidades vendidas/mes', position: 'insideBottom', offset: -10, fill: '#9fb0c0' }}
                />
                <YAxis
                  dataKey="y"
                  name="Margen"
                  stroke="#9fb0c0"
                  fontSize={11}
                  tickFormatter={(v) => `${v}€`}
                  label={{ value: 'Margen €/unidad', angle: -90, position: 'insideLeft', fill: '#9fb0c0' }}
                />
                <ZAxis dataKey="aporte" range={[60, 400]} />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3' }}
                  contentStyle={{
                    backgroundColor: '#11171f',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.[0]) return null;
                    const d = payload[0].payload;
                    return (
                      <div className="bg-brand-950 border border-white/10 rounded-lg p-3 text-xs">
                        <div className="font-semibold text-brand-50">{d.name}</div>
                        <div className="text-brand-300 mt-1">
                          Margen: <span className="text-brand-50">{fmtEuro(d.y)}</span>
                        </div>
                        <div className="text-brand-300">
                          Ventas/mes: <span className="text-brand-50">{d.x}</span>
                        </div>
                        <div className="text-brand-300">
                          Aporte: <span className="text-brand-50">{fmtEuro(d.aporte)}</span>
                        </div>
                        <div className="mt-1">
                          <span className={`badge ${CLASIF_MAP[d.clasificacion as keyof typeof CLASIF_MAP].clase}`}>
                            {CLASIF_MAP[d.clasificacion as keyof typeof CLASIF_MAP].label}
                          </span>
                        </div>
                      </div>
                    );
                  }}
                />
                <Legend />
                {(['estrella', 'vaca', 'puzzle', 'perro'] as const).map((cat) => (
                  <Scatter
                    key={cat}
                    name={CLASIF_MAP[cat].label}
                    data={scatterData.filter((d) => d.clasificacion === cat)}
                    fill={colorByClass[cat]}
                  >
                    {scatterData
                      .filter((d) => d.clasificacion === cat)
                      .map((_, i) => (
                        <Cell key={i} fill={colorByClass[cat]} />
                      ))}
                  </Scatter>
                ))}
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="font-semibold text-brand-50">Ranking por aportación total al margen</h2>
          </div>
          <div className="card-body p-0">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="table-head">#</th>
                  <th className="table-head">Plato</th>
                  <th className="table-head">Clasificación</th>
                  <th className="table-head text-right">PVP</th>
                  <th className="table-head text-right">FC %</th>
                  <th className="table-head text-right">Margen/ud</th>
                  <th className="table-head text-right">Uds/mes</th>
                  <th className="table-head text-right">Aporte total</th>
                  <th className="table-head">Acción</th>
                </tr>
              </thead>
              <tbody>
                {ranking.map((e, i) => {
                  const k = e.clasificacion_menu ?? 'perro';
                  return (
                    <tr key={e.plato.id} className="table-row">
                      <td className="table-cell text-brand-400">{i + 1}</td>
                      <td className="table-cell text-brand-50 font-medium">{e.plato.nombre}</td>
                      <td className="table-cell">
                        <span className={`badge ${CLASIF_MAP[k].clase}`}>{CLASIF_MAP[k].label}</span>
                      </td>
                      <td className="table-cell text-right tabular-nums">{fmtEuro(e.plato.precio_venta)}</td>
                      <td className="table-cell text-right tabular-nums">{fmtPct(e.food_cost_pct)}</td>
                      <td className="table-cell text-right tabular-nums">{fmtEuro(e.margen_eur)}</td>
                      <td className="table-cell text-right tabular-nums">{e.plato.unidades_vendidas_mes}</td>
                      <td className="table-cell text-right tabular-nums font-semibold text-brand-50">
                        {fmtEuro(e.margen_eur * e.plato.unidades_vendidas_mes)}
                      </td>
                      <td className="table-cell text-xs text-brand-300">{CLASIF_MAP[k].accion}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </>
    );
  }
}

function MiniBox({
  label,
  value,
  status = 'neutral',
}: {
  label: string;
  value: string;
  status?: 'verde' | 'amarillo' | 'rojo' | 'neutral';
}) {
  const ring = {
    verde: 'ring-emerald-500/30 bg-emerald-500/5',
    amarillo: 'ring-amber-500/30 bg-amber-500/5',
    rojo: 'ring-rose-500/30 bg-rose-500/5',
    neutral: 'ring-white/5 bg-brand-900/60',
  }[status];
  return (
    <div className={`card p-4 ring-1 ${ring}`}>
      <div className="kpi-label">{label}</div>
      <div className="kpi-value text-xl mt-1">{value}</div>
    </div>
  );
}
