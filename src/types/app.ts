import type { Database } from "@/types/db";

export type UserRole = Database["public"]["Enums"]["user_role"];
export type ItemCategory = Database["public"]["Enums"]["item_category"];
export type TirePosition = Database["public"]["Enums"]["tire_position"];
export type ItemCondition = Database["public"]["Enums"]["item_condition"];
export type RimMaterial = Database["public"]["Enums"]["rim_material"];
export type UnitStatus = Database["public"]["Enums"]["unit_status"];
export type MovementType = Database["public"]["Enums"]["movement_type"];

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type ItemRow = Database["public"]["Tables"]["items"]["Row"];
export type UnitRow = Database["public"]["Tables"]["units"]["Row"];
