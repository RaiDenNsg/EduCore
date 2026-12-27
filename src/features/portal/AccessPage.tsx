import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { selectClass } from "@/features/students/StudentForm";
import { supabase } from "@/lib/supabase";

export function AccessPage() {
  const [students, setStudents] = useState<{ id: string; full_name: string; admission_no: string }[]>([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    supabase.from("students").select("id, full_name, admission_no").eq("status", "active").order("full_name")
      .then(({ data, error }) => {
        if (error) setMessage(error.message);
        else setStudents(data);
      });
  }, []);

  async function link(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const { error } = await supabase.rpc("link_portal_account", Object.fromEntries(new FormData(form)) as never);
    setMessage(error ? error.message : "Login linked.");
    if (!error) form.reset();
  }

  return (
    <form onSubmit={link} className="max-w-md space-y-3">
      <h1 className="text-lg font-semibold">Portal access</h1>
      <p className="text-sm text-muted-foreground">Create the login in Supabase Authentication first, then link it here.</p>
      <select name="student" required aria-label="Student" className={selectClass}>
        <option value="">Select student</option>
        {students.map((s) => <option key={s.id} value={s.id}>{s.full_name} ({s.admission_no})</option>)}
      </select>
      <select name="kind" aria-label="Account type" className={selectClass}>
        <option value="student">Student</option>
        <option value="parent">Parent</option>
      </select>
      <Input name="login_email" type="email" required placeholder="Login email" aria-label="Login email" />
      <Button type="submit">Link login</Button>
      <p role="status" className="text-sm">{message}</p>
    </form>
  );
}