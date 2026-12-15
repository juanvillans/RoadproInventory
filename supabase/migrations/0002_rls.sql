-- InventoryRoadPro - Seguridad (RLS) y funciones de rol
-- Roles: admin | salidas | lectura

-- ============================================================
-- Helpers de rol
-- ============================================================
create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select role = 'admin' from public.profiles where id = auth.uid()),
    false
  );
$$;

-- ============================================================
-- Habilitar RLS
-- ============================================================
alter table public.profiles enable row level security;
alter table public.tire_sizes enable row level security;
alter table public.rim_sizes enable row level security;
alter table public.items enable row level security;
alter table public.tire_details enable row level security;
alter table public.rim_details enable row level security;
alter table public.units enable row level security;
alter table public.stock_movements enable row level security;

-- ============================================================
-- profiles: cada usuario ve su perfil; admin ve/edita todos
-- ============================================================
create policy profiles_select on public.profiles
for select to authenticated
using (id = auth.uid() or public.is_admin());

create policy profiles_admin_update on public.profiles
for update to authenticated
using (public.is_admin())
with check (public.is_admin());

-- ============================================================
-- Catálogos de tamaños: lectura para todos, escritura admin
-- ============================================================
create policy tire_sizes_select on public.tire_sizes
for select to authenticated using (true);

create policy tire_sizes_admin_write on public.tire_sizes
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy rim_sizes_select on public.rim_sizes
for select to authenticated using (true);

create policy rim_sizes_admin_write on public.rim_sizes
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

-- ============================================================
-- items: lectura para todos, escritura admin
-- ============================================================
create policy items_select on public.items
for select to authenticated using (true);

create policy items_admin_write on public.items
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

-- ============================================================
-- Detalles (tire/rim): lectura para todos, escritura admin
-- ============================================================
create policy tire_details_select on public.tire_details
for select to authenticated using (true);

create policy tire_details_admin_write on public.tire_details
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy rim_details_select on public.rim_details
for select to authenticated using (true);

create policy rim_details_admin_write on public.rim_details
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

-- ============================================================
-- units: lectura para todos; admin CRUD; salidas puede marcar estado
-- ============================================================
create policy units_select on public.units
for select to authenticated using (true);

create policy units_admin_write on public.units
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy units_update_salidas on public.units
for update to authenticated
using (public.current_user_role() in ('admin', 'salidas'))
with check (public.current_user_role() in ('admin', 'salidas'));

-- ============================================================
-- stock_movements: lectura para todos; admin todo; salidas solo salidas
-- ============================================================
create policy movements_select on public.stock_movements
for select to authenticated using (true);

create policy movements_insert on public.stock_movements
for insert to authenticated
with check (
  created_by = auth.uid()
  and (
    public.is_admin()
    or (public.current_user_role() = 'salidas' and movement_type = 'salida')
  )
);

create policy movements_admin_update on public.stock_movements
for update to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy movements_admin_delete on public.stock_movements
for delete to authenticated
using (public.is_admin());

-- ============================================================
-- Grants (RLS sigue filtrando filas)
-- ============================================================
grant usage on schema public to anon, authenticated;

revoke all on all tables in schema public from anon;
grant select, insert, update, delete on all tables in schema public to authenticated;

grant select on public.item_stock to authenticated;
grant select on public.low_stock_items to authenticated;
