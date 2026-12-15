-- InventoryRoadPro - Funciones RPC transaccionales
-- Ejecutan en una sola transacción (evitan escrituras parciales).
-- security invoker: las políticas RLS del llamador aplican.

-- ============================================================
-- Crear caucho (variante + detalle + stock inicial o unidades)
-- ============================================================
create or replace function public.create_tire(
  p_size_id uuid,
  p_position public.tire_position,
  p_condition public.item_condition,
  p_brand text default null,
  p_price numeric default 0,
  p_min_stock int default 0,
  p_photo_path text default null,
  p_sku text default null,
  p_notes text default null,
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
    category, brand, price, min_stock, track_units, quantity, sku, photo_path, notes
  )
  values (
    'caucho', p_brand, coalesce(p_price, 0), coalesce(p_min_stock, 0),
    v_track_units, 0, p_sku, p_photo_path, p_notes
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

-- ============================================================
-- Crear rin (variante + detalle + stock inicial o unidades)
-- ============================================================
create or replace function public.create_rim(
  p_size_id uuid,
  p_material public.rim_material,
  p_holes int,
  p_condition public.item_condition,
  p_brand text default null,
  p_price numeric default 0,
  p_min_stock int default 0,
  p_photo_path text default null,
  p_sku text default null,
  p_notes text default null,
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
    category, brand, price, min_stock, track_units, quantity, sku, photo_path, notes
  )
  values (
    'rin', p_brand, coalesce(p_price, 0), coalesce(p_min_stock, 0),
    v_track_units, 0, p_sku, p_photo_path, p_notes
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

-- ============================================================
-- Agregar unidades físicas a una variante con track_units
-- ============================================================
create or replace function public.add_item_units(
  p_item_id uuid,
  p_units jsonb
)
returns setof public.units
language plpgsql
security invoker
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.items where id = p_item_id and track_units
  ) then
    raise exception 'El item % no existe o no usa unidades', p_item_id;
  end if;

  return query
    insert into public.units (item_id, photo_path, serial, notes)
    select p_item_id, u.photo_path, u.serial, u.notes
    from jsonb_to_recordset(p_units) as u(photo_path text, serial text, notes text)
    returning *;
end;
$$;

-- ============================================================
-- Registrar movimiento de entrada/salida
-- ============================================================
create or replace function public.register_movement(
  p_item_id uuid,
  p_movement_type public.movement_type,
  p_quantity int,
  p_note text default null,
  p_unit_id uuid default null
)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_track_units boolean;
  v_movement_id uuid;
begin
  select track_units into v_track_units
  from public.items
  where id = p_item_id;

  if v_track_units is null then
    raise exception 'El item % no existe', p_item_id;
  end if;

  if v_track_units then
    if p_unit_id is null then
      raise exception 'Se requiere p_unit_id para items con unidades';
    end if;

    if p_movement_type = 'salida' then
      update public.units
         set status = 'vendido'
       where id = p_unit_id
         and item_id = p_item_id
         and status = 'disponible';

      if not found then
        raise exception 'La unidad % no está disponible', p_unit_id;
      end if;
    end if;
  end if;

  insert into public.stock_movements (item_id, unit_id, movement_type, quantity, note)
  values (p_item_id, p_unit_id, p_movement_type, p_quantity, p_note)
  returning id into v_movement_id;

  return v_movement_id;
end;
$$;

-- ============================================================
-- Permisos de ejecución
-- ============================================================
grant execute on function public.create_tire(
  uuid, public.tire_position, public.item_condition, text, numeric, int, text, text, text, int, jsonb
) to authenticated;

grant execute on function public.create_rim(
  uuid, public.rim_material, int, public.item_condition, text, numeric, int, text, text, text, int, jsonb
) to authenticated;

grant execute on function public.add_item_units(uuid, jsonb) to authenticated;

grant execute on function public.register_movement(
  uuid, public.movement_type, int, text, uuid
) to authenticated;
