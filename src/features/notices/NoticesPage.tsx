import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/features/auth/auth-context";
import { selectClass } from "@/features/students/StudentForm";
import { supabase } from "@/lib/supabase";

type Notice = { id: string; title: string; body: string; audience: string; created_at: string };

export function NoticesPage() {
  const isAdmin = useAuth().profile?.role === "school_admin";
  const [rows, setRows] = useState<Notice[]>([]);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await supabase.from("notices").select("*").order("created_at", { ascending: false }).limit(50);
    if (error) setError(error.message);
    else setRows(data as Notice[]);
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const { error } = await supabase.from("notices").insert(Object.fromEntries(new FormData(form)) as never);
    setError(error?.message ?? "");
    if (!error) { form.reset(); await load(); }
  }

  async function remove(id: string) {
    const { error } = await supabase.from("notices").delete().eq("id", id);
    setError(error?.message ?? "");
    await load();
  }

  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-lg font-semibold">Notices</h1>
      {isAdmin && (
        <form onSubmit={add} className="space-y-2 rounded-md border bg-card p-4">
          <div className="flex gap-2">
            <Input name="title" required pattern=".*\S.*" placeholder="Title" aria-label="Title" />
            <select name="audience" aria-label="Audience" className={selectClass.replace("w-full", "w-36")}>
              <option value="all">Everyone</option><option value="teachers">Teachers</option>
              <option value="students">Students</option><option value="parents">Parents</option>
            </select>
          </div>
          <textarea name="body" required rows={3} placeholder="Message" aria-label="Message"
            className="w-full rounded-md border border-input bg-card p-2 text-sm" />
          <Button type="submit">Publish</Button>
        </form>
      )}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="divide-y rounded-md border bg-card text-sm">
        {rows.map((n) => (
          <article key={n.id} className="p-3">
            <div className="flex justify-between gap-3">
              <h2 className="font-medium">{n.title}</h2>
              <span className="text-muted-foreground">{new Date(n.created_at).toLocaleDateString("en-GB")}</span>
            </div>
            <p className="whitespace-pre-wrap">{n.body}</p>
            {isAdmin && <button onClick={() => remove(n.id)} className="text-destructive underline">Remove</button>}
          </article>
        ))}
        {!rows.length && <p className="p-3 text-muted-foreground">No notices yet.</p>}
      </div>
    </div>
  );
}