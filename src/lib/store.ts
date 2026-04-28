import { create } from 'zustand';
import { supabase, supabaseConfigured } from './supabase';
import {
  demoCierres,
  demoConfig,
  demoCostesFijos,
  demoEmpleados,
  demoIngredientes,
  demoPlatoIngredientes,
  demoPlatos,
} from './seed-demo';
import type {
  CierreDiario,
  CosteFijo,
  Empleado,
  Ingrediente,
  Plato,
  PlatoIngrediente,
  RestaurantConfig,
} from './types';

interface DataState {
  config: RestaurantConfig;
  costesFijos: CosteFijo[];
  empleados: Empleado[];
  cierres: CierreDiario[];
  ingredientes: Ingrediente[];
  platos: Plato[];
  platoIngredientes: PlatoIngrediente[];
  loading: boolean;
  usingDemo: boolean;
  error: string | null;
  loadAll: () => Promise<void>;
  upsertCierre: (c: Partial<CierreDiario> & { fecha: string }) => Promise<void>;
  deleteCierre: (id: string) => Promise<void>;
  upsertPlato: (p: Partial<Plato>) => Promise<void>;
  deletePlato: (id: string) => Promise<void>;
  upsertIngrediente: (i: Partial<Ingrediente>) => Promise<void>;
  deleteIngrediente: (id: string) => Promise<void>;
  upsertPlatoIngrediente: (pi: Partial<PlatoIngrediente>) => Promise<void>;
  deletePlatoIngrediente: (id: string) => Promise<void>;
  upsertCosteFijo: (c: Partial<CosteFijo>) => Promise<void>;
  deleteCosteFijo: (id: string) => Promise<void>;
  updateConfig: (c: Partial<RestaurantConfig>) => Promise<void>;
}

function localKey(k: string) {
  return `rmp::${k}`;
}

function loadDemoFromLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(localKey(key));
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function saveDemoToLocal<T>(key: string, value: T) {
  try {
    localStorage.setItem(localKey(key), JSON.stringify(value));
  } catch {
    // ignore
  }
}

export const useData = create<DataState>((set, get) => ({
  config: demoConfig,
  costesFijos: demoCostesFijos,
  empleados: demoEmpleados,
  cierres: demoCierres,
  ingredientes: demoIngredientes,
  platos: demoPlatos,
  platoIngredientes: demoPlatoIngredientes,
  loading: false,
  usingDemo: !supabaseConfigured,
  error: null,

  loadAll: async () => {
    set({ loading: true, error: null });
    if (!supabaseConfigured) {
      // Carga desde localStorage o demo
      set({
        config: loadDemoFromLocal('config', demoConfig),
        costesFijos: loadDemoFromLocal('costesFijos', demoCostesFijos),
        empleados: loadDemoFromLocal('empleados', demoEmpleados),
        cierres: loadDemoFromLocal('cierres', demoCierres),
        ingredientes: loadDemoFromLocal('ingredientes', demoIngredientes),
        platos: loadDemoFromLocal('platos', demoPlatos),
        platoIngredientes: loadDemoFromLocal('platoIngredientes', demoPlatoIngredientes),
        loading: false,
        usingDemo: true,
      });
      return;
    }
    try {
      const [cfg, costes, emp, cie, ing, pl, plI] = await Promise.all([
        supabase.from('restaurant_config').select('*').limit(1).maybeSingle(),
        supabase.from('costes_fijos').select('*').order('concepto'),
        supabase.from('empleados').select('*').order('nombre'),
        supabase.from('cierres_diarios').select('*').order('fecha', { ascending: false }).limit(180),
        supabase.from('ingredientes').select('*').order('nombre'),
        supabase.from('platos').select('*').order('nombre'),
        supabase.from('plato_ingredientes').select('*'),
      ]);

      set({
        config: (cfg.data as RestaurantConfig) ?? demoConfig,
        costesFijos: (costes.data as CosteFijo[]) ?? [],
        empleados: (emp.data as Empleado[]) ?? [],
        cierres: (cie.data as CierreDiario[]) ?? [],
        ingredientes: (ing.data as Ingrediente[]) ?? [],
        platos: (pl.data as Plato[]) ?? [],
        platoIngredientes: (plI.data as PlatoIngrediente[]) ?? [],
        loading: false,
        usingDemo: false,
      });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Error desconocido al leer Supabase';
      set({ error: msg, loading: false });
    }
  },

  upsertCierre: async (cierre) => {
    if (get().usingDemo) {
      const existente = get().cierres.find((c) => c.fecha === cierre.fecha);
      const base: CierreDiario = {
        id: existente?.id ?? crypto.randomUUID(),
        fecha: cierre.fecha,
        dia_semana: cierre.dia_semana ?? new Date(cierre.fecha).getDay(),
        ventas_cocina: 0,
        ventas_bebidas: 0,
        ventas_vinos: 0,
        ventas_postres: 0,
        ventas_totales: 0,
        cubiertos_interior: 0,
        cubiertos_terraza: 0,
        cubiertos_totales: 0,
        tickets: 0,
        efectivo_caja: 0,
        pagos_tarjeta: 0,
        cortesias_importe: 0,
        cortesias_motivo: null,
        gastos_efectivo: 0,
        gastos_efectivo_detalle: [],
        compras_dia: 0,
        compras_detalle: [],
        coste_personal_dia: 0,
        personal_turno: [],
        incidencias: null,
        observaciones: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      const merged: CierreDiario = { ...base, ...existente, ...cierre } as CierreDiario;
      merged.ventas_totales =
        Number(merged.ventas_cocina) +
        Number(merged.ventas_bebidas) +
        Number(merged.ventas_vinos) +
        Number(merged.ventas_postres);
      merged.cubiertos_totales =
        Number(merged.cubiertos_interior) + Number(merged.cubiertos_terraza);

      const nuevos = existente
        ? get().cierres.map((c) => (c.id === existente.id ? merged : c))
        : [merged, ...get().cierres];
      nuevos.sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
      set({ cierres: nuevos });
      saveDemoToLocal('cierres', nuevos);
      return;
    }
    const { error } = await supabase
      .from('cierres_diarios')
      .upsert(cierre, { onConflict: 'fecha' });
    if (error) throw error;
    await get().loadAll();
  },

  deleteCierre: async (id) => {
    if (get().usingDemo) {
      const nuevos = get().cierres.filter((c) => c.id !== id);
      set({ cierres: nuevos });
      saveDemoToLocal('cierres', nuevos);
      return;
    }
    const { error } = await supabase.from('cierres_diarios').delete().eq('id', id);
    if (error) throw error;
    await get().loadAll();
  },

  upsertPlato: async (p) => {
    if (get().usingDemo) {
      const existente = get().platos.find((x) => x.id === p.id);
      const merged: Plato = {
        id: p.id ?? crypto.randomUUID(),
        nombre: '',
        categoria: 'principal',
        precio_venta: 0,
        unidades_vendidas_mes: 0,
        descripcion: null,
        activo: true,
        ...existente,
        ...p,
      } as Plato;
      const nuevos = existente
        ? get().platos.map((x) => (x.id === existente.id ? merged : x))
        : [...get().platos, merged];
      set({ platos: nuevos });
      saveDemoToLocal('platos', nuevos);
      return;
    }
    const { error } = await supabase.from('platos').upsert(p);
    if (error) throw error;
    await get().loadAll();
  },

  deletePlato: async (id) => {
    if (get().usingDemo) {
      set({
        platos: get().platos.filter((p) => p.id !== id),
        platoIngredientes: get().platoIngredientes.filter((pi) => pi.plato_id !== id),
      });
      saveDemoToLocal('platos', get().platos);
      saveDemoToLocal('platoIngredientes', get().platoIngredientes);
      return;
    }
    const { error } = await supabase.from('platos').delete().eq('id', id);
    if (error) throw error;
    await get().loadAll();
  },

  upsertIngrediente: async (i) => {
    if (get().usingDemo) {
      const existente = get().ingredientes.find((x) => x.id === i.id);
      const merged: Ingrediente = {
        id: i.id ?? crypto.randomUUID(),
        nombre: '',
        categoria: 'general',
        unidad: 'kg',
        precio_unitario: 0,
        proveedor: null,
        merma_limpieza_pct: 0,
        activo: true,
        ...existente,
        ...i,
      } as Ingrediente;
      const nuevos = existente
        ? get().ingredientes.map((x) => (x.id === existente.id ? merged : x))
        : [...get().ingredientes, merged];
      set({ ingredientes: nuevos });
      saveDemoToLocal('ingredientes', nuevos);
      return;
    }
    const { error } = await supabase.from('ingredientes').upsert(i);
    if (error) throw error;
    await get().loadAll();
  },

  deleteIngrediente: async (id) => {
    if (get().usingDemo) {
      const nuevos = get().ingredientes.filter((x) => x.id !== id);
      set({ ingredientes: nuevos });
      saveDemoToLocal('ingredientes', nuevos);
      return;
    }
    const { error } = await supabase.from('ingredientes').delete().eq('id', id);
    if (error) throw error;
    await get().loadAll();
  },

  upsertPlatoIngrediente: async (pi) => {
    if (get().usingDemo) {
      const existente = get().platoIngredientes.find((x) => x.id === pi.id);
      const merged: PlatoIngrediente = {
        id: pi.id ?? crypto.randomUUID(),
        plato_id: pi.plato_id!,
        ingrediente_id: pi.ingrediente_id!,
        cantidad: pi.cantidad ?? 0,
      };
      const nuevos = existente
        ? get().platoIngredientes.map((x) => (x.id === existente.id ? merged : x))
        : [...get().platoIngredientes, merged];
      set({ platoIngredientes: nuevos });
      saveDemoToLocal('platoIngredientes', nuevos);
      return;
    }
    const { error } = await supabase.from('plato_ingredientes').upsert(pi);
    if (error) throw error;
    await get().loadAll();
  },

  deletePlatoIngrediente: async (id) => {
    if (get().usingDemo) {
      const nuevos = get().platoIngredientes.filter((x) => x.id !== id);
      set({ platoIngredientes: nuevos });
      saveDemoToLocal('platoIngredientes', nuevos);
      return;
    }
    const { error } = await supabase.from('plato_ingredientes').delete().eq('id', id);
    if (error) throw error;
    await get().loadAll();
  },

  upsertCosteFijo: async (c) => {
    if (get().usingDemo) {
      const existente = get().costesFijos.find((x) => x.id === c.id);
      const importe = Number(c.importe ?? existente?.importe ?? 0);
      const periodicidad = c.periodicidad ?? existente?.periodicidad ?? 'mensual';
      const mensualEquiv =
        periodicidad === 'semanal'
          ? (importe * 52) / 12
          : periodicidad === 'trimestral'
            ? importe / 3
            : periodicidad === 'anual'
              ? importe / 12
              : importe;
      const base: CosteFijo = {
        id: c.id ?? crypto.randomUUID(),
        concepto: '',
        importe: 0,
        periodicidad: 'mensual',
        categoria: 'operativo',
        importe_mensual_equivalente: 0,
        activo: true,
        notas: null,
      };
      const merged: CosteFijo = {
        ...base,
        ...existente,
        ...c,
        importe_mensual_equivalente: mensualEquiv,
      } as CosteFijo;
      const nuevos = existente
        ? get().costesFijos.map((x) => (x.id === existente.id ? merged : x))
        : [...get().costesFijos, merged];
      set({ costesFijos: nuevos });
      saveDemoToLocal('costesFijos', nuevos);
      return;
    }
    const { error } = await supabase.from('costes_fijos').upsert(c);
    if (error) throw error;
    await get().loadAll();
  },

  deleteCosteFijo: async (id) => {
    if (get().usingDemo) {
      const nuevos = get().costesFijos.filter((x) => x.id !== id);
      set({ costesFijos: nuevos });
      saveDemoToLocal('costesFijos', nuevos);
      return;
    }
    const { error } = await supabase.from('costes_fijos').delete().eq('id', id);
    if (error) throw error;
    await get().loadAll();
  },

  updateConfig: async (c) => {
    if (get().usingDemo) {
      const nuevo = { ...get().config, ...c };
      set({ config: nuevo });
      saveDemoToLocal('config', nuevo);
      return;
    }
    const { error } = await supabase.from('restaurant_config').update(c).eq('id', get().config.id);
    if (error) throw error;
    await get().loadAll();
  },
}));
