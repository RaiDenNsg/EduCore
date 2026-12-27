import { LogOut } from "lucide-react";
import { Navigate, NavLink, Outlet } from "react-router";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/auth-context";
import { supabase } from "@/lib/supabase";
import { pages } from "@/pages";

export function AppShell() {
  const { profile, loading, signedIn } = useAuth();
  if (loading) return <p className="p-6 text-sm">Loading…</p>;
  if (!signedIn) return <Navigate to="/login" replace />;

  const role = profile?.role;
  const signOut = () => supabase.auth.signOut();

  if (!role) {
    return (
      <main className="space-y-3 p-6 text-sm">
        <p>No role is available for this account. Contact your administrator.</p>
        <Button variant="outline" onClick={signOut}>Sign out</Button>
      </main>
    );
  }

  return (
    <div className="min-h-svh md:grid md:grid-cols-[13rem_1fr] print:block">
      <aside className="flex flex-col gap-3 bg-primary p-3 text-primary-foreground md:sticky md:top-0 md:h-svh print:hidden">
        <p className="px-2 text-base font-semibold">EduCore</p>
        <nav className="flex gap-1 overflow-x-auto md:flex-col">
          {pages.filter((p) => !p.roles || p.roles.includes(role)).map(({ path, label, icon: Icon }) => (
            <NavLink key={path} to={path} end
              className={({ isActive }) =>
                `flex items-center gap-2 rounded-md px-2 py-1.5 text-sm ${isActive ? "bg-white/15" : "text-white/70 hover:bg-white/10"}`}>
              <Icon className="size-4" /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-white/15 pt-3 md:mt-auto">
          <p className="truncate px-2 text-sm">{profile.full_name}</p>
          <p className="px-2 text-xs capitalize text-white/60">{role.replace("_", " ")}</p>
          <button onClick={signOut} className="mt-2 flex items-center gap-2 px-2 text-sm text-white/70 hover:text-white">
            <LogOut className="size-4" /> Sign out
          </button>
        </div>
      </aside>
      <main className="min-w-0 p-4 md:p-6"><Outlet /></main>
    </div>
  );
}