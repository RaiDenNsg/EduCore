import { SchoolName } from "@/features/school/SchoolName";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { selectClass } from "@/features/students/StudentForm";
import { supabase } from "@/lib/supabase";
import type { Exam } from "./ExamsPage";

const bands: [number, string, number][] = [
  [90, "A+", 4], [80, "A", 3.6], [70, "B+", 3.2], [60, "B", 2.8],
  [50, "C+", 2.4], [40, "C", 2], [35, "D", 1.6], [0, "NG", 0],
];
const grade = (percent: number) => bands.find(([min]) => percent >= min)!;

type Student = { id: string; full_name: string; admission_no: string; section_id: string };
type Line = { id: string; name: string; obtained: number | null };

export function ReportCard({ exam, fixedStudentId }: { exam: Exam; fixedStudentId?: string }) {
  const [students, setStudents] = useState<Student[]>([]);
  const [picked, setPicked] = useState("");
  const [result, setResult] = useState<{ id: string; lines: Line[] } | null>(null);
  const [error, setError] = useState("");
  const studentId = fixedStudentId ?? picked;
  const student = students.find((s) => s.id === studentId);

  useEffect(() => {
    supabase.from("students").select("id, full_name, admission_no, section_id")
      .eq("status", "active").order("full_name").then(({ data, error }) => {
        if (error) setError(error.message);
        else setStudents(data);
      });
  }, []);

  useEffect(() => {
    if (!student) return;
    let active = true;
    async function load() {
      const [subjects, marks] = await Promise.all([
        supabase.from("teaching_assignments").select("subject_id, subjects(name)").eq("section_id", student!.section_id),
        supabase.from("marks").select("subject_id, obtained").eq("exam_id", exam.id).eq("student_id", student!.id),
      ]);
      const failed = subjects.error ?? marks.error;
      if (failed) return setError(failed.message);
      if (!active) return;
      const list = subjects.data as unknown as { subject_id: string; subjects: { name: string } }[];
      setResult({
        id: student!.id,
        lines: list.map((a) => ({
          id: a.subject_id, name: a.subjects.name,
          obtained: marks.data!.find((m) => m.subject_id === a.subject_id)?.obtained ?? null,
        })),
      });
    }
    void load();
    return () => { active = false; };
  }, [student, exam.id]);

  const lines = result && result.id === studentId ? result.lines : [];
  const complete = lines.length > 0 && lines.every((l) => l.obtained !== null);
  const percents = lines.map((l) => ((l.obtained ?? 0) / exam.full_marks) * 100);
  const failed = percents.some((p) => grade(p)[1] === "NG");
  const gpa = percents.reduce((sum, p) => sum + grade(p)[2], 0) / (lines.length || 1);

  return (
    <div className="space-y-3">
      {!fixedStudentId && (
        <select value={picked} onChange={(e) => setPicked(e.target.value)} aria-label="Student" className={`${selectClass} max-w-md print:hidden`}>
          <option value="">Select student</option>
          {students.map((s) => <option key={s.id} value={s.id}>{s.full_name} ({s.admission_no})</option>)}
        </select>
      )}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {student && lines.length === 0 && <p className="text-sm text-muted-foreground">No subjects are assigned to this section, or results are loading.</p>}
      {student && lines.length > 0 && (
        <>
          <section className="space-y-3 rounded-md border bg-card p-5 text-sm print:border-0">
            <header className="text-center">
              <h2 className="text-lg font-semibold"><SchoolName /></h2>
              <p>{exam.name} · Report card</p>
            </header>
            <p><strong>{student.full_name}</strong> · {student.admission_no}</p>
            <table className="w-full">
              <thead className="border-y text-left">
                <tr><th className="py-1">Subject</th><th>Marks</th><th>Grade</th><th>Grade point</th></tr>
              </thead>
              <tbody>
                {lines.map((l, i) => (
                  <tr key={l.id} className="border-b">
                    <td className="py-1">{l.name}</td>
                    <td>{l.obtained ?? "—"} / {exam.full_marks}</td>
                    <td>{l.obtained === null ? "—" : grade(percents[i])[1]}</td>
                    <td>{l.obtained === null ? "—" : grade(percents[i])[2].toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="font-medium">
              {!complete ? "Result incomplete: some marks are missing." : failed ? "Result: Not graded (NG)" : `GPA: ${gpa.toFixed(2)}`}
            </p>
          </section>
          <Button onClick={() => window.print()} disabled={!complete} className="print:hidden">Print</Button>
        </>
      )}
    </div>
  );
}