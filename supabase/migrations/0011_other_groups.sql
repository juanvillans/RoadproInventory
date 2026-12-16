-- InventoryRoadPro - Categoría "Otros" (subgrupos y detalle de unidades)

alter type public.item_category add value if not exists 'otro';

create table if not exists public.other_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.other_details (
  item_id uuid primary key references public.items (id) on delete cascade,
  group_id uuid not null references public.other_groups (id)
);

create index if not exists other_details_group_id_idx on public.other_details (group_id);

alter table public.other_groups enable row level security;
alter table public.other_details enable row level security;

create policy other_groups_select on public.other_groups
for select to authenticated using (true);

create policy other_groups_admin_write on public.other_groups
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy other_details_select on public.other_details
for select to authenticated using (true);

create policy other_details_admin_write on public.other_details
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

revoke all on public.other_groups from anon;
revoke all on public.other_details from anon;
grant select, insert, update, delete on public.other_groups to authenticated;
grant select, insert, update, delete on public.other_details to authenticated;

insert into public.other_groups (name, sort_order) values
  ('Válvulas', 1),
  ('Coolant', 2),
  ('Fittings', 3),
  ('Hub trailer', 4),
  ('Hub cap', 5),
  ('Kit Bearings', 6),
  ('Mudflap', 7),
  ('Kit de mangueras de aire', 8),
  ('Conectores', 9),
  ('Gladhand', 10),
  ('Brake Chamber', 11),
  ('Parche Tire', 12),
  ('Línea de aire', 13),
  ('Engine oil', 14),
  ('Coolant hose', 15),
  ('Manguera de presión', 16),
  ('AIRDRYER 801266', 17),
  ('Válvula manifold', 18),
  ('5ta rueda', 19)
on conflict (name) do nothing;
