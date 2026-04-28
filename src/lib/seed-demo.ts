import type {
  CierreDiario,
  CosteFijo,
  Empleado,
  Ingrediente,
  Plato,
  PlatoIngrediente,
  RestaurantConfig,
} from './types';

// Datos demo en memoria (fallback si no hay Supabase configurado)
// Replican el estado que deja el schema.sql con SEEDS + un historial de cierres.

export const demoConfig: RestaurantConfig = {
  id: 'demo',
  nombre: 'Restaurante Santa Cristina',
  ubicacion: 'Santa Cristina, Oleiros (A Coruña)',
  cubiertos_interior: 60,
  cubiertos_terraza: 80,
  horas_apertura: 13,
  dias_cierre_semanal: 1,
  food_cost_objetivo: 30,
  beverage_cost_objetivo: 22,
  personal_cost_objetivo: 32,
  merma_maxima_objetivo: 3,
  prime_cost_objetivo: 65,
  ebitda_objetivo: 15,
};

export const demoCostesFijos: CosteFijo[] = [
  { concepto: 'Alquiler local',     importe: 3000, periodicidad: 'mensual',    categoria: 'operativo', importe_mensual_equivalente: 3000, activo: true, notas: null, id: 'cf1' },
  { concepto: 'Agua',               importe: 500,  periodicidad: 'trimestral', categoria: 'operativo', importe_mensual_equivalente: 166.67, activo: true, notas: null, id: 'cf2' },
  { concepto: 'Luz',                importe: 135,  periodicidad: 'mensual',    categoria: 'operativo', importe_mensual_equivalente: 135, activo: true, notas: null, id: 'cf3' },
  { concepto: 'Gas',                importe: 700,  periodicidad: 'mensual',    categoria: 'operativo', importe_mensual_equivalente: 700, activo: true, notas: null, id: 'cf4' },
  { concepto: 'Movistar',           importe: 150,  periodicidad: 'mensual',    categoria: 'operativo', importe_mensual_equivalente: 150, activo: true, notas: null, id: 'cf5' },
  { concepto: 'Software gestión',   importe: 600,  periodicidad: 'mensual',    categoria: 'operativo', importe_mensual_equivalente: 600, activo: true, notas: null, id: 'cf6' },
  { concepto: 'Gestoría',           importe: 500,  periodicidad: 'mensual',    categoria: 'fiscal',    importe_mensual_equivalente: 500, activo: true, notas: null, id: 'cf7' },
  { concepto: 'Limpieza',           importe: 120,  periodicidad: 'semanal',    categoria: 'operativo', importe_mensual_equivalente: 520, activo: true, notas: null, id: 'cf8' },
  { concepto: 'Seguridad / alarma', importe: 70,   periodicidad: 'mensual',    categoria: 'operativo', importe_mensual_equivalente: 70, activo: true, notas: null, id: 'cf9' },
  { concepto: 'Sueldo propietario', importe: 3000, periodicidad: 'mensual',    categoria: 'personal',  importe_mensual_equivalente: 3000, activo: true, notas: null, id: 'cf10' },
  { concepto: 'Seguridad Social',   importe: 1000, periodicidad: 'mensual',    categoria: 'personal',  importe_mensual_equivalente: 1000, activo: true, notas: null, id: 'cf11' },
  { concepto: 'Autónomo',           importe: 400,  periodicidad: 'mensual',    categoria: 'fiscal',    importe_mensual_equivalente: 400, activo: true, notas: null, id: 'cf12' },
];

export const demoEmpleados: Empleado[] = [
  { id: 'e1', nombre: 'Jefe de cocina',   puesto: 'jefe_cocina',    tipo: 'fijo',  salario_mensual: 2000, horas_semanales: 40, precio_hora: 0,  ss_empresa_pct: 32, activo: true },
  { id: 'e2', nombre: 'Ayudante cocina',  puesto: 'ayudante_cocina',tipo: 'fijo',  salario_mensual: 1050, horas_semanales: 30, precio_hora: 0,  ss_empresa_pct: 32, activo: true },
  { id: 'e3', nombre: 'Camarero fijo',    puesto: 'camarero',       tipo: 'fijo',  salario_mensual: 1300, horas_semanales: 40, precio_hora: 0,  ss_empresa_pct: 32, activo: true },
  { id: 'e4', nombre: 'Extra cocina',     puesto: 'extra_cocina',   tipo: 'extra', salario_mensual: 0,    horas_semanales: 0,  precio_hora: 12, ss_empresa_pct: 32, activo: true },
  { id: 'e5', nombre: 'Extra sala',       puesto: 'extra_sala',     tipo: 'extra', salario_mensual: 0,    horas_semanales: 0,  precio_hora: 12, ss_empresa_pct: 32, activo: true },
];

// Genera 30 días de cierres demo realistas
function genDemoCierres(): CierreDiario[] {
  const cierres: CierreDiario[] = [];
  const hoy = new Date();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(hoy);
    d.setDate(d.getDate() - i);
    const dia = d.getDay();
    if (dia === 1) continue; // lunes cerrado

    const finde = dia === 0 || dia === 5 || dia === 6;
    const base = finde ? 3200 : 1500;
    const jitter = (Math.sin(i * 1.7) + 1) / 2;
    const ventasTotales = Math.round(base + jitter * (finde ? 1500 : 700));
    const ventasCocina = Math.round(ventasTotales * 0.65);
    const ventasBebidas = Math.round(ventasTotales * 0.18);
    const ventasVinos = Math.round(ventasTotales * 0.12);
    const ventasPostres = ventasTotales - ventasCocina - ventasBebidas - ventasVinos;
    const cubInt = finde ? 55 : 28;
    const cubTerr = finde ? 70 : 35;
    const compras = Math.round(ventasTotales * (0.30 + (Math.random() - 0.5) * 0.04));
    const personal = Math.round(ventasTotales * (finde ? 0.30 : 0.36));

    cierres.push({
      id: `demo-${i}`,
      fecha: d.toISOString().slice(0, 10),
      dia_semana: dia,
      ventas_cocina: ventasCocina,
      ventas_bebidas: ventasBebidas,
      ventas_vinos: ventasVinos,
      ventas_postres: ventasPostres,
      ventas_totales: ventasTotales,
      cubiertos_interior: cubInt,
      cubiertos_terraza: cubTerr,
      cubiertos_totales: cubInt + cubTerr,
      tickets: Math.round((cubInt + cubTerr) / 2.3),
      efectivo_caja: Math.round(ventasTotales * 0.25),
      pagos_tarjeta: Math.round(ventasTotales * 0.75),
      cortesias_importe: finde ? 35 : 12,
      cortesias_motivo: 'Cliente habitual',
      gastos_efectivo: Math.round(30 + Math.random() * 40),
      gastos_efectivo_detalle: [],
      compras_dia: compras,
      compras_detalle: [],
      coste_personal_dia: personal,
      personal_turno: [],
      incidencias: null,
      observaciones: null,
      created_at: d.toISOString(),
      updated_at: d.toISOString(),
    });
  }
  return cierres;
}

export const demoCierres = genDemoCierres();

export const demoIngredientes: Ingrediente[] = [
  { id: 'i1',  nombre: 'Arroz bomba',         categoria: 'seco',    unidad: 'kg', precio_unitario: 4.20,  proveedor: 'Distribuidor A', merma_limpieza_pct: 0,  activo: true },
  { id: 'i2',  nombre: 'Gamba roja',          categoria: 'marisco', unidad: 'kg', precio_unitario: 65.00, proveedor: 'Pescadería Coruña', merma_limpieza_pct: 15, activo: true },
  { id: 'i3',  nombre: 'Cigala mediana',      categoria: 'marisco', unidad: 'kg', precio_unitario: 55.00, proveedor: 'Pescadería Coruña', merma_limpieza_pct: 20, activo: true },
  { id: 'i4',  nombre: 'Rape cola',           categoria: 'pescado', unidad: 'kg', precio_unitario: 22.00, proveedor: 'Pescadería Coruña', merma_limpieza_pct: 35, activo: true },
  { id: 'i5',  nombre: 'Mejillón gallego',    categoria: 'marisco', unidad: 'kg', precio_unitario: 4.50,  proveedor: 'Pescadería Coruña', merma_limpieza_pct: 55, activo: true },
  { id: 'i6',  nombre: 'Entrecot vaca madurada', categoria: 'carne', unidad: 'kg', precio_unitario: 28.00, proveedor: 'Cárnico Galicia', merma_limpieza_pct: 8, activo: true },
  { id: 'i7',  nombre: 'Pimiento rojo',       categoria: 'verdura', unidad: 'kg', precio_unitario: 2.80,  proveedor: 'Verduras Pepe', merma_limpieza_pct: 10, activo: true },
  { id: 'i8',  nombre: 'Cebolla',             categoria: 'verdura', unidad: 'kg', precio_unitario: 1.20,  proveedor: 'Verduras Pepe', merma_limpieza_pct: 12, activo: true },
  { id: 'i9',  nombre: 'Tomate rama',         categoria: 'verdura', unidad: 'kg', precio_unitario: 2.50,  proveedor: 'Verduras Pepe', merma_limpieza_pct: 8,  activo: true },
  { id: 'i10', nombre: 'Aceite oliva virgen', categoria: 'seco',    unidad: 'l',  precio_unitario: 8.50,  proveedor: 'Distribuidor A', merma_limpieza_pct: 0, activo: true },
  { id: 'i11', nombre: 'Azafrán',             categoria: 'seco',    unidad: 'g',  precio_unitario: 4.50,  proveedor: 'Distribuidor A', merma_limpieza_pct: 0, activo: true },
  { id: 'i12', nombre: 'Pulpo cocido',        categoria: 'marisco', unidad: 'kg', precio_unitario: 25.00, proveedor: 'Pescadería Coruña', merma_limpieza_pct: 5, activo: true },
];

export const demoPlatos: Plato[] = [
  { id: 'p1', nombre: 'Arroz de bogavante (2 pax)', categoria: 'arroz',    precio_venta: 58,  unidades_vendidas_mes: 120, descripcion: null, activo: true },
  { id: 'p2', nombre: 'Arroz de marisco (2 pax)',   categoria: 'arroz',    precio_venta: 48,  unidades_vendidas_mes: 180, descripcion: null, activo: true },
  { id: 'p3', nombre: 'Entrecot a la brasa',        categoria: 'brasa',    precio_venta: 26,  unidades_vendidas_mes: 90,  descripcion: null, activo: true },
  { id: 'p4', nombre: 'Rape a la plancha',          categoria: 'pescado',  precio_venta: 24,  unidades_vendidas_mes: 55,  descripcion: null, activo: true },
  { id: 'p5', nombre: 'Pulpo a la gallega',         categoria: 'tapa',     precio_venta: 18,  unidades_vendidas_mes: 140, descripcion: null, activo: true },
  { id: 'p6', nombre: 'Mejillones a la marinera',   categoria: 'tapa',     precio_venta: 12,  unidades_vendidas_mes: 70,  descripcion: null, activo: true },
  { id: 'p7', nombre: 'Gambas al ajillo',           categoria: 'tapa',     precio_venta: 16,  unidades_vendidas_mes: 45,  descripcion: null, activo: true },
];

export const demoPlatoIngredientes: PlatoIngrediente[] = [
  // Arroz bogavante
  { id: 'pi1', plato_id: 'p1', ingrediente_id: 'i1', cantidad: 0.2 },
  { id: 'pi2', plato_id: 'p1', ingrediente_id: 'i2', cantidad: 0.15 },
  { id: 'pi3', plato_id: 'p1', ingrediente_id: 'i3', cantidad: 0.2 },
  { id: 'pi4', plato_id: 'p1', ingrediente_id: 'i8', cantidad: 0.1 },
  { id: 'pi5', plato_id: 'p1', ingrediente_id: 'i9', cantidad: 0.15 },
  { id: 'pi6', plato_id: 'p1', ingrediente_id: 'i11', cantidad: 0.3 },
  // Arroz de marisco
  { id: 'pi7',  plato_id: 'p2', ingrediente_id: 'i1', cantidad: 0.2 },
  { id: 'pi8',  plato_id: 'p2', ingrediente_id: 'i5', cantidad: 0.3 },
  { id: 'pi9',  plato_id: 'p2', ingrediente_id: 'i2', cantidad: 0.1 },
  { id: 'pi10', plato_id: 'p2', ingrediente_id: 'i9', cantidad: 0.15 },
  { id: 'pi11', plato_id: 'p2', ingrediente_id: 'i11', cantidad: 0.3 },
  // Entrecot
  { id: 'pi12', plato_id: 'p3', ingrediente_id: 'i6', cantidad: 0.35 },
  { id: 'pi13', plato_id: 'p3', ingrediente_id: 'i10', cantidad: 0.03 },
  // Rape
  { id: 'pi14', plato_id: 'p4', ingrediente_id: 'i4', cantidad: 0.25 },
  { id: 'pi15', plato_id: 'p4', ingrediente_id: 'i10', cantidad: 0.03 },
  // Pulpo gallega
  { id: 'pi16', plato_id: 'p5', ingrediente_id: 'i12', cantidad: 0.2 },
  { id: 'pi17', plato_id: 'p5', ingrediente_id: 'i10', cantidad: 0.02 },
  // Mejillones marinera
  { id: 'pi18', plato_id: 'p6', ingrediente_id: 'i5', cantidad: 0.5 },
  { id: 'pi19', plato_id: 'p6', ingrediente_id: 'i8', cantidad: 0.05 },
  { id: 'pi20', plato_id: 'p6', ingrediente_id: 'i9', cantidad: 0.1 },
  // Gambas al ajillo
  { id: 'pi21', plato_id: 'p7', ingrediente_id: 'i2', cantidad: 0.18 },
  { id: 'pi22', plato_id: 'p7', ingrediente_id: 'i10', cantidad: 0.04 },
];
