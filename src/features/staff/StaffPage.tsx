import { zodResolver } from "@hookform/resolvers/zod";
import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { selectClass } from "@/features/students/StudentForm";
import { supabase } from "@/lib/supabase";

const text = z.string().trim().min(1, "Required");
const schema = z.object({
  employee_no: text, full_name: text, designation: text,
  email: z.email("Enter a valid email"), phone: text,
  kind: z.enum(["teacher", "staff"]), status: z.enum(["active", "left"]),
});
type Values = z.infer<typeof schema>;
type Staff = Values & { id: string; profile_id: string | null };

const inputs = [["employee_no", "Employee no."], ["full_name", "Full name"], ["designation", "Designation"], ["email", "Email"], ["phone", "Phone"]] as const;
const blank: Values = { employee_no: "", full_name: "", designation: "", email: "", phone: "", kind: "teacher", status: "active" };
const PAGE = 10;

export function StaffPage() {
  const [rows, setRows] = useState<Staff[]>([]);
  const [editing, setEditing] = useState<string | null>(null); // id or "new"
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState("");
  const [page, setPage] = useState(0);
  const [error, setError] = useState("");
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } =
    useForm<Values>({ resolver: zodResolver(schema) });

  const load = useCallback(async () => {
    const { data, error } = await supabase.from("staff").select("*").order("full_name");
    if (error) setError(error.message);
    else setRows(data as Staff[]);
  }, []);
  useEffect(() => { void load(); }, [load]);

  function open(row: Staff | null) {
    setError("");
    setEditing(row?.id ?? "new");
    reset(row ?? blank);
  }

  const onSubmit = handleSubmit(async (values) => {
    const query = editing === "new"
      ? supabase.from("staff").insert(values)
      : supabase.from("staff").update(values).eq("id", editing!);
    const { error } = await query.select("id").single();
    if (error) return setError(error.code === "23505" ? "Employee number is already in use." : error.message);
    setError("");
    setEditing(null);
    await load();
  });

  async function link(id: string) {
    const { error } = await supabase.rpc("link_teacher_account", { target: id });
    setError(error?.message ?? "");
    if (!error) await load();
  }

  const term = search.trim().toLowerCase();
  const filtered = rows.filter((r) =>
    (!kind || r.kind === kind) && `${r.full_name} ${r.employee_no}`.toLowerCase().includes(term));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Teachers and staff</h1>
        <Button onClick={() => open(null)}>Add person</Button>
      </div>

      {editing && (
        <form onSubmit={onSubmit} noValidate className="space-y-3 rounded-md border bg-card p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {inputs.map(([name, label]) => (
              <div key={name} className="space-y-1">
                <Label htmlFor={name}>{label}</Label>
                <Input id={name} {...register(name)} />
                {errors[name] && <p className="text-sm text-destructive">{errors[name].message}</p>}
              </div>
            ))}
            <div className="space-y-1">
              <Label htmlFor="kind">Type</Label>
              <select id="kind" className={selectClass} {...register("kind")}>
                <option value="teacher">Teacher</option><option value="staff">Staff</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="status">Status</Label>
              <select id="status" className={selectClass} {...register("status")}>
                <option value="active">Active</option><option value="left">Left</option>
              </select>
            </div>
          </div>
          <div className="flex gap-2">
            <Button type="submit" disabled={isSubmitting}>Save</Button>
            <Button type="button" variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
          </div>
        </form>
      )}

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      <div className="flex gap-2">
        <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }}
          placeholder="Search name or employee no." aria-label="Search staff" className="max-w-xs" />
        <select value={kind} onChange={(e) => { setKind(e.target.value); setPage(0); }} aria-label="Filter by type" className={`${selectClass} max-w-40`}>
          <option value="">All types</option><option value="teacher">Teachers</option><option value="staff">Staff</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-md border bg-card">
        <table className="w-full text-sm">
          <thead className="border-b text-left text-muted-foreground">
            <tr>{["No.", "Name", "Designation", "Email", "Status", "Login", ""].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr>
          </thead>
          <tbody>
            {filtered.slice(page * PAGE, (page + 1) * PAGE).map((r) => (
              <tr key={r.id} className="whitespace-nowrap border-b last:border-0">
                <td className="px-3 py-2">{r.employee_no}</td>
                <td className="px-3 py-2 font-medium">{r.full_name}</td>
                <td className="px-3 py-2">{r.designation}</td>
                <td className="px-3 py-2">{r.email}</td>
                <td className="px-3 py-2 capitalize">{r.status}</td>
                <td className="px-3 py-2">
                  {r.profile_id ? "Linked" : r.kind === "teacher"
                    ? <button onClick={() => link(r.id)} className="text-primary underline">Link</button> : "—"}
                </td>
                <td className="px-3 py-2 text-right">
  <button onClick={() => open(r)} className="text-primary underline">Edit</button>
</td>
              </tr>
            ))}
            {!filtered.length && <tr><td colSpan={7} className="px-3 py-6 text-center text-muted-foreground">No records found.</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="flex justify-end gap-2">
        <Button variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
        <Button variant="outline" disabled={(page + 1) * PAGE >= filtered.length} onClick={() => setPage(page + 1)}>Next</Button>
      </div>
    </div>
  );
}