import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/auth-context";
import { LoginPage } from "@/features/auth/LoginPage";
import { supabase } from "@/lib/supabase";

function Home() {
  const { profile, loading, signedIn } = useAuth();
  if (loading) return <p className="p-6 text-sm">Loading…</p>;
  if (!signedIn) return <Navigate to="/login" replace />;

  return (
    <main className="space-y-3 p-6">
      <p className="text-sm">
        {profile?.role
          ? `${profile.full_name} (${profile.role.replace("_", " ")})`
          : "No role is available for this account. Contact your administrator."}
      </p>
      <Button variant="outline" onClick={() => supabase.auth.signOut()}>Sign out</Button>
    </main>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<Home />} />
      </Routes>
    </BrowserRouter>
  );
}