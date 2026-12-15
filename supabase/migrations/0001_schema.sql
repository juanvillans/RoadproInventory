-- InventoryRoadPro - Esquema base
-- Enums, tablas, triggers y vistas.

create extension if not exists pgcrypto;

-- ============================================================
-- Tipos (enums)
-- ============================================================
create type public.user_role as enum ('admin', 'salidas', 'lectura');
create type public.item_category as enum ('caucho', 'rin');
create type public.tire_position as enum ('steer', 'drive', 'trailer', 'ap');
create type public.item_condition as enum ('nuevo', 'usado');
create type public.rim_material as enum ('hierro', 'aluminio');
create type public.unit_status as enum ('disponible', 'vendido', 'baja');
create type public.movement_type as enum ('entrada', 'salida');

-- ============================================================
-- Perfiles de usuario (1:1 con auth.users)
-- ============================================================
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  role public.user_role not null default 'lectura',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- Catálogos de tamaños
-- ============================================================
create table public.tire_sizes (
  id uuid primary key default gen_random_uuid(),
  label text not null unique,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table public.rim_sizes (
  id uuid primary key default gen_random_uuid(),
  label text not null unique,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- ============================================================
-- Items (variante / SKU que se busca y cuenta)
-- ============================================================
create table public.items (
  id uuid primary key default gen_random_uuid(),
  category public.item_category not null,
  brand text,
  price numeric(12, 2) not null default 0 check (price >= 0),
  min_stock int not null default 0 check (min_stock >= 0),
  -- true: el stock se cuenta por unidades fisicas (usados, con foto por pieza).
  -- false: el stock es una cantidad simple (nuevos / granel, con foto representativa).
  track_units boolean not null default false,
  quantity int not null default 0 check (quantity >= 0),
  sku text unique,
  photo_path text,
  notes text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint items_track_units_qty check (not track_units or quantity = 0)
);

create index items_category_idx on public.items (category);
create index items_is_active_idx on public.items (is_active);

-- ============================================================
-- Detalles por categoria (1:1 con items)
-- ============================================================
create table public.tire_details (
  item_id uuid primary key references public.items (id) on delete cascade,
  size_id uuid not null references public.tire_sizes (id),
  position public.tire_position not null,
  condition public.item_condition not null,
  -- Los cauchos de direccion (steer) siempre son nuevos.
  constraint tire_steer_always_new check (position <> 'steer' or condition = 'nuevo')
);

create index tire_details_size_idx on public.tire_details (size_id);

create table public.rim_details (
  item_id uuid primary key references public.items (id) on delete cascade,
  size_id uuid not null references public.rim_sizes (id),
  material public.rim_material not null,
  holes int not null check (holes > 0),
  condition public.item_condition not null
);

create index rim_details_size_idx on public.rim_details (size_id);

-- ============================================================
-- Unidades fisicas (piezas individuales de variantes con track_units)
-- ============================================================
create table public.units (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  photo_path text,
  serial text,
  status public.unit_status not null default 'disponible',
  notes text,
  created_at timestamptz not null default now()
);

create index units_item_id_idx on public.units (item_id);
create index units_status_idx on public.units (status);

-- ============================================================
-- Kardex de movimientos
-- ============================================================
create table public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  unit_id uuid references public.units (id) on delete set null,
  movement_type public.movement_type not null,
  quantity int not null check (quantity > 0),
  note text,
  created_by uuid default auth.uid() references auth.users (id),
  created_at timestamptz not null default now()
);

create index stock_movements_item_id_idx on public.stock_movements (item_id);
create index stock_movements_created_at_idx on public.stock_movements (created_at desc);

-- ============================================================
-- Trigger: updated_at
-- ============================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger items_set_updated_at
before update on public.items
for each row execute function public.set_updated_at();

-- ============================================================
-- Trigger: crear perfil al registrarse un usuario
-- ============================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.email),
    'lectura'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ============================================================
-- Trigger: aplicar movimiento al stock
-- ============================================================
create or replace function public.apply_stock_movement()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_track_units boolean;
begin
  select track_units into v_track_units
  from public.items
  where id = new.item_id;

  if v_track_units is null then
    raise exception 'El item % no existe', new.item_id;
  end if;

  if v_track_units then
    -- El stock se deriva del conteo de unidades; solo validamos la unidad.
    if new.unit_id is not null
       and not exists (
         select 1 from public.units
         where id = new.unit_id and item_id = new.item_id
       ) then
      raise exception 'La unidad % no pertenece al item %', new.unit_id, new.item_id;
    end if;
    return new;
  end if;

  if new.movement_type = 'entrada' then
    update public.items
       set quantity = quantity + new.quantity
     where id = new.item_id;
  else
    update public.items
       set quantity = quantity - new.quantity
     where id = new.item_id
       and quantity >= new.quantity;

    if not found then
      raise exception 'Stock insuficiente para el item %', new.item_id;
    end if;
  end if;

  return new;
end;
$$;

create trigger stock_movements_apply
after insert on public.stock_movements
for each row execute function public.apply_stock_movement();

-- ============================================================
-- Vistas: stock calculado y alertas de stock bajo
-- ============================================================
create or replace view public.item_stock
with (security_invoker = true)
as
select
  i.id,
  i.category,
  i.brand,
  i.price,
  i.min_stock,
  i.track_units,
  i.is_active,
  case
    when i.track_units then coalesce(u.available_units, 0)
    else i.quantity
  end as stock
from public.items i
left join (
  select item_id, count(*) filter (where status = 'disponible') as available_units
  from public.units
  group by item_id
) u on u.item_id = i.id;

create or replace view public.low_stock_items
with (security_invoker = true)
as
select *
from public.item_stock
where is_active
  and stock <= min_stock;
