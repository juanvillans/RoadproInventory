import type { UserRole } from "@/types/app";

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Administrador",
  salidas: "Solo salidas",
  lectura: "Solo lectura",
};

export const ROLE_OPTIONS: UserRole[] = ["admin", "salidas", "lectura"];
