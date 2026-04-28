-- =====================================================================
-- Restaurant Management Platform · Schema Supabase (Fase 1)
-- Módulos: Configuración, Cierre Diario, Financiero/P&L, Escandallos
-- =====================================================================
--
-- Cómo aplicar:
--   1. Crea un proyecto en https://supabase.com
--   2. Abre SQL Editor y ejecuta todo este archivo de una sola vez
--   3. Copia la URL del proyecto y la anon key en tu .env (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY)
--
-- Nota: todas las tablas tienen RLS activado. Las policies permiten acceso
-- público de lectura/escritura con anon key para el MVP monousuario.
-- Cuando quieras multiusuario, sustituye las policies por auth.uid().
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- 1. Configuración general del restaurante
-- ---------------------------------------------------------------------
create table if not exists restaurant_config (
  id uuid primary key default gen_random_uuid(),
  singleton boolean not null default true unique,
  nombre text not null default 'Restaurante Santa Cristina',
  ubicacion text default 'Santa Cristina, Oleiros (A Coruña)',
  cubiertos_interior int not null default 60,
  cubiertos_terraza int not null default 80,
  horas_apertura int not null default 13,
  dias_cierre_semanal int not null default 1,
  food_cost_objetivo numeric(5,2) not null default 30.00,
  beverage_cost_objetivo numeric(5,2) not null default 22.00,
  personal_cost_objetivo numeric(5,2) not null default 32.00,
  merma_maxima_objetivo numeric(5,2) not null default 3.00,
  prime_cost_objetivo numeric(5,2) not null default 65.00,
  ebitda_objetivo numeric(5,2) not null default 15.00,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 2. Costes fijos mensuales
-- ---------------------------------------------------------------------
create table if not exists costes_fijos (
  id uuid primary key default gen_random_uuid(),
  concepto text not null,
  importe numeric(12,2) not null,
  periodicidad text not null default 'mensual', -- mensual|trimestral|semanal|anual
  categoria text not null default 'operativo',  -- operativo|personal|fiscal|marketing
  importe_mensual_equivalente numeric(12,2) generated always as (
    case periodicidad
      when 'semanal' then importe * 52.0 / 12.0
      when 'trimestral' then importe / 3.0
      when 'anual' then importe / 12.0
      else importe
    end
  ) stored,
  activo boolean not null default true,
  notas text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 3. Plantilla (personal)
-- ---------------------------------------------------------------------
create table if not exists empleados (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  puesto text not null, -- jefe_cocina|ayudante_cocina|camarero|extra|propietario
  tipo text not null default 'fijo', -- fijo|extra
  salario_mensual numeric(12,2) default 0,
  horas_semanales int default 40,
  precio_hora numeric(10,2) default 12,
  ss_empresa_pct numeric(5,2) default 32,
  activo boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 4. Cierre diario de caja
-- ---------------------------------------------------------------------
create table if not exists cierres_diarios (
  id uuid primary key default gen_random_uuid(),
  fecha date not null unique,
  dia_semana int not null, -- 0=domingo ... 6=sábado
  ventas_cocina numeric(12,2) not null default 0,
  ventas_bebidas numeric(12,2) not null default 0,
  ventas_vinos numeric(12,2) not null default 0,
  ventas_postres numeric(12,2) not null default 0,
  ventas_totales numeric(12,2) generated always as
    (ventas_cocina + ventas_bebidas + ventas_vinos + ventas_postres) stored,
  cubiertos_interior int not null default 0,
  cubiertos_terraza int not null default 0,
  cubiertos_totales int generated always as (cubiertos_interior + cubiertos_terraza) stored,
  tickets int not null default 0,
  efectivo_caja numeric(12,2) not null default 0,
  pagos_tarjeta numeric(12,2) not null default 0,
  cortesias_importe numeric(12,2) not null default 0,
  cortesias_motivo text,
  gastos_efectivo numeric(12,2) not null default 0,
  gastos_efectivo_detalle jsonb default '[]'::jsonb,
  compras_dia numeric(12,2) not null default 0,
  compras_detalle jsonb default '[]'::jsonb,
  coste_personal_dia numeric(12,2) not null default 0,
  personal_turno jsonb default '[]'::jsonb,
  incidencias text,
  observaciones text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_cierres_fecha on cierres_diarios(fecha desc);

-- ---------------------------------------------------------------------
-- 5. Ingredientes (catálogo con precios de compra)
-- ---------------------------------------------------------------------
create table if not exists ingredientes (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  categoria text default 'general', -- pescado|carne|verdura|bebida|seco|otros
  unidad text not null default 'kg', -- kg|g|l|ml|ud
  precio_unitario numeric(12,4) not null default 0,
  proveedor text,
  merma_limpieza_pct numeric(5,2) not null default 0,
  activo boolean not null default true,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 6. Escandallos (recetas)
-- ---------------------------------------------------------------------
create table if not exists platos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  categoria text not null default 'principal', -- arroz|brasa|marisco|pescado|tapa|postre|bebida|entrante|principal
  precio_venta numeric(12,2) not null default 0,
  unidades_vendidas_mes int not null default 0,
  descripcion text,
  activo boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists plato_ingredientes (
  id uuid primary key default gen_random_uuid(),
  plato_id uuid not null references platos(id) on delete cascade,
  ingrediente_id uuid not null references ingredientes(id) on delete restrict,
  cantidad numeric(12,4) not null, -- en la unidad del ingrediente
  unique(plato_id, ingrediente_id)
);

create index if not exists idx_plato_ing on plato_ingredientes(plato_id);

-- ---------------------------------------------------------------------
-- 7. Vista materializada conceptual: KPI diario derivado del cierre
-- ---------------------------------------------------------------------
create or replace view v_cierres_kpi as
select
  c.*,
  case when c.cubiertos_totales > 0
       then round(c.ventas_totales / c.cubiertos_totales, 2)
       else 0 end as ticket_medio,
  case when c.ventas_totales > 0
       then round(c.coste_personal_dia * 100.0 / c.ventas_totales, 2)
       else 0 end as personal_pct,
  case when c.ventas_totales > 0
       then round(c.compras_dia * 100.0 / c.ventas_totales, 2)
       else 0 end as food_cost_pct_aprox
from cierres_diarios c;

-- ---------------------------------------------------------------------
-- RLS — políticas abiertas para el MVP monousuario (anon key)
-- ---------------------------------------------------------------------
alter table restaurant_config enable row level security;
alter table costes_fijos enable row level security;
alter table empleados enable row level security;
alter table cierres_diarios enable row level security;
alter table ingredientes enable row level security;
alter table platos enable row level security;
alter table plato_ingredientes enable row level security;

do $$
declare t text;
begin
  for t in select unnest(array[
    'restaurant_config','costes_fijos','empleados','cierres_diarios',
    'ingredientes','platos','plato_ingredientes'
  ])
  loop
    execute format('drop policy if exists "anon_all_%s" on %I', t, t);
    execute format('create policy "anon_all_%s" on %I for all using (true) with check (true)', t, t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- SEEDS — datos reales del restaurante
-- ---------------------------------------------------------------------
insert into restaurant_config (singleton) values (true)
  on conflict (singleton) do nothing;

insert into costes_fijos (concepto, importe, periodicidad, categoria) values
  ('Alquiler local',            3000, 'mensual',    'operativo'),
  ('Agua',                       500, 'trimestral', 'operativo'),
  ('Luz',                        135, 'mensual',    'operativo'),
  ('Gas',                        700, 'mensual',    'operativo'),
  ('Movistar',                   150, 'mensual',    'operativo'),
  ('Software de gestión',        600, 'mensual',    'operativo'),
  ('Gestoría',                   500, 'mensual',    'fiscal'),
  ('Limpieza',                   120, 'semanal',    'operativo'),
  ('Seguridad / alarma',          70, 'mensual',    'operativo'),
  ('Sueldo propietario',        3000, 'mensual',    'personal'),
  ('Seguridad Social',          1000, 'mensual',    'personal'),
  ('Autónomo',                   400, 'mensual',    'fiscal')
  on conflict do nothing;

insert into empleados (nombre, puesto, tipo, salario_mensual, horas_semanales, precio_hora) values
  ('Jefe de cocina',   'jefe_cocina',    'fijo', 2000, 40, 0),
  ('Ayudante cocina',  'ayudante_cocina','fijo', 1050, 30, 0),
  ('Camarero fijo',    'camarero',       'fijo', 1300, 40, 0),
  ('Extra cocina',     'extra_cocina',   'extra',    0,  0, 12),
  ('Extra sala',       'extra_sala',     'extra',    0,  0, 12)
  on conflict do nothing;
