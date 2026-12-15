import type { ItemCondition, TirePosition } from "@/types/app";

export interface TirePriceDefaults {
  price: number;
  maxDiscount: number;
}

interface Rule {
  size: string;
  position: TirePosition;
  condition: ItemCondition;
  brand?: string;
  price: number;
  maxDiscount: number;
}

/**
 * Valores por defecto (USD) tomados de la hoja "INVENTARIO RP".
 * El usuario puede cambiarlos en el formulario.
 */
const RULES: Rule[] = [
  // 295/75R22.5 - Nuevo
  { size: "295/75R22.5", position: "steer", condition: "nuevo", price: 450, maxDiscount: 400 },
  { size: "295/75R22.5", position: "steer", condition: "nuevo", brand: "FIRESTONE", price: 650, maxDiscount: 600 },
  { size: "295/75R22.5", position: "drive", condition: "nuevo", price: 450, maxDiscount: 400 },
  { size: "295/75R22.5", position: "ap", condition: "nuevo", price: 450, maxDiscount: 400 },
  // 295/75R22.5 - Usado
  { size: "295/75R22.5", position: "drive", condition: "usado", price: 300, maxDiscount: 200 },
  { size: "295/75R22.5", position: "ap", condition: "usado", price: 300, maxDiscount: 200 },

  // 11R22.5 - Nuevo
  { size: "11R22.5", position: "steer", condition: "nuevo", price: 450, maxDiscount: 385 },
  { size: "11R22.5", position: "drive", condition: "nuevo", price: 450, maxDiscount: 350 },
  { size: "11R22.5", position: "ap", condition: "nuevo", price: 450, maxDiscount: 350 },
  // 11R22.5 - Usado
  { size: "11R22.5", position: "drive", condition: "usado", price: 300, maxDiscount: 230 },
  { size: "11R22.5", position: "ap", condition: "usado", price: 300, maxDiscount: 230 },

  // Otras medidas (All Position) - Nuevo
  { size: "275/70R22.5", position: "ap", condition: "nuevo", price: 500, maxDiscount: 350 },
  { size: "255/70R22.5", position: "ap", condition: "nuevo", price: 500, maxDiscount: 330 },
  { size: "285/75R24.5", position: "ap", condition: "nuevo", price: 500, maxDiscount: 480 },
  { size: "11R24.5", position: "ap", condition: "nuevo", price: 500, maxDiscount: 450 },
];

export function getTirePriceDefaults(input: {
  sizeLabel: string | undefined;
  position: TirePosition;
  condition: ItemCondition;
  brand?: string;
}): TirePriceDefaults | undefined {
  if (!input.sizeLabel) return undefined;

  const size = input.sizeLabel.trim().toUpperCase();
  const brand = input.brand?.trim().toUpperCase() ?? "";

  const matches = RULES.filter(
    (rule) =>
      rule.size === size &&
      rule.position === input.position &&
      rule.condition === input.condition,
  );
  if (matches.length === 0) return undefined;

  if (brand) {
    const brandMatch = matches.find(
      (rule) => rule.brand && rule.brand.toUpperCase() === brand,
    );
    if (brandMatch) {
      return { price: brandMatch.price, maxDiscount: brandMatch.maxDiscount };
    }
  }

  const generic = matches.find((rule) => !rule.brand);
  return generic
    ? { price: generic.price, maxDiscount: generic.maxDiscount }
    : undefined;
}
