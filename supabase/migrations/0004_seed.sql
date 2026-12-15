-- InventoryRoadPro - Datos iniciales de catálogos

insert into public.rim_sizes (label, sort_order) values
  ('15', 1),
  ('16', 2),
  ('19.5', 3),
  ('22.5', 4)
on conflict (label) do nothing;

insert into public.tire_sizes (label, sort_order) values
  ('295/75R22.5', 1),
  ('11R22.5', 2),
  ('275/70R22.5', 3),
  ('255/70R22.5', 4),
  ('285/75R24.5', 5),
  ('11R24.5', 6),
  ('ST205/75R15', 7),
  ('ST225/75R15', 8),
  ('LT215/85R16', 9),
  ('LT225/75R16', 10),
  ('ST235/80R16', 11),
  ('ST235/85R16', 12),
  ('265/70R16', 13),
  ('215/75R17.5', 14),
  ('235/75R17.5', 15),
  ('245/70R17.5', 16),
  ('225/70R19.5', 17),
  ('245/70R19.5', 18)
on conflict (label) do nothing;
