import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { selectClass } from "@/features/students/StudentForm";
import { supabase } from "@/lib/supabase";

type Option = { id: string; label: string };
type Assignment = {
    id: string;
    sections: { name: string; classes: { name: string } };
    subjects: { name: string };
    staff: { full_name: string };
};

export function SubjectsPage() {
    const [sections, setSections] = useState<Option[]>([]);
    const [subjects, setSubjects] = useState<Option[]>([]);
    const [teachers, setTeachers] = useState<Option[]>([]);
    const [rows, setRows] = useState<Assignment[]>([]);
    const [error, setError] = useState("");

    const load = useCallback(async () => {
        const [sec, sub, tea, asg] = await Promise.all([
            supabase.from("sections").select("id, name, classes(name)"),
            supabase.from("subjects").select("id, name, code").order("name"),
            supabase.from("staff").select("id, full_name").eq("kind", "teacher").eq("status", "active").order("full_name"),
            supabase.from("teaching_assignments").select("id, sections(name, classes(name)), subjects(name), staff(full_name)"),
        ]);
        const failed = sec.error ?? sub.error ?? tea.error ?? asg.error;
        if (failed) return setError(failed.message);
        setSections((sec.data as unknown as { id: string; name: string; classes: { name: string } }[])
            .map((s) => ({ id: s.id, label: `${s.classes.name} · ${s.name}` })));
        setSubjects(sub.data!.map((s) => ({ id: s.id, label: `${s.name} (${s.code})` })));
        setTeachers(tea.data!.map((t) => ({ id: t.id, label: t.full_name })));
        setRows(asg.data as unknown as Assignment[]);
    }, []);
    useEffect(() => { void load(); }, [load]);

    async function add(e: FormEvent<HTMLFormElement>, table: "subjects" | "teaching_assignments") {
        e.preventDefault();
        const form = e.currentTarget;
        const values = Object.fromEntries(new FormData(form));
        const { error } = await supabase.from(table).insert(values as never);
        setError(error ? (error.code === "23505" ? "That entry already exists." : error.message) : "");
        if (!error) { form.reset(); await load(); }
    }

    async function remove(id: string) {
        const { error } = await supabase.from("teaching_assignments").delete().eq("id", id);
        setError(error?.message ?? "");
        await load();
    }

    const picks = [["section_id", "Section", sections], ["subject_id", "Subject", subjects], ["staff_id", "Teacher", teachers]] as const;

    return (
        <div className="max-w-3xl space-y-4">
            <h1 className="text-lg font-semibold">Subjects and teachers</h1>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

            <form onSubmit={(e) => add(e, "subjects")} className="flex gap-2">
                <Input name="code" required placeholder="Code" aria-label="Subject code" className="w-28" />
                <Input name="name" required placeholder="Subject name" aria-label="Subject name" />
                <Button type="submit">Add subject</Button>
            </form>

            <form onSubmit={(e) => add(e, "teaching_assignments")} className="flex flex-wrap gap-2 sm:flex-nowrap">
                {picks.map(([name, label, options]) => (
                    <select key={name} name={name} required aria-label={label} className={selectClass}>
                        <option value="">{label}</option>
                        {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
                    </select>
                ))}
                <Button type="submit">Assign</Button>
            </form>

            <table className="w-full border bg-card text-sm">
                <thead className="border-b text-left text-muted-foreground">
                    <tr>{["Section", "Subject", "Teacher", ""].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr>
                </thead>
                <tbody>
                    {rows.map((r) => (
                        <tr key={r.id} className="border-b last:border-0">
                            <td className="px-3 py-2">{r.sections.classes.name} · {r.sections.name}</td>
                            <td className="px-3 py-2">{r.subjects.name}</td>
                            <td className="px-3 py-2">{r.staff.full_name}</td>
                            <td className="px-3 py-2 text-right"><button onClick={() => remove(r.id)} className="text-destructive underline">Remove</button></td>
                        </tr>
                    ))}
                    {!rows.length && <tr><td colSpan={4} className="px-3 py-6 text-center text-muted-foreground">No assignments yet.</td></tr>}
                </tbody>
            </table>
        </div>
    );
}