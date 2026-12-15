-- InventoryRoadPro - Precios de costo/cliente y descuento máximo
-- Agrega cost_price y max_discount a items y actualiza las RPC de creación.

alter table public.items
  add column if not exists cost_price numeric(12, 2) not null default 0 check (cost_price >= 0),
  add column if not exists max_discount numeric(5, 2) not null default 0 check (max_discount >= 0 and max_discount <= 100);

-- Reemplazar RPCs con la nueva firma (sin min_stock, sku ni notes)
drop function if exists public.create_tire(
  uuid, public.tire_position, public.item_condition, text, numeric, int, text, text, text, int, jsonb
);
drop function if exists public.create_rim(
  uuid, public.rim_material, int, public.item_condition, text, numeric, int, text, text, text, int, jsonb
);

create or replace function public.create_tire(
  p_size_id uuid,
  p_position public.tire_position,
  p_condition public.item_condition,
  p_brand text default null,
  p_price numeric default 0,
  p_cost_price numeric default 0,
  p_max_discount numeric default 0,
  p_photo_path text default null,
  p_initial_quantity int default 0,
  p_units jsonb default '[]'::jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_item_id uuid;
  v_track_units boolean := (p_condition = 'usado');
begin
  insert into public.items (
    category, brand, price, cost_price, max_discount, track_units, quantity, photo_path
  )
  values (
    'caucho', p_brand, coalesce(p_price, 0), coalesce(p_cost_price, 0),
    coalesce(p_max_discount, 0), v_track_units, 0, p_photo_path
  )
  returning id into v_item_id;

  insert into public.tire_details (item_id, size_id, position, condition)
  values (v_item_id, p_size_id, p_position, p_condition);

  if v_track_units then
    if p_units is not null and jsonb_typeof(p_units) = 'array' and jsonb_array_length(p_units) > 0 then
      insert into public.units (item_id, photo_path, serial, notes)
      select v_item_id, u.photo_path, u.serial, u.notes
      from jsonb_to_recordset(p_units) as u(photo_path text, serial text, notes text);
    end if;
  elsif coalesce(p_initial_quantity, 0) > 0 then
    insert into public.stock_movements (item_id, movement_type, quantity, note)
    values (v_item_id, 'entrada', p_initial_quantity, 'Stock inicial');
  end if;

  return v_item_id;
end;
$$;

create or replace function public.create_rim(
  p_size_id uuid,
  p_material public.rim_material,
  p_holes int,
  p_condition public.item_condition,
  p_brand text default null,
  p_price numeric default 0,
  p_cost_price numeric default 0,
  p_max_discount numeric default 0,
  p_photo_path text default null,
  p_initial_quantity int default 0,
  p_units jsonb default '[]'::jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_item_id uuid;
  v_track_units boolean := (p_condition = 'usado');
begin
  insert into public.items (
    category, brand, price, cost_price, max_discount, track_units, quantity, photo_path
  )
  values (
    'rin', p_brand, coalesce(p_price, 0), coalesce(p_cost_price, 0),
    coalesce(p_max_discount, 0), v_track_units, 0, p_photo_path
  )
  returning id into v_item_id;

  insert into public.rim_details (item_id, size_id, material, holes, condition)
  values (v_item_id, p_size_id, p_material, p_holes, p_condition);

  if v_track_units then
    if p_units is not null and jsonb_typeof(p_units) = 'array' and jsonb_array_length(p_units) > 0 then
      insert into public.units (item_id, photo_path, serial, notes)
      select v_item_id, u.photo_path, u.serial, u.notes
      from jsonb_to_recordset(p_units) as u(photo_path text, serial text, notes text);
    end if;
  elsif coalesce(p_initial_quantity, 0) > 0 then
    insert into public.stock_movements (item_id, movement_type, quantity, note)
    values (v_item_id, 'entrada', p_initial_quantity, 'Stock inicial');
  end if;

  return v_item_id;
end;
$$;

grant execute on function public.create_tire(
  uuid, public.tire_position, public.item_condition, text, numeric, numeric, numeric, text, int, jsonb
) to authenticated;

grant execute on function public.create_rim(
  uuid, public.rim_material, int, public.item_condition, text, numeric, numeric, numeric, text, int, jsonb
) to authenticated;
