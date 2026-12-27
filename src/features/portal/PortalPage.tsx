import { useEffect, useState, type ReactNode } from "react";
import { ReportCard } from "@/features/exams/ReportCard";
import type { Exam } from "@/features/exams/ExamsPage";
import { selectClass } from "@/features/students/StudentForm";
import { supabase } from "@/lib/supabase";

type Child = {
  id: string; full_name: string; admission_no: string; section_id: string;
  sections: { name: string; class_id: string; classes: { name: string } };
};
type Data = {
  attendance: { status: string }[];
  periods: { id: string; subject_id: string; weekday: number; starts_at: string; ends_at: string }[];
  subjects: { id: string; name: string }[];
  homework: { id: string; subject_id: string; title: string; details: string; due_date: string }[];
  fees: { id: string; amount: number }[];
  payments: { amount: number }[];
  loans: { id: string; due_on: string; books: { title: string } }[];
  exams: Exam[];
};

const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];

function Section({ title, empty, children }: { title: string; empty: boolean; children: ReactNode }) {
  return (
    <section className="space-y-1">
      <h2 className="font-medium">{title}</h2>
      <div className="divide-y rounded-md border bg-card text-sm">
        {empty ? <p className="px-3 py-2 text-muted-foreground">Nothing to show.</p> : children}
      </div>
    </section>
  );
}

function ChildView({ child }: { child: Child }) {
  const [data, setData] = useState<Data | null>(null);
  const [examId, setExamId] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kathmandu" });
      const results = await Promise.all([
        supabase.from("student_attendance").select("status").eq("person_id", child.id),
        supabase.from("periods").select("*").eq("section_id", child.section_id).order("weekday").order("starts_at"),
        supabase.from("subjects").select("id, name"),
        supabase.from("homework").select("*").eq("section_id", child.section_id).gte("due_date", today).order("due_date"),
        supabase.from("fees").select("id, amount").eq("class_id", child.sections.class_id),
        supabase.from("payments").select("amount").eq("student_id", child.id),
        supabase.from("loans").select("id, due_on, books(title)").eq("student_id", child.id).is("returned_on", null),
        supabase.from("exams").select("*").eq("published", true).order("exam_date", { ascending: false }),
      ]);
      const failed = results.find((r) => r.error)?.error;
      if (failed) return setError(failed.message);
      const [attendance, periods, subjects, homework, fees, payments, loans, exams] = results.map((r) => r.data);
      setData({ attendance, periods, subjects, homework, fees, payments, loans, exams } as unknown as Data);
    }
    void load();
  }, [child]);

  if (error) return <p role="alert" className="text-sm text-destructive">{error}</p>;
  if (!data) return <p className="text-sm">Loading…</p>;

  const subject = (id: string) => data.subjects.find((s) => s.id === id)?.name;
  const attended = data.attendance.filter((a) => a.status === "present" || a.status === "late").length;
  const due = data.fees.reduce((s, f) => s + f.amount, 0) - data.payments.reduce((s, p) => s + p.amount, 0);
  const exam = data.exams.find((e) => e.id === examId);

  return (
    <div className="space-y-5">
      <div className="space-y-5 print:hidden">
        <p className="text-sm">
          Attendance: <strong>{data.attendance.length ? `${Math.round((attended / data.attendance.length) * 100)}%` : "not recorded"}</strong>
          {" · "}Fees due: <strong>Rs. {due.toLocaleString("en-IN")}</strong>
        </p>
        <Section title="Timetable" empty={!data.periods.length}>
          {data.periods.map((p) => (
            <div key={p.id} className="flex gap-4 px-3 py-2">
              <span className="w-10">{days[p.weekday]}</span>
              <span className="tabular-nums text-muted-foreground">{p.starts_at.slice(0, 5)}–{p.ends_at.slice(0, 5)}</span>
              <span>{subject(p.subject_id)}</span>
            </div>
          ))}
        </Section>
        <Section title="Upcoming homework" empty={!data.homework.length}>
          {data.homework.map((h) => (
            <div key={h.id} className="px-3 py-2">
              <p className="font-medium">{h.title} · {subject(h.subject_id)}</p>
              <p className="whitespace-pre-wrap">{h.details}</p>
              <p className="text-muted-foreground">Due {h.due_date}</p>
            </div>
          ))}
        </Section>
        <Section title="Library books" empty={!data.loans.length}>
          {data.loans.map((l) => (
            <div key={l.id} className="flex justify-between px-3 py-2">
              <span>{l.books.title}</span><span className="text-muted-foreground">Due {l.due_on}</span>
            </div>
          ))}
        </Section>
      </div>
      <section className="space-y-2">
        <h2 className="font-medium print:hidden">Results</h2>
        <select value={examId} onChange={(e) => setExamId(e.target.value)} aria-label="Exam" className={`${selectClass} max-w-64 print:hidden`}>
          <option value="">{data.exams.length ? "Select exam" : "No published results"}</option>
          {data.exams.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
        </select>
        {exam && <ReportCard key={exam.id} exam={exam} fixedStudentId={child.id} />}
      </section>
    </div>
  );
}

export function PortalPage() {
  const [children, setChildren] = useState<Child[] | null>(null);
  const [childId, setChildId] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    supabase.from("students").select("id, full_name, admission_no, section_id, sections(name, class_id, classes(name))")
      .order("full_name").then(({ data, error }) => {
        if (error) setError(error.message);
        else setChildren(data as unknown as Child[]);
      });
  }, []);

  if (error) return <p role="alert" className="text-sm text-destructive">{error}</p>;
  if (!children) return <p className="text-sm">Loading…</p>;
  const child = children.find((c) => c.id === childId) ?? children[0];
  if (!child) return <p className="text-sm">No student record is linked to this account.</p>;

  return (
    <div className="max-w-3xl space-y-4">
      <div className="print:hidden">
        <h1 className="text-lg font-semibold">{child.full_name}</h1>
        <p className="text-sm text-muted-foreground">{child.sections.classes.name} · {child.sections.name} · {child.admission_no}</p>
      </div>
      {children.length > 1 && (
        <select value={child.id} onChange={(e) => setChildId(e.target.value)} aria-label="Child" className={`${selectClass} max-w-64 print:hidden`}>
          {children.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}
        </select>
      )}
      <ChildView key={child.id} child={child} />
    </div>
  );
}