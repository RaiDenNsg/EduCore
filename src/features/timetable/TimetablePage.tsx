import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/features/auth/auth-context";
import { selectClass } from "@/features/students/StudentForm";
import { supabase } from "@/lib/supabase";

const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
type Choice = { section_id: string; subject_id: string; label: string };
type Period = { id: string; section_id: string; subject_id: string; weekday: number; starts_at: string; ends_at: string };

export function TimetablePage() {
  const isAdmin = useAuth().profile?.role === "school_admin";
  const [choices, setChoices] = useState<Choice[]>([]);
  const [periods, setPeriods] = useState<Period[]>([]);
  const [section, setSection] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const [c, p] = await Promise.all([
      supabase.rpc("marks_options"), // teaching assignments visible to this user
      supabase.from("periods").select("*").order("starts_at"),
    ]);
    const failed = c.error ?? p.error;
    if (failed) return setError(failed.message);
    setChoices(c.data as Choice[]);
    setPeriods(p.data as Period[]);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const sections = [...new Map(choices.map((c) => [c.section_id, c.label.split(" · ").slice(0, 2).join(" · ")]))];
  const label = (p: Period) => choices.find((c) => c.section_id === p.section_id && c.subject_id === p.subject_id)?.label ?? "";
  const shown = periods.filter((p) => !section || p.section_id === section);

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const { choice, ...values } = Object.fromEntries(new FormData(form));
    const { section_id, subject_id } = choices[Number(choice)];
    const { error } = await supabase.from("periods").insert({ ...values, section_id, subject_id } as never);
    setError(error ? (error.code === "23514" ? "End time must be after start time." : error.message) : "");
    if (!error) await load();
  }

  async function remove(id: string) {
    const { error } = await supabase.from("periods").delete().eq("id", id);
    setError(error?.message ?? "");
    await load();
  }

  return (
    <div className="space-y-4">
      <h1 className="text-lg font-semibold">{isAdmin ? "Timetable" : "My timetable"}</h1>
      {isAdmin && (
        <form onSubmit={add} className="flex flex-wrap gap-2">
          <select name="choice" required aria-label="Section and subject" className={`${selectClass} max-w-sm`}>
            <option value="">Section and subject</option>
            {choices.map((c, i) => <option key={c.label} value={i}>{c.label}</option>)}
          </select>
          <select name="weekday" aria-label="Day" className={`${selectClass} max-w-36`}>
            {days.map((d, i) => <option key={d} value={i}>{d}</option>)}
          </select>
          <Input name="starts_at" type="time" required aria-label="Start time" className="w-32" />
          <Input name="ends_at" type="time" required aria-label="End time" className="w-32" />
          <Button type="submit">Add period</Button>
        </form>
      )}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <select value={section} onChange={(e) => setSection(e.target.value)} aria-label="Filter by section" className={`${selectClass} max-w-56`}>
        <option value="">All sections</option>
        {sections.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select>
      <div className="grid gap-px overflow-hidden rounded-md border bg-border sm:grid-cols-3 xl:grid-cols-6">
        {days.map((day, i) => (
          <section key={day} className="bg-card p-2 text-sm">
            <h2 className="border-b pb-1 font-medium">{day}</h2>
            {shown.filter((p) => p.weekday === i).map((p) => (
              <div key={p.id} className="border-b py-2 last:border-0">
                <p className="tabular-nums text-muted-foreground">{p.starts_at.slice(0, 5)}–{p.ends_at.slice(0, 5)}</p>
                <p>{label(p)}</p>
                {isAdmin && <button onClick={() => remove(p.id)} className="text-xs text-destructive underline">Remove</button>}
              </div>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}