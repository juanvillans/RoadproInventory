# InventoryRoadPro

Sistema de inventario de repuestos (cauchos y rines) para empresa roadside.
Backend: **Supabase** (Postgres + Auth + Storage + RLS). Frontend: **React + Vite +
TypeScript + Tailwind + shadcn/ui** (por ahora, login y módulo de usuarios).

Precios en **USD**. Roles: `admin`, `salidas` (solo salidas), `lectura`.

## Modelo de datos

Dos niveles para soportar "foto por pieza usada" y a la vez "contar cuántos hay":

- **`items`** = variante / SKU (lo que se busca y cuenta): categoría, marca, precio,
  `min_stock`, y `track_units`.
  - `track_units = false` → stock = `quantity` (nuevos / granel, con foto representativa).
  - `track_units = true` → stock = número de `units` disponibles (usados, foto por pieza).
- **`tire_details`** (1:1) → tamaño, posición (`steer/drive/trailer/ap`), condición.
  - Regla: los `steer` siempre son `nuevo`.
- **`rim_details`** (1:1) → tamaño, material (`hierro/aluminio`), huecos, condición.
- **`units`** → pieza física individual (foto propia, serie opcional, estado).
- **`stock_movements`** → kardex (entrada/salida). Un trigger ajusta el stock.
- **`item_stock`** (vista) → stock calculado por item.
- **`low_stock_items`** (vista) → items con `stock <= min_stock`.

## Estructura

```
supabase/
  config.jsonc
  seed.sql
  migrations/
    0001_schema.sql    # enums, tablas, triggers, vistas
    0002_rls.sql       # RLS + funciones de rol
    0003_storage.sql   # bucket item-photos + políticas
    0004_seed.sql      # tamaños de cauchos y rines
    0005_rpc.sql       # RPCs transaccionales (create_tire, create_rim, ...)
src/
  components/          # UI (shadcn) y layout de la app
  hooks/               # use-auth, use-users
  pages/               # login, inicio, usuarios
  lib/                 # cliente de Supabase, roles
  types/               # db (generado) y app (alias de enums)
public/logo.png        # imagen de la app
.env.example
```

## Qué tienes que hacer

### 1. Crear el proyecto en Supabase
1. Entra a https://supabase.com/dashboard y crea un proyecto (plan gratis).
2. Espera a que termine de aprovisionar.
3. Ve a **Project Settings → API Keys** y copia:
   - `Project URL`
   - `Publishable key` (`sb_publishable_...`)
   - Nota: en la pestaña **Legacy API keys** sigue disponible la `anon` key antigua,
     que también funciona mientras dure la transición.

### 2. Configurar variables de entorno
```powershell
Copy-Item .env.example .env
```
Edita `.env` y pega tus valores:
```
VITE_SUPABASE_URL=https://TU_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_XXXXXXXX
```

### 3. Instalar dependencias
```powershell
npm install
```

### 4. Vincular el proyecto y subir el esquema
Necesitas el **project-ref** (el subdominio de la URL) y la **contraseña de la base**
(la definiste al crear el proyecto).
```powershell
npx supabase login
npx supabase link --project-ref TU_PROJECT_REF
npx supabase db push --remote
```
`--remote` es obligatorio para apuntar al proyecto vinculado (sin él, la CLI v3
usa el stack local). Antes de aplicar a la nube pide confirmación (por defecto
**No**); usa `--yes` para omitirla:
```powershell
npx supabase db push --remote --yes
```
Esto crea enums, tablas, triggers, vistas, políticas RLS, el bucket `item-photos`
y carga los tamaños de cauchos y rines.

> Si `db push` te pide la contraseña de la base de datos, ingrésala.
>
> ¿Ya habías aplicado las migraciones antes de la `0005_rpc.sql`? Vuelve a ejecutar
> `npx supabase db push --remote` y luego `npm run gen:types` para actualizar los tipos.

### 5. Crear tu primer usuario admin
1. En el dashboard: **Authentication → Users → Add user**.
   - Email y contraseña, y marca **Auto Confirm User**.
2. El trigger crea automáticamente su fila en `profiles` con rol `lectura`.
3. Promuévelo a admin en **SQL Editor**:
```sql
update public.profiles set role = 'admin' where email = 'tu-correo@dominio.com';
```
A partir de ahí, el admin puede cambiar el rol de los demás usuarios.
Roles posibles: `admin`, `salidas`, `lectura`.

### 6. (Opcional) Imagen por defecto para cauchos nuevos
El bucket es privado. Sube una imagen representativa, por ejemplo
`defaults/caucho.png`, desde **Storage → item-photos**, y usa esa ruta como
`items.photo_path` en las variantes nuevas.

### 7. Regenerar tipos (cuando cambies el esquema)
```powershell
npm run gen:types
```

## Frontend (login + usuarios)

```powershell
npm run dev      # desarrollo en http://localhost:5173
npm run build    # build de producción en dist/
```

- `/login` — inicio de sesión con Supabase Auth.
- `/usuarios` — solo `admin`: lista de perfiles y cambio de rol.
- `/cauchos/nuevo` — solo `admin`: crear caucho con cantidad inicial y varias imágenes.
- Botón **+** en cada item de la lista (solo `admin`): modal para aumentar la cantidad (entrada).
- El logo de la app es `public/logo.png` y el tema es de fondo blanco.
- Los tipos de `src/types/app.ts` se derivan de `src/types/db.ts`, así que
  `npm run gen:types` no rompe la app.

## Notas de seguridad (RLS)
| Acción | admin | salidas | lectura |
|---|---|---|---|
| Ver todo | ✅ | ✅ | ✅ |
| Crear/editar items y units | ✅ | ❌ | ❌ |
| Registrar entrada | ✅ | ❌ | ❌ |
| Registrar salida / marcar unit vendido | ✅ | ✅ | ❌ |
| Editar/borrar movimientos | ✅ | ❌ | ❌ |
| Cambiar roles | ✅ | ❌ | ❌ |
| Subir/borrar fotos | ✅ | ❌ | ❌ |

## Cómo se registra stock
- **Nuevo (track_units = false):** insertas en `stock_movements`
  (`movement_type`, `quantity`); el trigger suma/resta a `items.quantity`.
- **Usado (track_units = true):** creas/retiras filas en `units`
  (`status = 'disponible' | 'vendido' | 'baja'`); el movimiento queda como bitácora.
  El stock se calcula contando unidades disponibles.
