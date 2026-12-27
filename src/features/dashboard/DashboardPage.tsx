import { useEffect, useState } from "react";
import { useAuth, type Role } from "@/features/auth/auth-context";
import { PortalPage } from "@/features/portal/PortalPage";
import { supabase } from "@/lib/supabase";

const roles: [Role, string][] = [
  ["school_admin", "Administrators"], ["teacher", "Teachers"], ["student", "Students"], ["parent", "Parents"],
];

function AccountSummary() {
  const [rows, setRows] = useState<{ role: Role | null }[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    supabase.from("profiles").select("role").then(({ data, error }) => {
      if (error) setError(error.message);
      else setRows(data as { role: Role | null }[]);
    });
  }, []);

  if (error) return <p className="text-sm text-destructive">{error}</p>;
  if (!rows) return <p className="text-sm">Loading…</p>;

  return (
    <table className="w-full max-w-md border bg-card text-sm">
      <thead className="border-b text-left text-muted-foreground">
        <tr><th className="px-3 py-2 font-medium">Account type</th><th className="px-3 py-2 text-right font-medium">Accounts</th></tr>
      </thead>
      <tbody>
        {roles.map(([role, label]) => (
          <tr key={role} className="border-b last:border-0">
            <td className="px-3 py-2">{label}</td>
            <td className="px-3 py-2 text-right tabular-nums">{rows.filter((r) => r.role === role).length}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function DashboardPage() {
  const { profile } = useAuth();
  if (profile?.role === "student" || profile?.role === "parent") return <PortalPage />;

  return (
    <div className="space-y-4">
      <h1 className="text-lg font-semibold">Dashboard</h1>
      {profile?.role === "school_admin"
        ? <AccountSummary />
        : <p className="text-sm text-muted-foreground">Welcome, {profile?.full_name}.</p>}
    </div>
  );
}