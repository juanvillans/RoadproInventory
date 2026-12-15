import { Loader2, ShieldAlert, Users } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useProfiles, useUpdateRole } from "@/hooks/use-users";
import { ROLE_LABELS, ROLE_OPTIONS } from "@/lib/roles";
import type { UserRole } from "@/types/app";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

function initials(name: string | null, email: string | null) {
  const source = name?.trim() || email?.split("@")[0] || "?";
  const parts = source.split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase();
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("es", {
    year: "numeric",
    month: "short",
    day: "2-digit",
  });
}

export default function UsersPage() {
  const { user } = useAuth();
  const { data: profiles, isLoading, error } = useProfiles();
  const updateRole = useUpdateRole();

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Users className="size-6 text-muted-foreground" />
        <div>
          <h1 className="text-xl font-semibold">Usuarios</h1>
          <p className="text-sm text-muted-foreground">
            Administra quién puede entrar y con qué rol.
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Cuentas registradas</CardTitle>
          <CardDescription>
            Solo los administradores pueden cambiar roles.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error ? (
            <Alert variant="destructive">
              <ShieldAlert />
              <AlertTitle>No se pudieron cargar los usuarios</AlertTitle>
              <AlertDescription>{error.message}</AlertDescription>
            </Alert>
          ) : isLoading ? (
            <div className="flex items-center justify-center py-10">
              <Loader2 className="size-6 animate-spin text-muted-foreground" />
            </div>
          ) : !profiles || profiles.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No hay usuarios registrados.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Usuario</TableHead>
                  <TableHead>Correo</TableHead>
                  <TableHead>Rol</TableHead>
                  <TableHead>Alta</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {profiles.map((profile) => {
                  const isSelf = profile.id === user?.id;
                  return (
                    <TableRow key={profile.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar>
                            <AvatarFallback>
                              {initials(profile.full_name, profile.email)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex items-center gap-2">
                            <span className="font-medium">
                              {profile.full_name || "Sin nombre"}
                            </span>
                            {isSelf ? (
                              <Badge variant="secondary">Tú</Badge>
                            ) : null}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {profile.email}
                      </TableCell>
                      <TableCell>
                        {isSelf ? (
                          <Badge>{ROLE_LABELS[profile.role]}</Badge>
                        ) : (
                          <Select
                            value={profile.role}
                            disabled={updateRole.isPending}
                            onValueChange={(value) =>
                              updateRole.mutate({
                                id: profile.id,
                                role: value as UserRole,
                              })
                            }
                          >
                            <SelectTrigger className="w-[170px]">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {ROLE_OPTIONS.map((role) => (
                                <SelectItem key={role} value={role}>
                                  {ROLE_LABELS[role]}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatDate(profile.created_at)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
