import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/features/auth/auth-context";
import { supabase } from "@/lib/supabase";
import { selectClass, StudentForm, type Option, type Student } from "./StudentForm";

const PAGE = 10;

export function StudentsPage() {
  const isAdmin = useAuth().profile?.role === "school_admin";
  const [sections, setSections] = useState<Option[]>([]);
  const [rows, setRows] = useState<Student[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [section, setSection] = useState("");
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<Student | "new" | null>(null);
  const [version, setVersion] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    supabase.from("sections").select("id, name, classes(name)").then(({ data, error }) => {
      if (error) return setError(error.message);
      const list = data as unknown as { id: string; name: string; classes: { name: string } }[];
      setSections(list.map((s) => ({ id: s.id, label: `${s.classes.name} · ${s.name}` }))
        .sort((a, b) => a.label.localeCompare(b.label)));
    });
  }, []);

  useEffect(() => {
    let active = true;
    let query = supabase.from("students").select("*", { count: "exact" })
      .order("full_name").order("id").range(page * PAGE, page * PAGE + PAGE - 1);
    const term = search.replace(/[,()%*\\"]/g, "").trim();
    if (term) query = query.or(`full_name.ilike.%${term}%,admission_no.ilike.%${term}%`);
    if (section) query = query.eq("section_id", section);
    query.then(({ data, count, error }) => {
      if (!active) return;
      setError(error?.message ?? "");
      setRows((data ?? []) as Student[]);
      setTotal(count ?? 0);
    });
    return () => { active = false; };
  }, [search, section, page, version]);

  const label = (id: string) => sections.find((s) => s.id === id)?.label ?? "—";

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Students</h1>
        {isAdmin && <Button onClick={() => setEditing("new")}>Admit student</Button>}
      </div>

      {editing && (
        <StudentForm key={editing === "new" ? "new" : editing.id} sections={sections}
          student={editing === "new" ? null : editing}
          onDone={(saved) => { setEditing(null); if (saved) setVersion((v) => v + 1); }} />
      )}

      <div className="flex flex-wrap gap-2">
        <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }}
          placeholder="Search name or admission no." aria-label="Search students" className="max-w-xs" />
        <select value={section} onChange={(e) => { setSection(e.target.value); setPage(0); }}
          aria-label="Filter by section" className={`${selectClass} max-w-56`}>
          <option value="">All sections</option>
          {sections.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
      </div>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      <div className="overflow-x-auto rounded-md border bg-card">
        <table className="w-full text-sm">
          <thead className="border-b text-left text-muted-foreground">
            <tr>
              {["Admission no.", "Name", "Class", "Roll", "Guardian", "Phone", "Status", ""].map((h) => (
                <th key={h} className="px-3 py-2 font-medium">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.id} className="whitespace-nowrap border-b last:border-0">
                <td className="px-3 py-2 tabular-nums">{s.admission_no}</td>
                <td className="px-3 py-2 font-medium">{s.full_name}</td>
                <td className="px-3 py-2">{label(s.section_id)}</td>
                <td className="px-3 py-2 tabular-nums">{s.roll_no}</td>
                <td className="px-3 py-2">{s.guardian_name}</td>
                <td className="px-3 py-2">{s.guardian_phone}</td>
                <td className="px-3 py-2 capitalize">{s.status}</td>
                <td className="px-3 py-2 text-right">
                  {isAdmin && <button onClick={() => setEditing(s)} className="text-primary underline">Edit</button>}
                </td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={8} className="px-3 py-6 text-center text-muted-foreground">No students found.</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-end gap-2 text-sm">
        <span className="text-muted-foreground">{total} students · page {page + 1} of {Math.max(1, Math.ceil(total / PAGE))}</span>
        <Button variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
        <Button variant="outline" disabled={(page + 1) * PAGE >= total} onClick={() => setPage(page + 1)}>Next</Button>
      </div>
    </div>
  );
}