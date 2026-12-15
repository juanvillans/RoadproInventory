import type { TirePosition } from "@/types/app";

export const ALL_TIRE_POSITIONS: TirePosition[] = [
  "steer",
  "drive",
  "trailer",
  "ap",
];

/**
 * Posiciones permitidas por tamaño (la primera es la preferida por defecto).
 * Si un tamaño no aparece aquí (y no es LT/ST/265-70R16), admite las 4 posiciones.
 */
export const SIZE_ALLOWED_POSITIONS: Record<string, TirePosition[]> = {
  // Una sola posición: All Position
  "275/70R22.5": ["ap"],
  "255/70R22.5": ["ap"],
  "285/75R24.5": ["ap"],
  "11R24.5": ["ap"],

  // Camiones medianos / remolques
  "215/75R17.5": ["trailer", "ap"],
  "235/75R17.5": ["trailer", "ap"],
  "245/70R17.5": ["trailer", "ap"],
  "225/70R19.5": ["ap", "steer", "drive"],
  "245/70R19.5": ["ap", "steer", "drive"],
};

const NON_POSITIONAL_SIZES = new Set(["265/70R16"]);

export function normalizeSizeLabel(label: string | undefined): string {
  return (label ?? "").trim().toUpperCase();
}

export function isLightTruckSize(label: string | undefined): boolean {
  return normalizeSizeLabel(label).startsWith("LT");
}

export function isSpecialTrailerSize(label: string | undefined): boolean {
  return normalizeSizeLabel(label).startsWith("ST");
}

export function isNonPositionalTireSize(label: string | undefined): boolean {
  const normalized = normalizeSizeLabel(label);
  return (
    normalized.startsWith("LT") ||
    normalized.startsWith("ST") ||
    NON_POSITIONAL_SIZES.has(normalized)
  );
}

export function getAllowedPositionsForSize(
  label: string | undefined,
): TirePosition[] | undefined {
  const normalized = normalizeSizeLabel(label);
  if (!normalized || isNonPositionalTireSize(normalized)) return undefined;
  return SIZE_ALLOWED_POSITIONS[normalized];
}

export function getDefaultPositionForSize(
  label: string | undefined,
): TirePosition | undefined {
  const normalized = normalizeSizeLabel(label);
  if (!normalized) return undefined;
  if (normalized.startsWith("LT")) return "ap";
  if (normalized.startsWith("ST")) return "trailer";
  if (NON_POSITIONAL_SIZES.has(normalized)) return "ap";
  const allowed = SIZE_ALLOWED_POSITIONS[normalized];
  return allowed?.[0];
}
