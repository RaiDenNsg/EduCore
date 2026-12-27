import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/features/auth/auth-context";
import { selectClass } from "@/features/students/StudentForm";
import { supabase } from "@/lib/supabase";
import { MarksEntry } from "./MarksEntry";
import { ReportCard } from "./ReportCard";

export type Exam = { id: string; name: string; exam_date: string; full_marks: number; published: boolean };

export function ExamsPage() {
  const isAdmin = useAuth().profile?.role === "school_admin";
  const [exams, setExams] = useState<Exam[]>([]);
  const [examId, setExamId] = useState("");
  const [view, setView] = useState<"marks" | "report">("marks");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await supabase.from("exams").select("*").order("exam_date", { ascending: false });
    if (error) setError(error.message);
    else setExams(data as Exam[]);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const exam = exams.find((e) => e.id === examId);

  async function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    const { error } = await supabase.from("exams").insert(values as never);
    setError(error ? (error.code === "23505" ? "An exam with that name exists." : error.message) : "");
    if (!error) { form.reset(); await load(); }
  }

  async function togglePublished() {
    const { error } = await supabase.from("exams").update({ published: !exam!.published }).eq("id", examId);
    setError(error?.message ?? "");
    await load();
  }

  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-lg font-semibold print:hidden">Examinations</h1>
      {isAdmin && (
        <form onSubmit={create} className="flex flex-wrap gap-2 sm:flex-nowrap print:hidden">
          <Input name="name" required placeholder="Exam name, e.g. First Terminal" aria-label="Exam name" />
          <Input name="exam_date" type="date" required aria-label="Exam date" className="w-40 shrink-0" />
          <Input name="full_marks" type="number" min={1} defaultValue={100} required aria-label="Full marks" className="w-24 shrink-0" />
          <Button type="submit">Create exam</Button>
        </form>
      )}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      <div className="flex flex-wrap items-center gap-2 print:hidden">
        <select value={examId} onChange={(e) => setExamId(e.target.value)} aria-label="Exam" className={`${selectClass} max-w-64`}>
          <option value="">Select exam</option>
          {exams.map((e) => <option key={e.id} value={e.id}>{e.name}{e.published ? " (published)" : ""}</option>)}
        </select>
        {isAdmin && exam && (
          <>
            <Button variant={view === "marks" ? "default" : "outline"} onClick={() => setView("marks")}>Marks</Button>
            <Button variant={view === "report" ? "default" : "outline"} onClick={() => setView("report")}>Report card</Button>
            <Button variant="outline" onClick={togglePublished}>{exam.published ? "Unpublish" : "Publish"}</Button>
          </>
        )}
      </div>

      {!exam ? <p className="text-sm text-muted-foreground">Choose an exam.</p>
        : view === "report" && isAdmin ? <ReportCard key={exam.id} exam={exam} />
        : <MarksEntry key={`${exam.id}-${exam.published}`} exam={exam} locked={exam.published && !isAdmin} />}
    </div>
  );
}