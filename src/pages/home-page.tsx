import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ChevronDown,
  Circle,
  CircleDot,
  Disc,
  ImageOff,
  Loader2,
  Minus,
  MoreVertical,
  Package,
  Pencil,
  Plus,
  Search,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import {
  RIM_MATERIALS,
  TIRE_POSITIONS,
  useInventorySummary,
  type InventoryItemSummary,
  type InventorySummary,
} from "@/hooks/use-inventory-summary";
import type { RimMaterial, TirePosition } from "@/types/app";
import { cn } from "@/lib/utils";
import {
  getAllowedPositionsForSize,
  isLightTruckSize,
  isNonPositionalTireSize,
  isSpecialTrailerSize,
} from "@/lib/tire-positions";
import { useOtherGroups, type OtherGroup } from "@/hooks/use-other-groups";
import {
  getSearchTokens,
  matchesSearchTokens,
} from "@/lib/search";
import { EditItemModal } from "@/components/edit-item-modal";
import { EntryModal } from "@/components/entry-modal";
import { OtherUnitModal } from "@/components/other-unit-modal";
import { SalidaModal } from "@/components/salida-modal";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

const POSITION_LABELS: Record<TirePosition, string> = {
  steer: "Steer",
  drive: "Drive",
  trailer: "Trailer",
  ap: "AP",
};

const MATERIAL_LABELS: Record<RimMaterial, string> = {
  hierro: "Hierro",
  aluminio: "Aluminio",
};

type PhotoTarget = { urls: string[]; title: string };

function breakdownCountClass(value: number, kind: "nuevo" | "usado") {
  if (value === 0) return "text-muted-foreground/40";
  return kind === "nuevo" ? "text-emerald-600" : "text-amber-600";
}

function ConditionCounts({ nuevo, usado }: { nuevo: number; usado: number }) {
  return (
    <span className="flex items-center gap-1.5 text-xs whitespace-nowrap">
      <span className="text-muted-foreground">N:</span>
      <span
        className={cn(
          "font-medium tabular-nums",
          breakdownCountClass(nuevo, "nuevo"),
        )}
      >
        {nuevo}
      </span>
      <span className="text-muted-foreground">|</span>
      <span className="text-muted-foreground">U:</span>
      <span
        className={cn(
          "font-medium tabular-nums",
          breakdownCountClass(usado, "usado"),
        )}
      >
        {usado}
      </span>
    </span>
  );
}

function CategoryGroup({
  title,
  counts,
  items,
  onOpenPhoto,
  onAddStock,
  onEdit,
  onSalida,
}: {
  title: string;
  counts: { nuevo: number; usado: number };
  items: InventoryItemSummary[];
  onOpenPhoto: (target: PhotoTarget) => void;
  onAddStock: (item: InventoryItemSummary) => void;
  onEdit: (item: InventoryItemSummary) => void;
  onSalida: (item: InventoryItemSummary) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => setOpen((previous) => !previous)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 rounded-md border bg-muted/30 px-3 py-1.5 text-left text-sm transition-colors hover:bg-muted/60"
      >
        <ChevronDown
          className={cn(
            "size-4 shrink-0 text-muted-foreground transition-transform",
            open && "rotate-180",
          )}
        />
        <span className="font-medium text-foreground/80">{title}</span>
        <ConditionCounts nuevo={counts.nuevo} usado={counts.usado} />
      </button>
      {open && items.length > 0 ? (
        <div className="space-y-2 sm:pl-4">
          {items.map((item) => (
            <ItemRow
              key={item.id}
              item={item}
              onOpenPhoto={onOpenPhoto}
              onAddStock={onAddStock}
              onEdit={onEdit}
              onSalida={onSalida}
            />
          ))}
        </div>
      ) : open ? (
        <p className="px-1 text-xs text-muted-foreground">Sin registros.</p>
      ) : null}
    </div>
  );
}

function ItemRow({
  item,
  onOpenPhoto,
  onAddStock,
  onEdit,
  onSalida,
}: {
  item: InventoryItemSummary;
  onOpenPhoto: (target: PhotoTarget) => void;
  onAddStock: (item: InventoryItemSummary) => void;
  onEdit: (item: InventoryItemSummary) => void;
  onSalida: (item: InventoryItemSummary) => void;
}) {
  const { role } = useAuth();
  const isAdmin = role === "admin";
  const canSalida = role === "admin" || role === "salidas";
  const title =
    item.category === "rin"
      ? typeof item.holes === "number"
        ? `${item.holes} huecos`
        : "Rin"
      : item.category === "otro"
        ? item.brand || "Sin texto"
        : item.brand || "Sin marca";
  const photoUrls = item.photoUrls;
  const photoUrl = photoUrls[0];

  return (
    <div className="flex items-center gap-3 rounded-lg border px-3 py-2">
      {photoUrl ? (
        <button
          type="button"
          onClick={() => onOpenPhoto({ urls: photoUrls, title })}
          className="shrink-0 cursor-zoom-in overflow-hidden rounded-md border transition-transform hover:scale-105"
          aria-label={`Ver foto de ${title}`}
          title="Click para ampliar"
        >
          <img
            src={photoUrl}
            alt={title}
            loading="lazy"
            className="size-14 object-cover"
          />
        </button>
      ) : (
        <div className="flex size-14 shrink-0 items-center justify-center rounded-md border bg-muted/40 text-muted-foreground">
          <ImageOff className="size-5" />
        </div>
      )}

      <div className="min-w-0 flex-1">
        <div className="truncate font-medium">{title}</div>
        {item.category !== "otro" ? (
          <div className="truncate text-xs text-muted-foreground">
            <span
              className={
                item.condition === "nuevo"
                  ? "text-green-600"
                  : "text-orange-600"
              }
            >
              {item.condition === "nuevo" ? "Nuevo" : "Usado"}
            </span>
          </div>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <span className="text-sm font-medium tabular-nums">
          {usd.format(item.price)}
        </span>
        <Badge
          variant={item.stock > 0 ? "secondary" : "outline"}
          className="tabular-nums"
        >
          ×{item.stock}
        </Badge>
        <div className="hidden items-center gap-2 sm:flex">
          {isAdmin ? (
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              onClick={() => onEdit(item)}
              aria-label={`Editar ${title}`}
              title="Editar"
            >
              <Pencil />
            </Button>
          ) : null}
          {canSalida ? (
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              onClick={() => onSalida(item)}
              aria-label={`Registrar salida de ${title}`}
              title="Salida"
            >
              <Minus />
            </Button>
          ) : null}
          {isAdmin ? (
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              onClick={() => onAddStock(item)}
              aria-label={`Aumentar cantidad de ${title}`}
              title="Aumentar cantidad (entrada)"
            >
              <Plus />
            </Button>
          ) : null}
        </div>
        {isAdmin || canSalida ? (
          <div className="sm:hidden">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  aria-label={`Acciones de ${title}`}
                >
                  <MoreVertical />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {isAdmin ? (
                  <DropdownMenuItem onSelect={() => onEdit(item)}>
                    <Pencil />
                    Editar
                  </DropdownMenuItem>
                ) : null}
                {canSalida ? (
                  <DropdownMenuItem onSelect={() => onSalida(item)}>
                    <Minus />
                    Salida
                  </DropdownMenuItem>
                ) : null}
                {isAdmin ? (
                  <DropdownMenuItem onSelect={() => onAddStock(item)}>
                    <Plus />
                    Entrada
                  </DropdownMenuItem>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <Card>
      <CardContent className="py-8 text-center text-sm text-muted-foreground">
        {text}
      </CardContent>
    </Card>
  );
}

function SizeGroupCard({
  label,
  total,
  children,
}: {
  label: string;
  total: number;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Card className="gap-0 py-0">
      <button
        type="button"
        onClick={() => setOpen((previous) => !previous)}
        aria-expanded={open}
        className="flex w-full cursor-pointer items-center justify-between gap-3 px-(--card-spacing) py-4 text-left transition-colors hover:bg-muted/60"
      >
        <div className="flex items-center gap-2">
          <ChevronDown
            className={cn(
              "size-4 shrink-0 text-muted-foreground transition-transform",
              open && "rotate-180",
            )}
          />
          <CardTitle className="text-base">{label}</CardTitle>
        </div>
        <Badge variant="secondary" className="text-sm tabular-nums">
          Total: {total}
        </Badge>
      </button>
      {open ? (
        <CardContent className="space-y-2 px-(--card-spacing) pb-4">
          {children}
        </CardContent>
      ) : null}
    </Card>
  );
}

function TireGroups({
  groups,
  onOpenPhoto,
  onAddStock,
  onEdit,
  onSalida,
}: {
  groups: InventorySummary["tires"];
  onOpenPhoto: (target: PhotoTarget) => void;
  onAddStock: (item: InventoryItemSummary) => void;
  onEdit: (item: InventoryItemSummary) => void;
  onSalida: (item: InventoryItemSummary) => void;
}) {
  if (groups.length === 0) {
    return <EmptyState text="Sin cauchos registrados." />;
  }

  return (
    <div className="space-y-2">
      {groups.map((group) => {
        const nonPositional = isNonPositionalTireSize(group.label);
        const counts = { nuevo: 0, usado: 0 };
        for (const item of group.items) {
          counts[item.condition] += item.stock;
        }

        const groupTitle = isSpecialTrailerSize(group.label)
          ? "Trailer"
          : isLightTruckSize(group.label)
            ? "Light Truck"
            : "All Position";

        const allowedPositions = getAllowedPositionsForSize(group.label);
        const positionsWithItems = new Set(
          group.items
            .map((item) => item.position)
            .filter((position): position is TirePosition => Boolean(position)),
        );
        const positionsToShow = TIRE_POSITIONS.filter(
          (position) =>
            !allowedPositions ||
            allowedPositions.includes(position) ||
            positionsWithItems.has(position),
        );
        const visibleItems = group.items.filter((item) => item.stock > 0);

        return (
          <SizeGroupCard
            key={group.sizeId}
            label={group.label}
            total={group.total}
          >
            {nonPositional ? (
              <div className="space-y-2">
                <div className="flex items-center gap-3 rounded-md border bg-muted/30 px-3 py-1.5 text-sm">
                  <span className="font-medium text-foreground/80">
                    {groupTitle}
                  </span>
                  <ConditionCounts nuevo={counts.nuevo} usado={counts.usado} />
                </div>
                {visibleItems.length > 0 ? (
                  <div className="space-y-2 sm:pl-4">
                    {visibleItems.map((item) => (
                      <ItemRow
                        key={item.id}
                        item={item}
                        onOpenPhoto={onOpenPhoto}
                        onAddStock={onAddStock}
                        onEdit={onEdit}
                        onSalida={onSalida}
                      />
                    ))}
                  </div>
                ) : (
                  <p className="px-1 text-xs text-muted-foreground">
                    Sin registros.
                  </p>
                )}
              </div>
            ) : (
              <>
                <h4 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  Posición
                </h4>
                <div className="space-y-3">
                  {positionsToShow.map((position) => (
                    <CategoryGroup
                      key={position}
                      title={POSITION_LABELS[position]}
                      counts={group.positionConditions[position]}
                      items={visibleItems.filter(
                        (item) => item.position === position,
                      )}
                      onOpenPhoto={onOpenPhoto}
                      onAddStock={onAddStock}
                      onEdit={onEdit}
                      onSalida={onSalida}
                    />
                  ))}
                </div>
              </>
            )}
          </SizeGroupCard>
        );
      })}
    </div>
  );
}

function RimGroups({
  groups,
  onOpenPhoto,
  onAddStock,
  onEdit,
  onSalida,
}: {
  groups: InventorySummary["rims"];
  onOpenPhoto: (target: PhotoTarget) => void;
  onAddStock: (item: InventoryItemSummary) => void;
  onEdit: (item: InventoryItemSummary) => void;
  onSalida: (item: InventoryItemSummary) => void;
}) {
  if (groups.length === 0) {
    return <EmptyState text="Sin rines registrados." />;
  }

  return (
    <div className="space-y-2">
      {groups.map((group) => (
        <SizeGroupCard
          key={group.sizeId}
          label={group.label}
          total={group.total}
        >
          <h4 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Material
          </h4>
          <div className="space-y-3">
            {RIM_MATERIALS.map((material) => (
              <CategoryGroup
                key={material}
                title={MATERIAL_LABELS[material]}
                counts={group.materialConditions[material]}
                items={group.items.filter(
                  (item) => item.material === material && item.stock > 0,
                )}
                onOpenPhoto={onOpenPhoto}
                onAddStock={onAddStock}
                onEdit={onEdit}
                onSalida={onSalida}
              />
            ))}
          </div>
        </SizeGroupCard>
      ))}
    </div>
  );
}

function OtherGroupCard({
  group,
  onOpenPhoto,
  onAddStock,
  onEdit,
  onSalida,
  onAddUnit,
}: {
  group: OtherGroup;
  onOpenPhoto: (target: PhotoTarget) => void;
  onAddStock: (item: InventoryItemSummary) => void;
  onEdit: (item: InventoryItemSummary) => void;
  onSalida: (item: InventoryItemSummary) => void;
  onAddUnit: (group: OtherGroup) => void;
}) {
  const { role } = useAuth();
  const isAdmin = role === "admin";
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => setOpen((previous) => !previous)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 rounded-md border bg-muted/30 px-3 py-1.5 text-left text-sm transition-colors hover:bg-muted/60"
      >
        <ChevronDown
          className={cn(
            "size-4 shrink-0 text-muted-foreground transition-transform",
            open && "rotate-180",
          )}
        />
        <span className="font-medium text-foreground/80">{group.name}</span>
        <span
          className={cn(
            "font-semibold tabular-nums",
            group.total === 0 ? "text-muted-foreground/40" : "text-foreground",
          )}
        >
          {group.total}
        </span>
      </button>
      {open ? (
        <div className="space-y-2 sm:pl-4">
          {group.items.length > 0 ? (
            group.items.map((item) => (
              <ItemRow
                key={item.id}
                item={item}
                onOpenPhoto={onOpenPhoto}
                onAddStock={onAddStock}
                onEdit={onEdit}
                onSalida={onSalida}
              />
            ))
          ) : (
            <p className="px-1 text-xs text-muted-foreground">
              Sin registros.
            </p>
          )}
          {isAdmin ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onAddUnit(group)}
            >
              <Plus />
              Agregar unidad
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function OtherGroups({
  groups,
  onOpenPhoto,
  onAddStock,
  onEdit,
  onSalida,
  onAddUnit,
}: {
  groups: OtherGroup[];
  onOpenPhoto: (target: PhotoTarget) => void;
  onAddStock: (item: InventoryItemSummary) => void;
  onEdit: (item: InventoryItemSummary) => void;
  onSalida: (item: InventoryItemSummary) => void;
  onAddUnit: (group: OtherGroup) => void;
}) {
  if (groups.length === 0) {
    return <EmptyState text="Sin registros." />;
  }

  return (
    <div className="space-y-2">
      {groups.map((group) => (
        <OtherGroupCard
          key={group.id}
          group={group}
          onOpenPhoto={onOpenPhoto}
          onAddStock={onAddStock}
          onEdit={onEdit}
          onSalida={onSalida}
          onAddUnit={onAddUnit}
        />
      ))}
    </div>
  );
}

export default function HomePage() {
  const { role } = useAuth();
  const isAdmin = role === "admin";
  const { data, isLoading, error } = useInventorySummary();
  const { data: otherGroups = [] } = useOtherGroups();
  const [photo, setPhoto] = useState<PhotoTarget | null>(null);
  const [entryItem, setEntryItem] = useState<InventoryItemSummary | null>(null);
  const [editItem, setEditItem] = useState<InventoryItemSummary | null>(null);
  const [salidaItem, setSalidaItem] = useState<InventoryItemSummary | null>(
    null,
  );
  const [sizeQuery, setSizeQuery] = useState("");
  const [tiresOpen, setTiresOpen] = useState(false);
  const [rimsOpen, setRimsOpen] = useState(false);
  const [hubsOpen, setHubsOpen] = useState(false);
  const [otrosOpen, setOtrosOpen] = useState(false);
  const [otrosQuery, setOtrosQuery] = useState("");
  const [otherUnitGroup, setOtherUnitGroup] = useState<OtherGroup | null>(null);

  function handleOpenPhoto(target: PhotoTarget) {
    setPhoto(target);
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertTriangle />
        <AlertTitle>No se pudo cargar el inventario</AlertTitle>
        <AlertDescription>{(error as Error).message}</AlertDescription>
      </Alert>
    );
  }

  const tires = data?.tires ?? [];
  const rims = data?.rims ?? [];
  const normalizedQuery = sizeQuery.trim().toUpperCase();
  const filteredTires = normalizedQuery
    ? tires.filter((group) =>
        group.label.toUpperCase().includes(normalizedQuery),
      )
    : tires;

  const otrosTokens = getSearchTokens(otrosQuery);
  const filteredOtherGroups = otherGroups
    .map((group) => {
      if (otrosTokens.length === 0) return group;
      const groupMatches = matchesSearchTokens(group.name, otrosTokens);
      const items = groupMatches
        ? group.items
        : group.items.filter((item) =>
            matchesSearchTokens(item.brand ?? "", otrosTokens),
          );
      if (!groupMatches && items.length === 0) return null;
      const total = items.reduce((sum, item) => sum + item.stock, 0);
      return { ...group, items, total };
    })
    .filter((group): group is OtherGroup => group !== null);

  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setTiresOpen((previous) => !previous)}
              aria-expanded={tiresOpen}
              className="flex shrink-0 cursor-pointer items-center gap-2 rounded-md px-1 py-1 transition-colors hover:bg-muted/60"
            >
              <ChevronDown
                className={cn(
                  "size-4 text-muted-foreground transition-transform",
                  tiresOpen && "rotate-180",
                )}
              />
              <CircleDot className="size-5 text-muted-foreground" />
              <h1 className="text-2xl font-semibold tracking-tight">Tires</h1>
            </button>
            {tiresOpen ? (
              <div className="relative hidden w-full max-w-xs sm:block">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={sizeQuery}
                  onChange={(event) => setSizeQuery(event.target.value)}
                  placeholder="Buscar tamaño..."
                  className="pl-8"
                  aria-label="Buscar caucho por tamaño"
                />
              </div>
            ) : null}
          </div>
          {isAdmin ? (
            <Button asChild>
              <Link to="/cauchos/nuevo">
                <Plus />
                Nuevo caucho
              </Link>
            </Button>
          ) : null}
        </div>
        {tiresOpen ? (
          <div className="relative w-full sm:hidden">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={sizeQuery}
              onChange={(event) => setSizeQuery(event.target.value)}
              placeholder="Buscar tamaño..."
              className="pl-8"
              aria-label="Buscar caucho por tamaño"
            />
          </div>
        ) : null}
        {tiresOpen ? (
          <TireGroups
            groups={filteredTires}
            onOpenPhoto={handleOpenPhoto}
            onAddStock={setEntryItem}
            onEdit={setEditItem}
            onSalida={setSalidaItem}
          />
        ) : null}
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setRimsOpen((previous) => !previous)}
            aria-expanded={rimsOpen}
            className="flex cursor-pointer items-center gap-2 rounded-md px-1 py-1 transition-colors hover:bg-muted/60"
          >
            <ChevronDown
              className={cn(
                "size-4 text-muted-foreground transition-transform",
                rimsOpen && "rotate-180",
              )}
            />
            <Disc className="size-5 text-muted-foreground" />
            <h1 className="text-2xl font-semibold tracking-tight">Rims</h1>
          </button>
          {isAdmin ? (
            <Button asChild>
              <Link to="/rines/nuevo">
                <Plus />
                Nuevo rin
              </Link>
            </Button>
          ) : null}
        </div>
        {rimsOpen ? (
          <RimGroups
            groups={rims}
            onOpenPhoto={handleOpenPhoto}
            onAddStock={setEntryItem}
            onEdit={setEditItem}
            onSalida={setSalidaItem}
          />
        ) : null}
      </section>

      <section className="space-y-4">
        <button
          type="button"
          onClick={() => setHubsOpen((previous) => !previous)}
          aria-expanded={hubsOpen}
          className="flex cursor-pointer items-center gap-2 rounded-md px-1 py-1 transition-colors hover:bg-muted/60"
        >
          <ChevronDown
            className={cn(
              "size-4 text-muted-foreground transition-transform",
              hubsOpen && "rotate-180",
            )}
          />
          <Circle className="size-5 text-muted-foreground" />
          <h1 className="text-2xl font-semibold tracking-tight">Hubs</h1>
        </button>
        {hubsOpen ? (
          <p className="px-1 text-sm text-muted-foreground">Sin registros.</p>
        ) : null}
      </section>

      <section className="space-y-4">
        <div className="flex flex-1 items-center gap-3">
          <button
            type="button"
            onClick={() => setOtrosOpen((previous) => !previous)}
            aria-expanded={otrosOpen}
            className="flex shrink-0 cursor-pointer items-center gap-2 rounded-md px-1 py-1 transition-colors hover:bg-muted/60"
          >
            <ChevronDown
              className={cn(
                "size-4 text-muted-foreground transition-transform",
                otrosOpen && "rotate-180",
              )}
            />
            <Package className="size-5 text-muted-foreground" />
            <h1 className="text-2xl font-semibold tracking-tight">Otros</h1>
          </button>
          {otrosOpen ? (
            <div className="relative hidden w-full max-w-xs sm:block">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={otrosQuery}
                onChange={(event) => setOtrosQuery(event.target.value)}
                placeholder="Buscar en Otros..."
                className="pl-8"
                aria-label="Buscar en Otros"
              />
            </div>
          ) : null}
        </div>
        {otrosOpen ? (
          <div className="relative w-full sm:hidden">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={otrosQuery}
              onChange={(event) => setOtrosQuery(event.target.value)}
              placeholder="Buscar en Otros..."
              className="pl-8"
              aria-label="Buscar en Otros"
            />
          </div>
        ) : null}
        {otrosOpen ? (
          <OtherGroups
            groups={filteredOtherGroups}
            onOpenPhoto={handleOpenPhoto}
            onAddStock={setEntryItem}
            onEdit={setEditItem}
            onSalida={setSalidaItem}
            onAddUnit={setOtherUnitGroup}
          />
        ) : null}
      </section>

      <Dialog
        open={photo !== null}
        onOpenChange={(open) => {
          if (!open) setPhoto(null);
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{photo?.title ?? ""}</DialogTitle>
            <DialogDescription className="sr-only">
              Vista ampliada de la foto
            </DialogDescription>
          </DialogHeader>
          {photo ? (
            <div className="space-y-3">
              {photo.urls.map((url, index) => (
                <img
                  key={`${url}-${index}`}
                  src={url}
                  alt={`${photo.title} ${index + 1}`}
                  className="mx-auto max-h-[75vh] w-full rounded-md object-contain"
                />
              ))}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <EntryModal
        item={entryItem}
        open={entryItem !== null}
        onOpenChange={(open) => {
          if (!open) setEntryItem(null);
        }}
      />

      <EditItemModal
        item={editItem}
        open={editItem !== null}
        onOpenChange={(open) => {
          if (!open) setEditItem(null);
        }}
      />

      <SalidaModal
        item={salidaItem}
        open={salidaItem !== null}
        onOpenChange={(open) => {
          if (!open) setSalidaItem(null);
        }}
      />

      <OtherUnitModal
        group={otherUnitGroup}
        open={otherUnitGroup !== null}
        onOpenChange={(open) => {
          if (!open) setOtherUnitGroup(null);
        }}
      />
    </div>
  );
}
