import { useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import { useData } from '../lib/store';
import type { CosteFijo, Periodicidad, CategoriaCoste } from '../lib/types';

export default function Configuracion() {
  const { config, costesFijos, updateConfig, upsertCosteFijo, deleteCosteFijo, usingDemo } =
    useData();
  const [cfg, setCfg] = useState(config);
  const [nuevoCoste, setNuevoCoste] = useState<Partial<CosteFijo>>({
    concepto: '',
    importe: 0,
    periodicidad: 'mensual',
    categoria: 'operativo',
    activo: true,
  });

  return (
    <>
      <PageHeader
        title="Configuración"
        subtitle="Datos básicos, objetivos de gestión y costes fijos del restaurante."
      />

      {usingDemo && (
        <div className="card mb-6 bg-amber-500/5 border-amber-500/30">
          <div className="p-4 text-sm text-amber-100">
            <strong>Estás en modo demo.</strong> Los cambios se guardan solo en este navegador.
            Conecta Supabase (ver README) para persistencia real y acceso desde múltiples
            dispositivos.
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="card">
          <div className="card-header">
            <h2 className="font-semibold text-brand-50">Datos del restaurante</h2>
            <button
              onClick={() => updateConfig(cfg)}
              className="btn btn-primary text-sm"
            >
              <Save className="w-4 h-4" /> Guardar
            </button>
          </div>
          <div className="card-body grid grid-cols-1 md:grid-cols-2 gap-3">
            <Field label="Nombre">
              <input
                className="input"
                value={cfg.nombre}
                onChange={(e) => setCfg({ ...cfg, nombre: e.target.value })}
              />
            </Field>
            <Field label="Ubicación">
              <input
                className="input"
                value={cfg.ubicacion ?? ''}
                onChange={(e) => setCfg({ ...cfg, ubicacion: e.target.value })}
              />
            </Field>
            <Field label="Cubiertos interior">
              <input
                type="number"
                className="input"
                value={cfg.cubiertos_interior}
                onChange={(e) =>
                  setCfg({ ...cfg, cubiertos_interior: Number(e.target.value || 0) })
                }
              />
            </Field>
            <Field label="Cubiertos terraza">
              <input
                type="number"
                className="input"
                value={cfg.cubiertos_terraza}
                onChange={(e) =>
                  setCfg({ ...cfg, cubiertos_terraza: Number(e.target.value || 0) })
                }
              />
            </Field>
            <Field label="Horas apertura/día">
              <input
                type="number"
                className="input"
                value={cfg.horas_apertura}
                onChange={(e) =>
                  setCfg({ ...cfg, horas_apertura: Number(e.target.value || 0) })
                }
              />
            </Field>
            <Field label="Días cierre/semana">
              <input
                type="number"
                className="input"
                value={cfg.dias_cierre_semanal}
                onChange={(e) =>
                  setCfg({ ...cfg, dias_cierre_semanal: Number(e.target.value || 0) })
                }
              />
            </Field>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="font-semibold text-brand-50">Objetivos de gestión (%)</h2>
            <button onClick={() => updateConfig(cfg)} className="btn btn-primary text-sm">
              <Save className="w-4 h-4" /> Guardar
            </button>
          </div>
          <div className="card-body grid grid-cols-2 gap-3">
            <Field label="Food Cost objetivo (%)">
              <input
                type="number"
                step="0.5"
                className="input"
                value={cfg.food_cost_objetivo}
                onChange={(e) =>
                  setCfg({ ...cfg, food_cost_objetivo: Number(e.target.value || 0) })
                }
              />
            </Field>
            <Field label="Beverage Cost objetivo (%)">
              <input
                type="number"
                step="0.5"
                className="input"
                value={cfg.beverage_cost_objetivo}
                onChange={(e) =>
                  setCfg({ ...cfg, beverage_cost_objetivo: Number(e.target.value || 0) })
                }
              />
            </Field>
            <Field label="Coste personal objetivo (%)">
              <input
                type="number"
                step="0.5"
                className="input"
                value={cfg.personal_cost_objetivo}
                onChange={(e) =>
                  setCfg({ ...cfg, personal_cost_objetivo: Number(e.target.value || 0) })
                }
              />
            </Field>
            <Field label="Merma máxima tolerada (%)">
              <input
                type="number"
                step="0.1"
                className="input"
                value={cfg.merma_maxima_objetivo}
                onChange={(e) =>
                  setCfg({ ...cfg, merma_maxima_objetivo: Number(e.target.value || 0) })
                }
              />
            </Field>
            <Field label="Prime Cost máximo (%)">
              <input
                type="number"
                step="0.5"
                className="input"
                value={cfg.prime_cost_objetivo}
                onChange={(e) =>
                  setCfg({ ...cfg, prime_cost_objetivo: Number(e.target.value || 0) })
                }
              />
            </Field>
            <Field label="EBITDA objetivo (%)">
              <input
                type="number"
                step="0.5"
                className="input"
                value={cfg.ebitda_objetivo}
                onChange={(e) =>
                  setCfg({ ...cfg, ebitda_objetivo: Number(e.target.value || 0) })
                }
              />
            </Field>
          </div>
        </div>
      </div>

      <div className="card mt-6">
        <div className="card-header">
          <h2 className="font-semibold text-brand-50">Costes fijos mensuales</h2>
          <span className="text-xs text-brand-400">{costesFijos.length} conceptos</span>
        </div>
        <div className="card-body p-0">
          <table className="w-full">
            <thead>
              <tr>
                <th className="table-head">Concepto</th>
                <th className="table-head">Categoría</th>
                <th className="table-head">Periodicidad</th>
                <th className="table-head text-right">Importe</th>
                <th className="table-head text-right">€/mes equiv.</th>
                <th className="table-head">Activo</th>
                <th className="table-head w-10" />
              </tr>
            </thead>
            <tbody>
              {costesFijos.map((c) => (
                <tr key={c.id} className="table-row">
                  <td className="table-cell">
                    <input
                      className="input"
                      defaultValue={c.concepto}
                      onBlur={(e) => upsertCosteFijo({ ...c, concepto: e.target.value })}
                    />
                  </td>
                  <td className="table-cell">
                    <select
                      className="input"
                      defaultValue={c.categoria}
                      onChange={(e) =>
                        upsertCosteFijo({ ...c, categoria: e.target.value as CategoriaCoste })
                      }
                    >
                      {(['operativo', 'personal', 'fiscal', 'marketing'] as const).map((x) => (
                        <option key={x} value={x}>
                          {x}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="table-cell">
                    <select
                      className="input"
                      defaultValue={c.periodicidad}
                      onChange={(e) =>
                        upsertCosteFijo({ ...c, periodicidad: e.target.value as Periodicidad })
                      }
                    >
                      {(['mensual', 'trimestral', 'semanal', 'anual'] as const).map((x) => (
                        <option key={x} value={x}>
                          {x}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="table-cell">
                    <input
                      type="number"
                      step="0.01"
                      className="input text-right"
                      defaultValue={c.importe}
                      onBlur={(e) =>
                        upsertCosteFijo({ ...c, importe: Number(e.target.value || 0) })
                      }
                    />
                  </td>
                  <td className="table-cell text-right tabular-nums font-semibold text-brand-50">
                    €{Number(c.importe_mensual_equivalente).toFixed(2)}
                  </td>
                  <td className="table-cell">
                    <input
                      type="checkbox"
                      defaultChecked={c.activo}
                      onChange={(e) => upsertCosteFijo({ ...c, activo: e.target.checked })}
                      className="w-4 h-4"
                    />
                  </td>
                  <td className="table-cell text-center">
                    <button
                      onClick={() => {
                        if (confirm(`¿Eliminar "${c.concepto}"?`)) deleteCosteFijo(c.id);
                      }}
                      className="text-rose-400 hover:text-rose-300"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              <tr className="bg-brand-950/40 border-t-2 border-white/10">
                <td className="table-cell">
                  <input
                    className="input"
                    placeholder="Nuevo concepto"
                    value={nuevoCoste.concepto}
                    onChange={(e) =>
                      setNuevoCoste((n) => ({ ...n, concepto: e.target.value }))
                    }
                  />
                </td>
                <td className="table-cell">
                  <select
                    className="input"
                    value={nuevoCoste.categoria}
                    onChange={(e) =>
                      setNuevoCoste((n) => ({ ...n, categoria: e.target.value as CategoriaCoste }))
                    }
                  >
                    {(['operativo', 'personal', 'fiscal', 'marketing'] as const).map((x) => (
                      <option key={x} value={x}>
                        {x}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="table-cell">
                  <select
                    className="input"
                    value={nuevoCoste.periodicidad}
                    onChange={(e) =>
                      setNuevoCoste((n) => ({
                        ...n,
                        periodicidad: e.target.value as Periodicidad,
                      }))
                    }
                  >
                    {(['mensual', 'trimestral', 'semanal', 'anual'] as const).map((x) => (
                      <option key={x} value={x}>
                        {x}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="table-cell">
                  <input
                    type="number"
                    step="0.01"
                    className="input text-right"
                    value={nuevoCoste.importe || ''}
                    onChange={(e) =>
                      setNuevoCoste((n) => ({ ...n, importe: Number(e.target.value || 0) }))
                    }
                  />
                </td>
                <td />
                <td />
                <td className="table-cell text-center">
                  <button
                    disabled={!nuevoCoste.concepto || !nuevoCoste.importe}
                    onClick={async () => {
                      await upsertCosteFijo(nuevoCoste);
                      setNuevoCoste({
                        concepto: '',
                        importe: 0,
                        periodicidad: 'mensual',
                        categoria: 'operativo',
                        activo: true,
                      });
                    }}
                    className="text-accent-500 hover:text-accent-600 disabled:opacity-40"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
    </div>
  );
}
