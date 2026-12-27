import { useAuth } from "@/features/auth/auth-context";
import { PortalPage } from "@/features/portal/PortalPage";
import { useReport } from "@/features/reports/report";
import { TeacherDashboard } from "./TeacherDashboard";

function AdminSummary() {
    const { data, error } = useReport();
    if (error) return <p className="text-sm text-destructive">{error}</p>;
    if (!data) return <p className="text-sm">Loading…</p>;

    const rows = [
        ["Active students", data.students],
        ["Active teachers", data.teachers],
        ["Attendance today", data.marked ? `${data.present} of ${data.marked} marked present` : "Not taken"],
        ["Students with dues", data.dues.length],
        ["Total outstanding", `Rs. ${data.dues.reduce((s, d) => s + d.due, 0).toLocaleString("en-IN")}`],
        ["Library books issued", data.booksOut],
    ];

    return (
        <dl className="max-w-md divide-y rounded-md border bg-card text-sm">
            {rows.map(([label, value]) => (
                <div key={label} className="flex justify-between px-3 py-2">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="font-medium tabular-nums">{value}</dd>
                </div>
            ))}
        </dl>
    );
}

export function DashboardPage() {
    const { profile } = useAuth();
    if (profile?.role === "student" || profile?.role === "parent") return <PortalPage />;

    return (
        <div className="space-y-4">
            <h1 className="text-lg font-semibold">Dashboard</h1>
            {profile?.role === "school_admin"
                ? <AdminSummary />
                : <TeacherDashboard />}
        </div>
    );
}