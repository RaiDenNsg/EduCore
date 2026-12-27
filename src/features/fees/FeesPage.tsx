import { SchoolName } from "@/features/school/SchoolName";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { selectClass } from "@/features/students/StudentForm";
import { supabase } from "@/lib/supabase";

type Fee = { id: string; class_id: string; name: string; amount: number; due_date: string; classes: { name: string } };
type Student = { id: string; full_name: string; admission_no: string; sections: { class_id: string } };
type Payment = { id: string; receipt_no: number; student_id: string; fee_id: string; amount: number; method: string; paid_on: string };

const rs = (n: number) => `Rs. ${n.toLocaleString("en-IN")}`;

export function FeesPage() {
  const [classes, setClasses] = useState<{ id: string; name: string }[]>([]);
  const [fees, setFees] = useState<Fee[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [studentId, setStudentId] = useState("");
  const [receipt, setReceipt] = useState<Payment | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [c, f, s] = await Promise.all([
      supabase.from("classes").select("id, name").order("name"),
      supabase.from("fees").select("*, classes(name)").order("due_date"),
      supabase.from("students").select("id, full_name, admission_no, sections(class_id)").eq("status", "active").order("full_name"),
    ]);
    const failed = c.error ?? f.error ?? s.error;
    if (failed) return setError(failed.message);
    setClasses(c.data!);
    setFees(f.data as unknown as Fee[]);
    setStudents(s.data as unknown as Student[]);
  }, []);

  const loadPayments = useCallback(async (id: string) => {
    const { data, error } = await supabase.from("payments").select("*").eq("student_id", id).order("receipt_no");
    if (error) setError(error.message);
    else setPayments(data as Payment[]);
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function submit(e: FormEvent<HTMLFormElement>, table: "fees" | "payments", extra = {}) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    const values = { ...Object.fromEntries(new FormData(form)), ...extra };
    const { error } = await supabase.from(table).insert(values as never);
    setError(error ? (error.code === "23505" ? "That fee already exists for the class." : error.message) : "");
    if (!error) {
      form.reset();
      if (table === "fees") await load();
      else await loadPayments(studentId);
    }
    setBusy(false);
  }

  async function removeFee(id: string) {
    const { error } = await supabase.from("fees").delete().eq("id", id);
    setError(error ? (error.code === "23503" ? "This fee has payments and can't be removed." : error.message) : "");
    await load();
  }

  const student = students.find((s) => s.id === studentId);
  const dues = fees.filter((f) => f.class_id === student?.sections.class_id).map((f) => {
    const paid = payments.filter((p) => p.student_id === studentId && p.fee_id === f.id).reduce((sum, p) => sum + p.amount, 0);
    return { ...f, paid, due: Math.round((f.amount - paid) * 100) / 100 };
  });
  const feeName = (id: string) => fees.find((f) => f.id === id)?.name;

  return (
    <div className="max-w-3xl space-y-6">
      <div className="space-y-6 print:hidden">
        <h1 className="text-lg font-semibold">Fees</h1>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

        <section className="space-y-2">
          <h2 className="font-medium">Fee structure</h2>
          <form onSubmit={(e) => submit(e, "fees")} className="flex flex-wrap gap-2 sm:flex-nowrap">
            <select name="class_id" required aria-label="Class" className={selectClass}>
              <option value="">Class</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <Input name="name" required placeholder="Fee head, e.g. Tuition" aria-label="Fee head" />
            <Input name="amount" type="number" min="0.01" step="0.01" required placeholder="Amount" aria-label="Amount" />
            <Input name="due_date" type="date" required aria-label="Due date" />
            <Button type="submit" disabled={busy}>Add fee</Button>
          </form>
          <div className="divide-y rounded-md border bg-card text-sm">
            {fees.map((f) => (
              <div key={f.id} className="flex gap-3 px-3 py-2">
                <span>{f.classes.name} · {f.name}</span>
                <span className="ml-auto tabular-nums">{rs(f.amount)}</span>
                <span className="text-muted-foreground">{f.due_date}</span>
                <button onClick={() => removeFee(f.id)} className="text-destructive underline">Remove</button>
              </div>
            ))}
            {!fees.length && <p className="px-3 py-2 text-muted-foreground">No fees defined.</p>}
          </div>
        </section>

        <section className="space-y-2">
          <h2 className="font-medium">Collect payment</h2>
          <select value={studentId} aria-label="Student" className={`${selectClass} max-w-md`}
            onChange={(e) => {
              const id = e.target.value;
              setStudentId(id); setReceipt(null); setPayments([]); setError("");
              if (id) void loadPayments(id);
            }}>
            <option value="">Select student</option>
            {students.map((s) => <option key={s.id} value={s.id}>{s.full_name} ({s.admission_no})</option>)}
          </select>

          {student && (
            <>
              <p className="text-sm font-medium">Total due: {rs(dues.reduce((sum, d) => sum + d.due, 0))}</p>
              <div className="divide-y rounded-md border bg-card text-sm">
                {dues.map((d) => (
                  <div key={`${studentId}-${d.id}`} className="flex flex-wrap items-center gap-3 px-3 py-2">
                    <span className="font-medium">{d.name}</span>
                    <span className="text-muted-foreground">Paid {rs(d.paid)} of {rs(d.amount)}</span>
                    {d.due > 0 ? (
                      <form onSubmit={(e) => submit(e, "payments", { student_id: studentId, fee_id: d.id })} className="ml-auto flex gap-2">
                        <Input name="amount" type="number" min="0.01" max={d.due} step="0.01" defaultValue={d.due} key={d.due} required aria-label="Payment amount" className="w-32 shrink-0" />
                        <select name="method" aria-label="Method" className={selectClass.replace("w-full", "w-28")}>
                          <option value="cash">Cash</option>
                          <option value="bank">Bank</option>
                          <option value="online">Online</option>
                        </select>
                        <Button type="submit" disabled={busy}>Record</Button>
                      </form>
                    ) : <span className="ml-auto">Cleared</span>}
                  </div>
                ))}
                {!dues.length && <p className="px-3 py-2 text-muted-foreground">No fees for this class.</p>}
              </div>
              {payments.map((p) => (
                <button key={p.id} onClick={() => setReceipt(p)} className="block text-sm text-primary underline">
                  Receipt #{p.receipt_no} · {feeName(p.fee_id)} · {rs(p.amount)} · {p.paid_on}
                </button>
              ))}
            </>
          )}
        </section>
      </div>

      {receipt && student && (
        <div className="space-y-2">
          <section className="space-y-2 rounded-md border bg-card p-5 text-sm">
            <h2 className="text-center text-lg font-semibold"><SchoolName /></h2>
            <p className="text-center">Payment receipt #{receipt.receipt_no}</p>
            <p>Date: {receipt.paid_on}</p>
            <p>Student: {student.full_name} ({student.admission_no})</p>
            <p>Fee: {feeName(receipt.fee_id)}</p>
            <p>Method: <span className="capitalize">{receipt.method}</span></p>
            <p className="font-semibold">Amount received: {rs(receipt.amount)}</p>
          </section>
          <Button onClick={() => window.print()} className="print:hidden">Print receipt</Button>
        </div>
      )}
    </div>
  );
}