# Restaurante Santa Cristina · Plataforma de Gestión

Web app de control financiero, operativo y de rentabilidad para un restaurante de primera línea de playa.
Construida sobre **React + TypeScript + Tailwind**, con **Supabase** como backend y desplegable en **Vercel**.

Esta es la **Fase 1** del proyecto, con cuatro módulos productivos y un panel de configuración.

---

## Módulos incluidos en Fase 1

| Módulo | Qué hace |
|---|---|
| **Dashboard** | KPIs en tiempo real (Ventas, Ticket medio, Food Cost, Coste Personal, Prime Cost, EBITDA, Punto de equilibrio) con semáforos, alertas, y gráficas de evolución. Filtros 7d/30d/Mes/Año. |
| **Cierre diario de caja** | Formulario de cierre que captura ventas por familia, cubiertos, cobros, cortesías, compras del día, personal del turno, gastos en efectivo e incidencias. Todo el negocio se alimenta desde aquí. |
| **Financiero · P&L** | Cuenta de resultados mensual con cálculo de EBITDA, desglose de costes fijos por categoría, tendencia de 12 meses, punto de equilibrio diario y exportación CSV. |
| **Escandallos** | Coste real por plato (incluyendo merma de limpieza), food cost %, margen y precio recomendado. **Ingeniería de carta** con matriz Estrella / Vaca / Puzzle / Perro y ranking de aporte total al margen. |
| **Configuración** | Datos del restaurante, objetivos de gestión (FC, Personal, Prime Cost, EBITDA…) y costes fijos editables con conversión automática a equivalente mensual. |

---

## Puesta en marcha local

```bash
npm install
cp .env.example .env       # rellena con tus credenciales de Supabase
npm run dev
```

La app abrirá en `http://localhost:5173`.

> Sin `.env` configurado, la app arranca en **modo demo** con datos realistas precargados (30 días de cierres, ingredientes y carta de ejemplo). Los cambios se guardan en `localStorage`.

---

## Configuración de Supabase

1. Crea un proyecto gratuito en https://supabase.com.
2. En la pestaña **SQL Editor**, ejecuta el contenido completo de `supabase/schema.sql`.
   - Crea las tablas, vistas, políticas RLS abiertas (modo MVP monousuario) y precarga los datos reales del restaurante (costes fijos, plantilla, objetivos).
3. En **Project Settings → API**, copia:
   - `Project URL` → `VITE_SUPABASE_URL`
   - `anon public key` → `VITE_SUPABASE_ANON_KEY`
4. Pégalas en `.env`. Reinicia `npm run dev`.

Cuando la app detecta credenciales válidas, la barra lateral muestra **“Conectado a Supabase”** en verde.

### Datos precargados por el SQL
- Configuración: `Restaurante Santa Cristina · Oleiros` (cubiertos, horario, objetivos por defecto).
- Costes fijos reales: alquiler 3000, gas 700, luz 135, agua 500/trim., software 600, gestoría 500, limpieza 120/sem., seguridad 70, sueldo propietario 3000, SS 1000, autónomo 400, Movistar 150.
- Plantilla: jefe de cocina (2000/40h), ayudante (1050/30h), camarero fijo (1300/jornada), extras a 12 €/h.

---

## Despliegue en Vercel

```bash
npx vercel
```

O desde el panel web:
1. **Add New… → Project**, importa el repo.
2. Framework: **Vite**.
3. Variables de entorno:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. **Deploy**.

`vercel.json` ya está incluido para que el client-side routing funcione.

---

## Reglas de negocio aplicadas

- **Punto de equilibrio diario** = costes fijos mensuales totales / días de apertura del mes (cierre los lunes ⇒ 26 días/mes).
- **Prime Cost** = (Food Cost + Coste de personal) / Ventas. Alarma si supera el objetivo configurado (default 65%).
- **Food Cost de plato** = (suma del coste de ingredientes × (1 + % merma de limpieza)) / PVP.
- **Precio recomendado** = coste con merma / food cost objetivo (default 30%).
- **Coste de personal del día**: extras se calculan como `horas × 12 €` automáticamente al elegir empleado tipo "extra"; los fijos se introducen manualmente o se prorratean.
- **Ingeniería de carta**: cada plato se clasifica respecto a la **media de popularidad** y la **media de margen**. Estrella = ambos altos. Vaca = popular pero margen bajo. Puzzle = margen alto pero pocas ventas. Perro = ambos bajos.

---

## Stack técnico

- **Frontend**: React 18, TypeScript, Vite, React Router, Tailwind CSS.
- **Estado**: Zustand (store unificado con fallback `demo` ↔ Supabase).
- **Gráficas**: Recharts.
- **Iconografía**: lucide-react.
- **Backend**: Supabase (Postgres + RLS + REST).
- **Despliegue**: Vercel.

---

## Estructura

```
src/
├─ App.tsx                   Router de la app
├─ main.tsx                  Entry point
├─ components/
│  ├─ AppShell.tsx           Layout con sidebar + estado de conexión
│  ├─ KpiCard.tsx
│  └─ PageHeader.tsx
├─ lib/
│  ├─ calc.ts                P&L, escandallos, semáforos, ingeniería de carta
│  ├─ format.ts              Formateadores €, %, fechas
│  ├─ seed-demo.ts           Datos demo en memoria
│  ├─ store.ts               Store unificado Supabase ↔ demo
│  ├─ supabase.ts            Cliente Supabase
│  └─ types.ts               Tipos TS
├─ pages/
│  ├─ CierreDiario.tsx
│  ├─ Configuracion.tsx
│  ├─ Dashboard.tsx
│  ├─ Escandallos.tsx
│  └─ Financiero.tsx
└─ styles/index.css
supabase/
└─ schema.sql                Schema + seeds + RLS para Supabase
```

---

## Próximas fases

| Fase | Módulos |
|---|---|
| 2 | Personal y turnos · Compras y proveedores · Stock e inventario · Mermas |
| 3 | Checklists operativos · KPIs avanzados (RevPASH, rotación) · Informes PDF · Comparativas estacionales |
| 4 | Multiusuario con roles (propietario / encargado / cocina / sala) · Integración con Ágora Payments · App PWA tablet |
