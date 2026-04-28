import { useMemo, useState } from 'react';
import { Plus, Save, Trash2, X } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import { useData } from '../lib/store';
import type {
  CierreDiario,
  CompraItem,
  GastoEfectivoItem,
  PersonalTurnoItem,
} from '../lib/types';
import { diaSemanaES, fmtDate, fmtEuro, fmtNum, fmtPct, todayISO } from '../lib/format';

interface FormState {
  fecha: string;
  ventas_cocina: number;
  ventas_bebidas: number;
  ventas_vinos: number;
  ventas_postres: number;
  cubiertos_interior: number;
  cubiertos_terraza: number;
  tickets: number;
  efectivo_caja: number;
  pagos_tarjeta: number;
  cortesias_importe: number;
  cortesias_motivo: string;
  gastos_efectivo_detalle: GastoEfectivoItem[];
  compras_detalle: CompraItem[];
  personal_turno: PersonalTurnoItem[];
  incidencias: string;
  observaciones: string;
}

const emptyForm = (fecha: string): FormState => ({
  fecha,
  ventas_cocina: 0,
  ventas_bebidas: 0,
  ventas_vinos: 0,
  ventas_postres: 0,
  cubiertos_interior: 0,
  cubiertos_terraza: 0,
  tickets: 0,
  efectivo_caja: 0,
  pagos_tarjeta: 0,
  cortesias_importe: 0,
  cortesias_motivo: '',
  gastos_efectivo_detalle: [],
  compras_detalle: [],
  personal_turno: [],
  incidencias: '',
  observaciones: '',
});

function fromCierre(c: CierreDiario): FormState {
  return {
    fecha: c.fecha,
    ventas_cocina: Number(c.ventas_cocina),
    ventas_bebidas: Number(c.ventas_bebidas),
    ventas_vinos: Number(c.ventas_vinos),
    ventas_postres: Number(c.ventas_postres),
    cubiertos_interior: Number(c.cubiertos_interior),
    cubiertos_terraza: Number(c.cubiertos_terraza),
    tickets: Number(c.tickets),
    efectivo_caja: Number(c.efectivo_caja),
    pagos_tarjeta: Number(c.pagos_tarjeta),
    cortesias_importe: Number(c.cortesias_importe),
    cortesias_motivo: c.cortesias_motivo ?? '',
    gastos_efectivo_detalle: c.gastos_efectivo_detalle ?? [],
    compras_detalle: c.compras_detalle ?? [],
    personal_turno: c.personal_turno ?? [],
    incidencias: c.incidencias ?? '',
    observaciones: c.observaciones ?? '',
  };
}

export default function CierreDiarioPage() {
  const { cierres, empleados, upsertCierre, deleteCierre } = useData();
  const [editingDate, setEditingDate] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm(todayISO()));
  const [saving, setSaving] = useState(false);

  const ventasTotales =
    form.ventas_cocina + form.ventas_bebidas + form.ventas_vinos + form.ventas_postres;
  const cubiertosTotales = form.cubiertos_interior + form.cubiertos_terraza;
  const ticketMedio = cubiertosTotales > 0 ? ventasTotales / cubiertosTotales : 0;
  const gastosEfectivoTotal = form.gastos_efectivo_detalle.reduce(
    (a, g) => a + Number(g.importe || 0),
    0
  );
  const comprasTotal = form.compras_detalle.reduce(
    (a, c) => a + Number(c.importe || 0),
    0
  );
  const costePersonalTotal = form.personal_turno.reduce(
    (a, p) => a + Number(p.coste || 0),
    0
  );
  const foodCostPct =
    form.ventas_cocina > 0 ? (comprasTotal / form.ventas_cocina) * 100 : 0;
  const personalPct = ventasTotales > 0 ? (costePersonalTotal / ventasTotales) * 100 : 0;

  const cierresOrdenados = useMemo(
    () => [...cierres].sort((a, b) => (a.fecha < b.fecha ? 1 : -1)),
    [cierres]
  );

  const startNuevo = () => {
    setEditingDate(null);
    setForm(emptyForm(todayISO()));
  };

  const startEdit = (c: CierreDiario) => {
    setEditingDate(c.fecha);
    setForm(fromCierre(c));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await upsertCierre({
        fecha: form.fecha,
        dia_semana: new Date(form.fecha).getDay(),
        ventas_cocina: form.ventas_cocina,
        ventas_bebidas: form.ventas_bebidas,
        ventas_vinos: form.ventas_vinos,
        ventas_postres: form.ventas_postres,
        cubiertos_interior: form.cubiertos_interior,
        cubiertos_terraza: form.cubiertos_terraza,
        tickets: form.tickets,
        efectivo_caja: form.efectivo_caja,
        pagos_tarjeta: form.pagos_tarjeta,
        cortesias_importe: form.cortesias_importe,
        cortesias_motivo: form.cortesias_motivo || null,
        gastos_efectivo: gastosEfectivoTotal,
        gastos_efectivo_detalle: form.gastos_efectivo_detalle,
        compras_dia: comprasTotal,
        compras_detalle: form.compras_detalle,
        coste_personal_dia: costePersonalTotal,
        personal_turno: form.personal_turno,
        incidencias: form.incidencias || null,
        observaciones: form.observaciones || null,
      });
      startNuevo();
    } finally {
      setSaving(false);
    }
  };

  const num = (key: keyof FormState) =>
    ({
      value: form[key] as number,
      onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
        setForm((f) => ({ ...f, [key]: Number(e.target.value || 0) })),
      type: 'number',
      step: '0.01',
      min: '0',
      className: 'input',
    }) as const;

  return (
    <>
      <PageHeader
        title="Cierre diario de caja"
        subtitle="Entrada diaria de datos. Todo el negocio se alimenta de aquí."
        actions={
          <>
            <button onClick={startNuevo} className="btn btn-secondary">
              <X className="w-4 h-4" /> Limpiar
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="btn btn-primary"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Guardando…' : editingDate ? 'Actualizar cierre' : 'Guardar cierre'}
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-6">
        <div className="kpi-card">
          <div className="kpi-label">Ventas totales</div>
          <div className="kpi-value">{fmtEuro(ventasTotales)}</div>
          <div className="kpi-sub">
            Cocina {fmtPct((form.ventas_cocina / Math.max(ventasTotales, 1)) * 100)} ·
            Bebida+Vino {fmtPct(((form.ventas_bebidas + form.ventas_vinos) / Math.max(ventasTotales, 1)) * 100)}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Ticket medio</div>
          <div className="kpi-value">{fmtEuro(ticketMedio)}</div>
          <div className="kpi-sub">
            {fmtNum(cubiertosTotales)} cubiertos · {fmtNum(form.tickets)} tickets
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Costes del día</div>
          <div className="kpi-value">{fmtEuro(comprasTotal + costePersonalTotal)}</div>
          <div className="kpi-sub">
            Food {fmtPct(foodCostPct)} · Personal {fmtPct(personalPct)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-6">
        {/* Formulario */}
        <div className="xl:col-span-2 space-y-4">
          <Section title="Fecha del cierre">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Fecha</label>
                <input
                  type="date"
                  value={form.fecha}
                  onChange={(e) => setForm((f) => ({ ...f, fecha: e.target.value }))}
                  className="input"
                />
              </div>
              <div>
                <label className="label">Día</label>
                <div className="input !bg-brand-950/30 flex items-center">
                  {diaSemanaES(new Date(form.fecha).getDay())} {form.fecha}
                </div>
              </div>
            </div>
          </Section>

          <Section title="Ventas por familia">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Field label="Cocina (€)"><input {...num('ventas_cocina')} /></Field>
              <Field label="Bebidas (€)"><input {...num('ventas_bebidas')} /></Field>
              <Field label="Vinos (€)"><input {...num('ventas_vinos')} /></Field>
              <Field label="Postres (€)"><input {...num('ventas_postres')} /></Field>
            </div>
          </Section>

          <Section title="Cubiertos y tickets">
            <div className="grid grid-cols-3 gap-3">
              <Field label="Cubiertos interior"><input {...num('cubiertos_interior')} /></Field>
              <Field label="Cubiertos terraza"><input {...num('cubiertos_terraza')} /></Field>
              <Field label="Nº tickets"><input {...num('tickets')} /></Field>
            </div>
          </Section>

          <Section title="Cobros y cortesías">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Field label="Efectivo caja (€)"><input {...num('efectivo_caja')} /></Field>
              <Field label="Tarjeta (€)"><input {...num('pagos_tarjeta')} /></Field>
              <Field label="Cortesías (€)"><input {...num('cortesias_importe')} /></Field>
              <Field label="Motivo cortesías">
                <input
                  className="input"
                  value={form.cortesias_motivo}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, cortesias_motivo: e.target.value }))
                  }
                />
              </Field>
            </div>
          </Section>

          <Section
            title="Compras del día"
            actions={
              <button
                onClick={() =>
                  setForm((f) => ({
                    ...f,
                    compras_detalle: [...f.compras_detalle, { proveedor: '', producto: '', importe: 0 }],
                  }))
                }
                className="btn btn-ghost text-xs"
              >
                <Plus className="w-3.5 h-3.5" /> Añadir línea
              </button>
            }
          >
            {form.compras_detalle.length === 0 ? (
              <p className="text-sm text-brand-400">Sin compras registradas.</p>
            ) : (
              <div className="space-y-2">
                {form.compras_detalle.map((c, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2">
                    <input
                      className="input col-span-4"
                      placeholder="Proveedor"
                      value={c.proveedor}
                      onChange={(e) =>
                        setForm((f) => {
                          const arr = [...f.compras_detalle];
                          arr[idx] = { ...arr[idx], proveedor: e.target.value };
                          return { ...f, compras_detalle: arr };
                        })
                      }
                    />
                    <input
                      className="input col-span-5"
                      placeholder="Producto / concepto"
                      value={c.producto}
                      onChange={(e) =>
                        setForm((f) => {
                          const arr = [...f.compras_detalle];
                          arr[idx] = { ...arr[idx], producto: e.target.value };
                          return { ...f, compras_detalle: arr };
                        })
                      }
                    />
                    <input
                      className="input col-span-2"
                      type="number"
                      step="0.01"
                      placeholder="€"
                      value={c.importe}
                      onChange={(e) =>
                        setForm((f) => {
                          const arr = [...f.compras_detalle];
                          arr[idx] = { ...arr[idx], importe: Number(e.target.value || 0) };
                          return { ...f, compras_detalle: arr };
                        })
                      }
                    />
                    <button
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          compras_detalle: f.compras_detalle.filter((_, i) => i !== idx),
                        }))
                      }
                      className="btn btn-ghost col-span-1 justify-center"
                      title="Eliminar"
                    >
                      <Trash2 className="w-4 h-4 text-rose-400" />
                    </button>
                  </div>
                ))}
                <div className="text-right text-sm text-brand-300 pt-2 border-t border-white/5">
                  Total compras:{' '}
                  <span className="font-semibold text-brand-50">{fmtEuro(comprasTotal)}</span>
                </div>
              </div>
            )}
          </Section>

          <Section
            title="Personal del turno"
            actions={
              <button
                onClick={() =>
                  setForm((f) => ({
                    ...f,
                    personal_turno: [
                      ...f.personal_turno,
                      { nombre: '', puesto: 'extra_sala', horas: 0, coste: 0, tipo: 'extra' },
                    ],
                  }))
                }
                className="btn btn-ghost text-xs"
              >
                <Plus className="w-3.5 h-3.5" /> Añadir persona
              </button>
            }
          >
            {form.personal_turno.length === 0 ? (
              <p className="text-sm text-brand-400">
                Sin personal registrado. Añade al equipo fijo y extras que trabajaron.
              </p>
            ) : (
              <div className="space-y-2">
                {form.personal_turno.map((p, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <select
                      className="input col-span-4"
                      value={p.nombre}
                      onChange={(e) => {
                        const emp = empleados.find((x) => x.nombre === e.target.value);
                        setForm((f) => {
                          const arr = [...f.personal_turno];
                          arr[idx] = {
                            ...arr[idx],
                            nombre: e.target.value,
                            puesto: emp?.puesto ?? arr[idx].puesto,
                            tipo: emp?.tipo ?? arr[idx].tipo,
                          };
                          return { ...f, personal_turno: arr };
                        });
                      }}
                    >
                      <option value="">— Selecciona —</option>
                      {empleados.map((e) => (
                        <option key={e.id} value={e.nombre}>
                          {e.nombre} ({e.puesto})
                        </option>
                      ))}
                    </select>
                    <input
                      className="input col-span-2"
                      type="number"
                      step="0.5"
                      placeholder="Horas"
                      value={p.horas}
                      onChange={(e) => {
                        const horas = Number(e.target.value || 0);
                        setForm((f) => {
                          const arr = [...f.personal_turno];
                          const emp = empleados.find((x) => x.nombre === arr[idx].nombre);
                          const coste =
                            emp?.tipo === 'extra'
                              ? horas * Number(emp.precio_hora)
                              : arr[idx].coste;
                          arr[idx] = { ...arr[idx], horas, coste };
                          return { ...f, personal_turno: arr };
                        });
                      }}
                    />
                    <input
                      className="input col-span-3"
                      type="number"
                      step="0.01"
                      placeholder="Coste €"
                      value={p.coste}
                      onChange={(e) =>
                        setForm((f) => {
                          const arr = [...f.personal_turno];
                          arr[idx] = { ...arr[idx], coste: Number(e.target.value || 0) };
                          return { ...f, personal_turno: arr };
                        })
                      }
                    />
                    <span className="col-span-2 text-xs text-brand-400">
                      {p.tipo === 'extra' ? '12 €/h' : 'Prorrateado'}
                    </span>
                    <button
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          personal_turno: f.personal_turno.filter((_, i) => i !== idx),
                        }))
                      }
                      className="btn btn-ghost col-span-1 justify-center"
                    >
                      <Trash2 className="w-4 h-4 text-rose-400" />
                    </button>
                  </div>
                ))}
                <div className="text-right text-sm text-brand-300 pt-2 border-t border-white/5">
                  Coste personal del día:{' '}
                  <span className="font-semibold text-brand-50">
                    {fmtEuro(costePersonalTotal)}
                  </span>
                </div>
              </div>
            )}
          </Section>

          <Section
            title="Gastos en efectivo del día"
            actions={
              <button
                onClick={() =>
                  setForm((f) => ({
                    ...f,
                    gastos_efectivo_detalle: [
                      ...f.gastos_efectivo_detalle,
                      { concepto: '', importe: 0, categoria: 'operativo' },
                    ],
                  }))
                }
                className="btn btn-ghost text-xs"
              >
                <Plus className="w-3.5 h-3.5" /> Añadir gasto
              </button>
            }
          >
            {form.gastos_efectivo_detalle.length === 0 ? (
              <p className="text-sm text-brand-400">Sin gastos en efectivo.</p>
            ) : (
              <div className="space-y-2">
                {form.gastos_efectivo_detalle.map((g, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2">
                    <input
                      className="input col-span-6"
                      placeholder="Concepto"
                      value={g.concepto}
                      onChange={(e) =>
                        setForm((f) => {
                          const arr = [...f.gastos_efectivo_detalle];
                          arr[idx] = { ...arr[idx], concepto: e.target.value };
                          return { ...f, gastos_efectivo_detalle: arr };
                        })
                      }
                    />
                    <select
                      className="input col-span-3"
                      value={g.categoria ?? 'operativo'}
                      onChange={(e) =>
                        setForm((f) => {
                          const arr = [...f.gastos_efectivo_detalle];
                          arr[idx] = { ...arr[idx], categoria: e.target.value };
                          return { ...f, gastos_efectivo_detalle: arr };
                        })
                      }
                    >
                      <option value="operativo">Operativo</option>
                      <option value="compras">Compras</option>
                      <option value="mantenimiento">Mantenimiento</option>
                      <option value="personal">Personal</option>
                      <option value="otros">Otros</option>
                    </select>
                    <input
                      className="input col-span-2"
                      type="number"
                      step="0.01"
                      value={g.importe}
                      onChange={(e) =>
                        setForm((f) => {
                          const arr = [...f.gastos_efectivo_detalle];
                          arr[idx] = { ...arr[idx], importe: Number(e.target.value || 0) };
                          return { ...f, gastos_efectivo_detalle: arr };
                        })
                      }
                    />
                    <button
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          gastos_efectivo_detalle: f.gastos_efectivo_detalle.filter(
                            (_, i) => i !== idx
                          ),
                        }))
                      }
                      className="btn btn-ghost col-span-1 justify-center"
                    >
                      <Trash2 className="w-4 h-4 text-rose-400" />
                    </button>
                  </div>
                ))}
                <div className="text-right text-sm text-brand-300 pt-2 border-t border-white/5">
                  Total gastos efectivo:{' '}
                  <span className="font-semibold text-brand-50">
                    {fmtEuro(gastosEfectivoTotal)}
                  </span>
                </div>
              </div>
            )}
          </Section>

          <Section title="Notas del servicio">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Field label="Incidencias">
                <textarea
                  className="input min-h-[80px]"
                  value={form.incidencias}
                  onChange={(e) => setForm((f) => ({ ...f, incidencias: e.target.value }))}
                  placeholder="Averías, quejas, errores de servicio..."
                />
              </Field>
              <Field label="Observaciones">
                <textarea
                  className="input min-h-[80px]"
                  value={form.observaciones}
                  onChange={(e) => setForm((f) => ({ ...f, observaciones: e.target.value }))}
                  placeholder="Clima, eventos, reservas destacadas..."
                />
              </Field>
            </div>
          </Section>
        </div>

        {/* Lista histórica */}
        <div className="card xl:sticky xl:top-8 xl:self-start xl:max-h-[calc(100vh-4rem)] xl:overflow-y-auto">
          <div className="card-header">
            <h2 className="font-semibold text-brand-50">Histórico de cierres</h2>
            <span className="text-xs text-brand-400">{cierresOrdenados.length} días</span>
          </div>
          <div className="card-body p-0">
            <ul className="divide-y divide-white/5">
              {cierresOrdenados.slice(0, 40).map((c) => {
                const isEditing = editingDate === c.fecha;
                return (
                  <li
                    key={c.id}
                    className={`p-4 hover:bg-white/[0.03] cursor-pointer ${
                      isEditing ? 'bg-accent-500/10 border-l-2 border-accent-500' : ''
                    }`}
                    onClick={() => startEdit(c)}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-brand-50">
                          {diaSemanaES(c.dia_semana)} · {fmtDate(c.fecha)}
                        </div>
                        <div className="text-xs text-brand-400 mt-0.5">
                          {c.cubiertos_totales} cub · {c.tickets} tick ·{' '}
                          {fmtEuro(
                            c.cubiertos_totales > 0
                              ? c.ventas_totales / c.cubiertos_totales
                              : 0
                          )}
                          /pax
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-semibold text-brand-50 tabular-nums">
                          {fmtEuro(Number(c.ventas_totales), true)}
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (confirm(`¿Borrar el cierre del ${c.fecha}?`)) deleteCierre(c.id);
                          }}
                          className="text-xs text-rose-400 hover:text-rose-300 mt-1"
                        >
                          Borrar
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}

function Section({
  title,
  children,
  actions,
}: {
  title: string;
  children: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <section className="card">
      <div className="card-header">
        <h3 className="font-semibold text-brand-50">{title}</h3>
        {actions}
      </div>
      <div className="card-body">{children}</div>
    </section>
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
