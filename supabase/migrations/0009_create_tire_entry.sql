-- InventoryRoadPro - Crear caucho o sumar cantidad si ya existe la misma marca/medida/posición/condición

create or replace function public.create_tire_entry(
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
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_item_id uuid;
  v_track_units boolean := (p_condition = 'usado');
  v_brand text := nullif(trim(coalesce(p_brand, '')), '');
begin
  if v_brand is not null then
    select i.id into v_item_id
    from public.items i
    join public.tire_details td on td.item_id = i.id
    where i.category = 'caucho'
      and i.is_active
      and td.size_id = p_size_id
      and td.position = p_position
      and td.condition = p_condition
      and lower(trim(i.brand)) = lower(v_brand)
    order by i.created_at asc
    limit 1;
  end if;

  if v_item_id is null then
    insert into public.items (
      category, brand, price, cost_price, max_discount, track_units, quantity, photo_path
    )
    values (
      'caucho', v_brand, coalesce(p_price, 0), coalesce(p_cost_price, 0),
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

grant execute on function public.create_tire_entry(
  uuid, public.tire_position, public.item_condition, text, numeric, numeric, numeric, text, int, jsonb
) to authenticated;
