import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/lib/supabase";

type ClassRow = { id: string; name: string; sections: { id: string; name: string }[] };

export function ClassesPage() {
  const [classes, setClasses] = useState<ClassRow[]>([]);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await supabase.from("classes").select("id, name, sections(id, name)").order("name");
    if (error) setError(error.message);
    else setClasses(data as ClassRow[]);
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function add(e: FormEvent<HTMLFormElement>, table: "classes" | "sections", extra = {}) {
    e.preventDefault();
    const form = e.currentTarget;
    const name = String(new FormData(form).get("name")).trim();
    if (!name) return;
    const { error } = await supabase.from(table).insert({ name, ...extra });
    setError(error ? (error.code === "23505" ? `"${name}" already exists.` : error.message) : "");
    if (!error) { form.reset(); await load(); }
  }

  async function removeSection(id: string) {
    const { error } = await supabase.from("sections").delete().eq("id", id);
    setError(error ? (error.code === "23503" ? "This section has students and can't be removed." : error.message) : "");
    await load();
  }

  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-lg font-semibold">Classes and sections</h1>
      <form onSubmit={(e) => add(e, "classes")} className="flex gap-2">
        <Input name="name" placeholder="New class, e.g. Class 11" aria-label="Class name" />
        <Button type="submit">Add class</Button>
      </form>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="divide-y rounded-md border bg-card">
        {classes.map((c) => (
          <div key={c.id} className="flex flex-wrap items-center gap-2 p-3 text-sm">
            <span className="w-28 font-medium">{c.name}</span>
            {c.sections.map((s) => (
              <span key={s.id} className="rounded border px-2 py-1">
                {s.name}
                <button onClick={() => removeSection(s.id)} aria-label={`Remove ${s.name}`}
                  className="ml-2 text-muted-foreground hover:text-destructive">×</button>
              </span>
            ))}
            <form onSubmit={(e) => add(e, "sections", { class_id: c.id })} className="ml-auto flex gap-2">
              <Input name="name" placeholder="Section" aria-label={`New section in ${c.name}`} className="w-32" />
              <Button type="submit" variant="outline">Add</Button>
            </form>
          </div>
        ))}
        {!classes.length && <p className="p-3 text-sm text-muted-foreground">No classes yet.</p>}
      </div>
    </div>
  );
}