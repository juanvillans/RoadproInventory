import { Navigate, Outlet } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

function LoadingScreen() {
  return (
    <div className="flex min-h-svh items-center justify-center bg-background">
      <Loader2 className="size-6 animate-spin text-muted-foreground" />
    </div>
  );
}

export function ProtectedRoute() {
  const { session, loading } = useAuth();

  if (loading) return <LoadingScreen />;
  if (!session) return <Navigate to="/login" replace />;

  return <Outlet />;
}

export function AdminRoute() {
  const { role, loading } = useAuth();

  if (loading || role === null) return <LoadingScreen />;
  if (role !== "admin") return <Navigate to="/" replace />;

  return <Outlet />;
}
