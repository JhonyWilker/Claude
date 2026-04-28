export type Periodicidad = 'mensual' | 'trimestral' | 'semanal' | 'anual';
export type CategoriaCoste = 'operativo' | 'personal' | 'fiscal' | 'marketing';

export interface RestaurantConfig {
  id: string;
  nombre: string;
  ubicacion: string | null;
  cubiertos_interior: number;
  cubiertos_terraza: number;
  horas_apertura: number;
  dias_cierre_semanal: number;
  food_cost_objetivo: number;
  beverage_cost_objetivo: number;
  personal_cost_objetivo: number;
  merma_maxima_objetivo: number;
  prime_cost_objetivo: number;
  ebitda_objetivo: number;
}

export interface CosteFijo {
  id: string;
  concepto: string;
  importe: number;
  periodicidad: Periodicidad;
  categoria: CategoriaCoste;
  importe_mensual_equivalente: number;
  activo: boolean;
  notas: string | null;
}

export interface Empleado {
  id: string;
  nombre: string;
  puesto: string;
  tipo: 'fijo' | 'extra';
  salario_mensual: number;
  horas_semanales: number;
  precio_hora: number;
  ss_empresa_pct: number;
  activo: boolean;
}

export interface GastoEfectivoItem {
  concepto: string;
  importe: number;
  categoria?: string;
}
export interface CompraItem {
  proveedor: string;
  producto: string;
  importe: number;
}
export interface PersonalTurnoItem {
  nombre: string;
  puesto: string;
  horas: number;
  coste: number;
  tipo: 'fijo' | 'extra';
}

export interface CierreDiario {
  id: string;
  fecha: string;
  dia_semana: number;
  ventas_cocina: number;
  ventas_bebidas: number;
  ventas_vinos: number;
  ventas_postres: number;
  ventas_totales: number;
  cubiertos_interior: number;
  cubiertos_terraza: number;
  cubiertos_totales: number;
  tickets: number;
  efectivo_caja: number;
  pagos_tarjeta: number;
  cortesias_importe: number;
  cortesias_motivo: string | null;
  gastos_efectivo: number;
  gastos_efectivo_detalle: GastoEfectivoItem[];
  compras_dia: number;
  compras_detalle: CompraItem[];
  coste_personal_dia: number;
  personal_turno: PersonalTurnoItem[];
  incidencias: string | null;
  observaciones: string | null;
  created_at: string;
  updated_at: string;
}

export interface Ingrediente {
  id: string;
  nombre: string;
  categoria: string;
  unidad: string;
  precio_unitario: number;
  proveedor: string | null;
  merma_limpieza_pct: number;
  activo: boolean;
}

export interface Plato {
  id: string;
  nombre: string;
  categoria: string;
  precio_venta: number;
  unidades_vendidas_mes: number;
  descripcion: string | null;
  activo: boolean;
}

export interface PlatoIngrediente {
  id: string;
  plato_id: string;
  ingrediente_id: string;
  cantidad: number;
}

export interface EscandalloCalculado {
  plato: Plato;
  coste_total: number;
  coste_con_merma: number;
  food_cost_pct: number;
  margen_eur: number;
  margen_pct: number;
  precio_recomendado_30pct: number;
  ingredientes: Array<{
    ingrediente: Ingrediente;
    cantidad: number;
    coste: number;
    coste_con_merma: number;
  }>;
  clasificacion_menu?: 'estrella' | 'vaca' | 'puzzle' | 'perro';
}
