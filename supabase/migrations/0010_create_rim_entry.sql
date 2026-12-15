-- InventoryRoadPro - Crear rin o sumar cantidad si ya existe misma medida/material/huecos/condición

create or replace function public.create_rim_entry(
  p_size_id uuid,
  p_material public.rim_material,
  p_holes int,
  p_condition public.item_condition,
  p_price numeric default 0,
  p_cost_price numeric default 0,
  p_max_discount numeric default 0,
  p_photo_path text default null,
  p_initial_quantity int default 0,
  p_units jsonb default '[]'::jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_item_id uuid;
  v_track_units boolean := (p_condition = 'usado');
begin
  select i.id into v_item_id
  from public.items i
  join public.rim_details rd on rd.item_id = i.id
  where i.category = 'rin'
    and i.is_active
    and rd.size_id = p_size_id
    and rd.material = p_material
    and rd.holes = p_holes
    and rd.condition = p_condition
  order by i.created_at asc
  limit 1;

  if v_item_id is null then
    insert into public.items (
      category, brand, price, cost_price, max_discount, track_units, quantity, photo_path
    )
    values (
      'rin', null, coalesce(p_price, 0), coalesce(p_cost_price, 0),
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

    return jsonb_build_object('item_id', v_item_id, 'created', true);
  end if;

  if v_track_units then
    if p_units is not null and jsonb_typeof(p_units) = 'array' and jsonb_array_length(p_units) > 0 then
      insert into public.units (item_id, photo_path, serial, notes)
      select v_item_id, u.photo_path, u.serial, u.notes
      from jsonb_to_recordset(p_units) as u(photo_path text, serial text, notes text);
    end if;
  elsif coalesce(p_initial_quantity, 0) > 0 then
    insert into public.stock_movements (item_id, movement_type, quantity, note)
    values (v_item_id, 'entrada', p_initial_quantity, 'Entrada');
  end if;

  return jsonb_build_object('item_id', v_item_id, 'created', false);
end;
$$;

grant execute on function public.create_rim_entry(
  uuid, public.rim_material, int, public.item_condition, numeric, numeric, numeric, text, int, jsonb
) to authenticated;
