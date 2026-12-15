-- InventoryRoadPro - Galería de imágenes por item
alter table public.items
  add column if not exists photo_paths text[] not null default '{}';
