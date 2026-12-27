import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { selectClass } from "@/features/students/StudentForm";
import { supabase } from "@/lib/supabase";

type Choice = { section_id: string; subject_id: string; label: string };
type Homework = { id: string; section_id: string; subject_id: string; title: string; details: string; due_date: string };
const PAGE = 10;

export function HomeworkPage() {
  const [choices, setChoices] = useState<Choice[]>([]);
  const [rows, setRows] = useState<Homework[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    supabase.rpc("marks_options").then(({ data, error }) => {
      if (error) setError(error.message);
      else setChoices(data as Choice[]);
    });
  }, []);

  const load = useCallback(async () => {
    const { data, count, error } = await supabase.from("homework").select("*", { count: "exact" })
      .order("due_date", { ascending: false }).order("id").range(page * PAGE, page * PAGE + PAGE - 1);
    if (error) return setError(error.message);
    setRows(data as Homework[]);
    setTotal(count ?? 0);
  }, [page]);
  useEffect(() => { void load(); }, [load]);

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const { choice, ...values } = Object.fromEntries(new FormData(form));
    const { section_id, subject_id } = choices[Number(choice)];
    const { error } = await supabase.from("homework").insert({ ...values, section_id, subject_id } as never);
    setError(error?.message ?? "");
    if (!error) { form.reset(); await load(); }
  }

  async function remove(id: string) {
    const { error } = await supabase.from("homework").delete().eq("id", id);
    setError(error?.message ?? "");
    await load();
  }

  const label = (h: Homework) => choices.find((c) => c.section_id === h.section_id && c.subject_id === h.subject_id)?.label ?? "—";

  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-lg font-semibold">Homework</h1>
      <form onSubmit={add} className="space-y-2 rounded-md border bg-card p-4">
        <div className="flex flex-wrap gap-2 sm:flex-nowrap">
          <select name="choice" required aria-label="Section and subject" className={selectClass}>
            <option value="">Section and subject</option>
            {choices.map((c, i) => <option key={c.label} value={i}>{c.label}</option>)}
          </select>
          <Input name="due_date" type="date" required aria-label="Due date" className="w-40 shrink-0" />
        </div>
        <Input name="title" required pattern=".*\S.*" placeholder="Title" aria-label="Title" />
        <textarea name="details" rows={3} placeholder="Instructions" aria-label="Instructions"
          className="w-full rounded-md border border-input bg-card p-2 text-sm" />
        <Button type="submit">Assign homework</Button>
      </form>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="divide-y rounded-md border bg-card text-sm">
        {rows.map((h) => (
          <article key={h.id} className="p-3">
            <div className="flex justify-between gap-3">
              <h2 className="font-medium">{h.title}</h2>
              <span className="whitespace-nowrap text-muted-foreground">Due {h.due_date}</span>
            </div>
            <p className="text-muted-foreground">{label(h)}</p>
            <p className="whitespace-pre-wrap">{h.details}</p>
            <button onClick={() => remove(h.id)} className="text-destructive underline">Remove</button>
          </article>
        ))}
        {!rows.length && <p className="p-3 text-muted-foreground">No homework yet.</p>}
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
        <Button variant="outline" disabled={(page + 1) * PAGE >= total} onClick={() => setPage(page + 1)}>Next</Button>
      </div>
    </div>
  );
}