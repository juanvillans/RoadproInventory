-- InventoryRoadPro - Storage de fotos
-- Bucket privado 'item-photos'. Lectura autenticada, escritura solo admin.
-- Rutas sugeridas:
--   items/<item_id>.jpg   -> foto representativa (cauchos/rines nuevos)
--   units/<unit_id>.jpg   -> foto por pieza (usados)
--   defaults/caucho.png   -> imagen por defecto opcional

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'item-photos',
  'item-photos',
  false,
  5242880, -- 5 MB
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy item_photos_read on storage.objects
for select to authenticated
using (bucket_id = 'item-photos');

create policy item_photos_admin_insert on storage.objects
for insert to authenticated
with check (bucket_id = 'item-photos' and public.is_admin());

create policy item_photos_admin_update on storage.objects
for update to authenticated
using (bucket_id = 'item-photos' and public.is_admin())
with check (bucket_id = 'item-photos' and public.is_admin());

create policy item_photos_admin_delete on storage.objects
for delete to authenticated
using (bucket_id = 'item-photos' and public.is_admin());
