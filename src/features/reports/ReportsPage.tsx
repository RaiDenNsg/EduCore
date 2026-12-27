import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { selectClass } from "@/features/students/StudentForm";
import { supabase } from "@/lib/supabase";
import { useReport } from "./report";

function Chart({ title, data }: { title: string; data: { label: string; value: number }[] }) {
  return (
    <section className="rounded-md border bg-card p-3">
      <h2 className="mb-2 text-sm font-medium">{title}</h2>
      {data.length ? (
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={data}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="label" fontSize={12} />
            <YAxis fontSize={12} />
            <Tooltip />
            <Bar dataKey="value" name={title} fill="var(--primary)" maxBarSize={40} />
          </BarChart>
        </ResponsiveContainer>
      ) : <p className="text-sm text-muted-foreground">No data yet.</p>}
    </section>
  );
}

export function ReportsPage() {
  const [exams, setExams] = useState<{ id: string; name: string }[]>([]);
  const [examId, setExamId] = useState("");
  const { data, error } = useReport(examId);

  useEffect(() => {
    supabase.from("exams").select("id, name").order("exam_date", { ascending: false })
      .then(({ data }) => setExams(data ?? []));
  }, []);

  if (error) return <p role="alert" className="text-sm text-destructive">{error}</p>;
  if (!data) return <p className="text-sm">Loading…</p>;

  return (
    <div className="max-w-4xl space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Reports</h1>
        <Button variant="outline" onClick={() => window.print()} className="print:hidden">Print</Button>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Chart title="Attendance %, last 30 days" data={data.attendance} />
        <Chart title="Fee collection (Rs.)" data={[...data.collections].reverse()} />
      </div>

      <section className="space-y-2">
        <h2 className="font-medium">Outstanding dues ({data.dues.length})</h2>
        <div className="max-h-72 overflow-auto rounded-md border bg-card print:max-h-none">
          <table className="w-full text-sm">
            <tbody>
              {data.dues.map((d) => (
                <tr key={d.number} className="border-b last:border-0">
                  <td className="px-3 py-1.5">{d.number}</td>
                  <td className="px-3 py-1.5">{d.name}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">Rs. {d.due.toLocaleString("en-IN")}</td>
                </tr>
              ))}
              {!data.dues.length && <tr><td className="px-3 py-2">No outstanding dues.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="font-medium">Exam performance</h2>
        <select value={examId} onChange={(e) => setExamId(e.target.value)} aria-label="Exam" className={`${selectClass} max-w-64 print:hidden`}>
          <option value="">Select exam</option>
          {exams.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
        </select>
        <div className="divide-y rounded-md border bg-card text-sm">
          {data.results.map((r) => (
            <div key={r.label} className="flex justify-between px-3 py-1.5">
              <span>{r.label}</span><span className="tabular-nums">{r.value}% average · {r.entries} students</span>
            </div>
          ))}
          {!data.results.length && <p className="px-3 py-2 text-muted-foreground">No marks to show.</p>}
        </div>
      </section>
    </div>
  );
}