import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import AppLayout from "@/components/layout/app-layout";
import { AdminRoute, ProtectedRoute } from "@/components/protected-route";
import CreateRimPage from "@/pages/create-rim-page";
import CreateTirePage from "@/pages/create-tire-page";
import HomePage from "@/pages/home-page";
import LoginPage from "@/pages/login-page";
import UsersPage from "@/pages/users-page";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route index element={<HomePage />} />
            <Route element={<AdminRoute />}>
              <Route path="cauchos/nuevo" element={<CreateTirePage />} />
              <Route path="rines/nuevo" element={<CreateRimPage />} />
              <Route path="usuarios" element={<UsersPage />} />
            </Route>
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
