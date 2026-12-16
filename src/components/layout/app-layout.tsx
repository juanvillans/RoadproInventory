import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { LogOut, Users } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { ROLE_LABELS } from "@/lib/roles";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

function initials(name: string | undefined, email: string | undefined) {
  const source = name?.trim() || email?.split("@")[0] || "?";
  const parts = source.split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase();
}

function navClass({ isActive }: { isActive: boolean }) {
  return cn(
    "inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors",
    isActive
      ? "bg-muted text-foreground"
      : "text-muted-foreground hover:bg-muted hover:text-foreground",
  );
}

export default function AppLayout() {
  const { user, role, signOut } = useAuth();
  const navigate = useNavigate();

  const isAdmin = role === "admin";
  const email = user?.email ?? "";
  const name =
    (user?.user_metadata?.full_name as string | undefined) || email || "Cuenta";

  async function handleSignOut() {
    await signOut();
    navigate("/login", { replace: true });
  }

  return (
    <div className="min-h-svh bg-white">
      <header className="sticky top-0 z-40 border-b bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <Link to="/" className="flex items-center gap-2">
            <span className="flex h-9 items-center rounded-md bg-black px-2">
              <img
                src="/logo.png"
                alt="InventoryRoadPro"
                className="h-6 w-auto object-contain"
              />
            </span>
            <span className="hidden font-semibold sm:inline">InventoryRoadPro</span>
          </Link>

          <nav className="flex items-center gap-1">
            <NavLink to="/" end className={navClass}>
              Inicio
            </NavLink>
            {isAdmin ? (
              <NavLink to="/usuarios" className={navClass} aria-label="Usuarios">
                <Users className="size-4" />
                <span className="hidden sm:inline">Usuarios</span>
              </NavLink>
            ) : null}
          </nav>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="gap-2 px-2">
                <Avatar className="size-7">
                  <AvatarFallback>{initials(name, email)}</AvatarFallback>
                </Avatar>
                <span className="hidden max-w-[140px] truncate text-sm sm:inline">
                  {name}
                </span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              <DropdownMenuLabel>
                <div className="flex flex-col">
                  <span className="truncate text-sm font-medium">{name}</span>
                  <span className="truncate text-xs font-normal text-muted-foreground">
                    {email}
                  </span>
                  {role ? (
                    <span className="mt-1 text-xs font-normal text-muted-foreground">
                      {ROLE_LABELS[role]}
                    </span>
                  ) : null}
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => void handleSignOut()}>
                <LogOut />
                Cerrar sesión
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
