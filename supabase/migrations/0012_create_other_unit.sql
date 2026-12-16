-- InventoryRoadPro - Crear una unidad dentro de un subtítulo de "Otros"

create or replace function public.create_other_unit(
  p_group_id uuid,
  p_name text,
  p_price numeric default 0,
  p_initial_quantity int default 0,
  p_photo_path text default null
)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_item_id uuid;
  v_name text := nullif(trim(coalesce(p_name, '')), '');
begin
  if v_name is null then
    raise exception 'El texto de la unidad es obligatorio';
  end if;

  if not exists (select 1 from public.other_groups where id = p_group_id) then
    raise exception 'El subtítulo % no existe', p_group_id;
  end if;

  insert into public.items (
    category, brand, price, cost_price, max_discount, track_units, quantity, photo_path
  )
  values ('otro', v_name, coalesce(p_price, 0), 0, 0, false, 0, p_photo_path)
  returning id into v_item_id;

  insert into public.other_details (item_id, group_id)
  values (v_item_id, p_group_id);

  if coalesce(p_initial_quantity, 0) > 0 then
    insert into public.stock_movements (item_id, movement_type, quantity, note)
    values (v_item_id, 'entrada', p_initial_quantity, 'Stock inicial');
  end if;

  return v_item_id;
end;
$$;

grant execute on function public.create_other_unit(
  uuid, text, numeric, int, text
) to authenticated;
