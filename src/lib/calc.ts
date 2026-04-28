import type {
  CierreDiario,
  CosteFijo,
  EscandalloCalculado,
  Ingrediente,
  Plato,
  PlatoIngrediente,
  RestaurantConfig,
} from './types';

export function costesFijosMensualesTotal(costes: CosteFijo[]): number {
  return costes
    .filter((c) => c.activo)
    .reduce((acc, c) => acc + Number(c.importe_mensual_equivalente || 0), 0);
}

export function puntoEquilibrioDiario(config: RestaurantConfig, totalFijos: number): number {
  const diasApertura = 30 - config.dias_cierre_semanal * 4;
  return totalFijos / Math.max(diasApertura, 1);
}

export function sumCierres(cierres: CierreDiario[]) {
  return cierres.reduce(
    (acc, c) => {
      acc.ventas += Number(c.ventas_totales);
      acc.ventas_cocina += Number(c.ventas_cocina);
      acc.ventas_bebidas += Number(c.ventas_bebidas) + Number(c.ventas_vinos);
      acc.compras += Number(c.compras_dia);
      acc.personal += Number(c.coste_personal_dia);
      acc.cubiertos += Number(c.cubiertos_totales);
      acc.tickets += Number(c.tickets);
      acc.cortesias += Number(c.cortesias_importe);
      acc.gastos_efectivo += Number(c.gastos_efectivo);
      return acc;
    },
    {
      ventas: 0,
      ventas_cocina: 0,
      ventas_bebidas: 0,
      compras: 0,
      personal: 0,
      cubiertos: 0,
      tickets: 0,
      cortesias: 0,
      gastos_efectivo: 0,
    }
  );
}

export interface MonthlyPL {
  ventas: number;
  ventasCocina: number;
  ventasBebidas: number;
  foodCost: number;
  foodCostPct: number;
  beverageCost: number;
  beverageCostPct: number;
  margenBruto: number;
  margenBrutoPct: number;
  costePersonal: number;
  costePersonalPct: number;
  primeCost: number;
  primeCostPct: number;
  costesFijos: number;
  costesFijosPct: number;
  ebitda: number;
  ebitdaPct: number;
  puntoEquilibrioDiario: number;
  diasApertura: number;
}

export function calcularPL(
  cierres: CierreDiario[],
  costes: CosteFijo[],
  config: RestaurantConfig
): MonthlyPL {
  const s = sumCierres(cierres);
  const costesFijos = costesFijosMensualesTotal(costes);
  const ventas = s.ventas;
  const safePct = (a: number, b: number) => (b > 0 ? (a / b) * 100 : 0);

  // food cost aproximado: compras_dia asignadas a cocina (si no se desglosa)
  const foodCost = s.compras;
  const beverageCost = 0; // en Fase 1 no se desglosa, se deja preparado
  const margenBruto = ventas - foodCost - beverageCost;
  const costePersonal = s.personal;
  const primeCost = foodCost + beverageCost + costePersonal;
  const ebitda = ventas - foodCost - beverageCost - costePersonal - costesFijos;

  return {
    ventas,
    ventasCocina: s.ventas_cocina,
    ventasBebidas: s.ventas_bebidas,
    foodCost,
    foodCostPct: safePct(foodCost, s.ventas_cocina || ventas),
    beverageCost,
    beverageCostPct: safePct(beverageCost, s.ventas_bebidas),
    margenBruto,
    margenBrutoPct: safePct(margenBruto, ventas),
    costePersonal,
    costePersonalPct: safePct(costePersonal, ventas),
    primeCost,
    primeCostPct: safePct(primeCost, ventas),
    costesFijos,
    costesFijosPct: safePct(costesFijos, ventas),
    ebitda,
    ebitdaPct: safePct(ebitda, ventas),
    puntoEquilibrioDiario: puntoEquilibrioDiario(config, costesFijos),
    diasApertura: 30 - config.dias_cierre_semanal * 4,
  };
}

export function calcularEscandallo(
  plato: Plato,
  ingredientesPlato: PlatoIngrediente[],
  catalogo: Ingrediente[]
): EscandalloCalculado {
  const ingredientes = ingredientesPlato
    .map((pi) => {
      const ing = catalogo.find((i) => i.id === pi.ingrediente_id);
      if (!ing) return null;
      const coste = Number(pi.cantidad) * Number(ing.precio_unitario);
      const factorMerma = 1 + Number(ing.merma_limpieza_pct) / 100;
      const costeMerma = coste * factorMerma;
      return { ingrediente: ing, cantidad: Number(pi.cantidad), coste, coste_con_merma: costeMerma };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const coste_total = ingredientes.reduce((a, i) => a + i.coste, 0);
  const coste_con_merma = ingredientes.reduce((a, i) => a + i.coste_con_merma, 0);
  const pvp = Number(plato.precio_venta);
  const food_cost_pct = pvp > 0 ? (coste_con_merma / pvp) * 100 : 0;
  const margen_eur = pvp - coste_con_merma;
  const margen_pct = pvp > 0 ? (margen_eur / pvp) * 100 : 0;
  const precio_recomendado_30pct = coste_con_merma / 0.3;

  return {
    plato,
    coste_total,
    coste_con_merma,
    food_cost_pct,
    margen_eur,
    margen_pct,
    precio_recomendado_30pct,
    ingredientes,
  };
}

export function clasificarMenu(escandallos: EscandalloCalculado[]): EscandalloCalculado[] {
  if (escandallos.length === 0) return escandallos;
  const avgPop =
    escandallos.reduce((a, e) => a + e.plato.unidades_vendidas_mes, 0) / escandallos.length;
  const avgMargen =
    escandallos.reduce((a, e) => a + e.margen_eur, 0) / escandallos.length;

  return escandallos.map((e) => {
    const pop = e.plato.unidades_vendidas_mes >= avgPop;
    const marg = e.margen_eur >= avgMargen;
    const clasificacion: EscandalloCalculado['clasificacion_menu'] =
      pop && marg ? 'estrella' : pop && !marg ? 'vaca' : !pop && marg ? 'puzzle' : 'perro';
    return { ...e, clasificacion_menu: clasificacion };
  });
}

export function semaforoFoodCost(pct: number, objetivo = 30): 'verde' | 'amarillo' | 'rojo' {
  if (pct === 0) return 'amarillo';
  if (pct <= objetivo) return 'verde';
  if (pct <= objetivo + 5) return 'amarillo';
  return 'rojo';
}

export function semaforoPersonal(pct: number, objetivo = 32): 'verde' | 'amarillo' | 'rojo' {
  if (pct === 0) return 'amarillo';
  if (pct <= objetivo) return 'verde';
  if (pct <= objetivo + 5) return 'amarillo';
  return 'rojo';
}

export function semaforoPrimeCost(pct: number, objetivo = 65): 'verde' | 'amarillo' | 'rojo' {
  if (pct === 0) return 'amarillo';
  if (pct <= objetivo) return 'verde';
  if (pct <= objetivo + 5) return 'amarillo';
  return 'rojo';
}
