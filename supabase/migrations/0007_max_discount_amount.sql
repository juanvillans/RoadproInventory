-- InventoryRoadPro - Descuento máximo como monto en USD (no porcentaje)

do $$
declare
  r record;
begin
  for r in
    select conname
    from pg_constraint
    where conrelid = 'public.items'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%max_discount%'
  loop
    execute format('alter table public.items drop constraint %I', r.conname);
  end loop;
end $$;

alter table public.items alter column max_discount type numeric(12, 2);
alter table public.items add constraint items_max_discount_check check (max_discount >= 0);
