import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { supabase } from "@/lib/supabase";

type Choice = { section_id: string; subject_id: string; label: string };
type Period = { id: string; section_id: string; subject_id: string; starts_at: string; ends_at: string };
type Homework = { id: string; section_id: string; subject_id: string; title: string; due_date: string };

function Block({ title, to, empty, children }: { title: string; to: string; empty: string | false; children: ReactNode }) {
  return (
    <section className="space-y-1">
      <div className="flex justify-between">
        <h2 className="font-medium">{title}</h2>
        <Link to={to} className="text-sm text-primary underline">Open</Link>
      </div>
      <div className="divide-y rounded-md border bg-card text-sm">
        {empty ? <p className="px-3 py-2 text-muted-foreground">{empty}</p> : children}
      </div>
    </section>
  );
}

export function TeacherDashboard() {
  const [data, setData] = useState<{ choices: Choice[]; periods: Period[]; homework: Homework[] } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kathmandu" });
      const weekday = new Date(`${today}T00:00:00Z`).getUTCDay();
      const [c, p, h] = await Promise.all([
        supabase.rpc("marks_options"),
        supabase.from("periods").select("*").eq("weekday", weekday).order("starts_at"),
        supabase.from("homework").select("*").gte("due_date", today).order("due_date").limit(5),
      ]);
      const failed = c.error ?? p.error ?? h.error;
      if (failed) return setError(failed.message);
      setData({ choices: c.data as Choice[], periods: p.data as Period[], homework: h.data as Homework[] });
    }
    void load();
  }, []);

  if (error) return <p role="alert" className="text-sm text-destructive">{error}</p>;
  if (!data) return <p className="text-sm">Loading…</p>;

  const label = (x: { section_id: string; subject_id: string }) =>
    data.choices.find((c) => c.section_id === x.section_id && c.subject_id === x.subject_id)?.label;

  return (
    <div className="max-w-2xl space-y-5">
      <Block title="Today's classes" to="/timetable" empty={!data.periods.length && "No classes today."}>
        {data.periods.map((p) => (
          <div key={p.id} className="flex gap-4 px-3 py-2">
            <span className="tabular-nums text-muted-foreground">{p.starts_at.slice(0, 5)}–{p.ends_at.slice(0, 5)}</span>
            <span>{label(p)}</span>
          </div>
        ))}
      </Block>
      <Block title="My subjects" to="/attendance" empty={!data.choices.length && "Nothing is assigned to you yet."}>
        {data.choices.map((c) => <p key={c.label} className="px-3 py-2">{c.label}</p>)}
      </Block>
      <Block title="Homework due" to="/homework" empty={!data.homework.length && "No upcoming homework."}>
        {data.homework.map((h) => (
          <div key={h.id} className="flex justify-between gap-3 px-3 py-2">
            <span>{h.title} <span className="text-muted-foreground">· {label(h)}</span></span>
            <span className="whitespace-nowrap">{h.due_date}</span>
          </div>
        ))}
      </Block>
    </div>
  );
}