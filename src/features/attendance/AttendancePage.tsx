import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/features/auth/auth-context";
import { selectClass, type Option } from "@/features/students/StudentForm";
import { supabase } from "@/lib/supabase";

const statuses = ["present", "absent", "late", "leave"] as const;
type Person = { id: string; full_name: string; number: string };
type Mode = "student" | "staff";

function Register({ mode, section, date }: { mode: Mode; section: string; date: string }) {
  const [people, setPeople] = useState<Person[] | null>(null);
  const [marks, setMarks] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const table = `${mode}_attendance`;

  useEffect(() => {
    async function load() {
      const list = mode === "student"
        ? await supabase.from("students").select("id, full_name, number:admission_no")
            .eq("section_id", section).eq("status", "active").order("roll_no")
        : await supabase.from("staff").select("id, full_name, number:employee_no")
            .eq("status", "active").order("full_name");
      if (list.error) return setMessage(list.error.message);
      const saved = await supabase.from(table).select("person_id, status")
        .eq("date", date).in("person_id", list.data.map((p) => p.id));
      if (saved.error) return setMessage(saved.error.message);
      setMarks(Object.fromEntries(saved.data.map((r) => [r.person_id, r.status])));
      setPeople(list.data as Person[]);
    }
    void load();
  }, [mode, section, date, table]);

  async function save() {
    setSaving(true);
    const rows = Object.entries(marks).map(([person_id, status]) => ({ person_id, date, status }));
    const { error } = await supabase.from(table).upsert(rows as never, { onConflict: "person_id,date" });
    const left = people!.length - rows.length;
    setMessage(error ? error.message : `Saved ${rows.length} records${left ? `, ${left} unmarked` : ""}.`);
    setSaving(false);
  }

  if (!people) return <p className="text-sm">{message || "Loading…"}</p>;
  if (!people.length) return <p className="text-sm text-muted-foreground">No active records.</p>;

  return (
    <div className="space-y-3">
      <Button variant="outline" onClick={() => setMarks(Object.fromEntries(people.map((p) => [p.id, "present"])))}>
        Mark all present
      </Button>
      <div className="overflow-x-auto rounded-md border bg-card">
        <table className="w-full text-sm">
          <tbody>
            {people.map((p) => (
              <tr key={p.id} className="whitespace-nowrap border-b last:border-0">
                <td className="px-3 py-2 text-muted-foreground">{p.number}</td>
                <td className="px-3 py-2 font-medium">{p.full_name}</td>
                <td className="px-3 py-2">
                  <div className="flex justify-end gap-3">
                    {statuses.map((s) => (
                      <label key={s} className="flex items-center gap-1 capitalize">
                        <input type="radio" name={p.id} checked={marks[p.id] === s}
                          onChange={() => { setMarks({ ...marks, [p.id]: s }); setMessage(""); }} />
                        {s}
                      </label>
                    ))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center gap-3">
        <Button onClick={save} disabled={saving || !Object.keys(marks).length}>Save attendance</Button>
        <p role="status" className="text-sm text-muted-foreground">{message}</p>
      </div>
    </div>
  );
}

export function AttendancePage() {
  const isAdmin = useAuth().profile?.role === "school_admin";
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kathmandu" });
  const [mode, setMode] = useState<Mode>("student");
  const [sections, setSections] = useState<Option[]>([]);
  const [section, setSection] = useState("");
  const [date, setDate] = useState(today);
  const [error, setError] = useState("");

  useEffect(() => {
    supabase.rpc("attendance_sections").then(({ data, error }) => {
      if (error) setError(error.message);
      else setSections(data as Option[]);
    });
  }, []);

  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-lg font-semibold">Attendance</h1>
      <div className="flex flex-wrap gap-2">
        {isAdmin && (
          <select value={mode} onChange={(e) => setMode(e.target.value as Mode)} aria-label="Attendance type" className={`${selectClass} max-w-36`}>
            <option value="student">Students</option><option value="staff">Staff</option>
          </select>
        )}
        {mode === "student" && (
          <select value={section} onChange={(e) => setSection(e.target.value)} aria-label="Section" className={`${selectClass} max-w-56`}>
            <option value="">Select section</option>
            {sections.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        )}
        <Input type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} aria-label="Date" className="w-40" />
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {date && (mode === "staff" || section)
        ? <Register key={`${mode}-${section}-${date}`} mode={mode} section={section} date={date} />
        : <p className="text-sm text-muted-foreground">Choose a section and date.</p>}
    </div>
  );
}