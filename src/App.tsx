import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/features/auth/auth-context";
import { LoginPage } from "@/features/auth/LoginPage";
import { pages } from "@/pages";

export default function App() {
  const role = useAuth().profile?.role;

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<AppShell />}>
          {pages.map(({ path, roles, element }) => (
            <Route key={path} path={path}
              element={!roles || (role && roles.includes(role)) ? element : <Navigate to="/" replace />} />
          ))}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}