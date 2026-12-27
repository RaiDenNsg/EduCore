import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { selectClass } from "@/features/students/StudentForm";
import { supabase } from "@/lib/supabase";
import type { Exam } from "./ExamsPage";

type Choice = { section_id: string; subject_id: string; label: string };
type Row = { id: string; full_name: string; roll_no: number | null };

export function MarksEntry({ exam, locked }: { exam: Exam; locked: boolean }) {
  const [choices, setChoices] = useState<Choice[]>([]);
  const [index, setIndex] = useState("");
  const [students, setStudents] = useState<Row[]>([]);
  const [values, setValues] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const choice = index === "" ? undefined : choices[Number(index)];

  useEffect(() => {
    supabase.rpc("marks_options").then(({ data, error }) => {
      if (error) setMessage(error.message);
      else setChoices(data as Choice[]);
    });
  }, []);

  useEffect(() => {
    if (!choice) return;
    let active = true;
    async function load() {
      const list = await supabase.from("students").select("id, full_name, roll_no")
        .eq("section_id", choice!.section_id).eq("status", "active").order("roll_no");
      if (list.error) return setMessage(list.error.message);
      const saved = await supabase.from("marks").select("student_id, obtained")
        .eq("exam_id", exam.id).eq("subject_id", choice!.subject_id)
        .in("student_id", list.data.map((s) => s.id));
      if (saved.error) return setMessage(saved.error.message);
      if (!active) return;
      setStudents(list.data);
      setValues(Object.fromEntries(saved.data.map((m) => [m.student_id, String(m.obtained)])));
    }
    void load();
    return () => { active = false; };
  }, [choice, exam.id]);

  async function save() {
    const rows = students.filter((s) => values[s.id]).map((s) => ({
      exam_id: exam.id, subject_id: choice!.subject_id, student_id: s.id, obtained: Number(values[s.id]),
    }));
    if (rows.some((r) => !(r.obtained >= 0 && r.obtained <= exam.full_marks))) {
      return setMessage(`Marks must be between 0 and ${exam.full_marks}.`);
    }
    setBusy(true);
    const blank = students.filter((s) => !values[s.id]).map((s) => s.id);
    let { error } = await supabase.from("marks").upsert(rows, { onConflict: "exam_id,student_id,subject_id" });
    if (!error && blank.length) {
      ({ error } = await supabase.from("marks").delete()
        .eq("exam_id", exam.id).eq("subject_id", choice!.subject_id).in("student_id", blank));
    }
    setMessage(error ? error.message : "Marks saved.");
    setBusy(false);
  }

  return (
    <div className="space-y-3">
      <select value={index} aria-label="Section and subject" className={`${selectClass} max-w-md`}
        onChange={(e) => { setIndex(e.target.value); setStudents([]); setValues({}); setMessage(""); }}>
        <option value="">Select section and subject</option>
        {choices.map((c, i) => <option key={c.label} value={i}>{c.label}</option>)}
      </select>
      {locked && <p className="text-sm text-muted-foreground">Results are published. Marks are locked.</p>}
      {choice && students.length > 0 && (
        <>
          <table className="w-full border bg-card text-sm">
            <thead className="border-b text-left text-muted-foreground">
              <tr><th className="px-3 py-2 font-medium">Roll</th><th className="px-3 py-2 font-medium">Name</th><th className="px-3 py-2 font-medium">Marks / {exam.full_marks}</th></tr>
            </thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.id} className="border-b last:border-0">
                  <td className="px-3 py-1.5">{s.roll_no}</td>
                  <td className="px-3 py-1.5 font-medium">{s.full_name}</td>
                  <td className="px-3 py-1.5">
                    <Input type="number" min={0} max={exam.full_marks} step="0.01" disabled={locked} className="w-28"
                      aria-label={`Marks for ${s.full_name}`} value={values[s.id] ?? ""}
                      onChange={(e) => setValues({ ...values, [s.id]: e.target.value })} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!locked && <Button onClick={save} disabled={busy}>Save marks</Button>}
        </>
      )}
      <p role="status" className="text-sm text-muted-foreground">{message}</p>
    </div>
  );
}