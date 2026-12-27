import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { selectClass } from "@/features/students/StudentForm";
import { supabase } from "@/lib/supabase";

type Book = { id: string; title: string; author: string; copies: number };
type Loan = { id: string; book_id: string; due_on: string; books: { title: string }; students: { full_name: string; admission_no: string } };

export function LibraryPage() {
  const [books, setBooks] = useState<Book[]>([]);
  const [students, setStudents] = useState<{ id: string; full_name: string; admission_no: string }[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kathmandu" });

  const load = useCallback(async () => {
    const [b, s, l] = await Promise.all([
      supabase.from("books").select("*").order("title"),
      supabase.from("students").select("id, full_name, admission_no").eq("status", "active").order("full_name"),
      supabase.from("loans").select("id, book_id, due_on, books(title), students(full_name, admission_no)")
        .is("returned_on", null).order("due_on"),
    ]);
    const failed = b.error ?? s.error ?? l.error;
    if (failed) return setError(failed.message);
    setBooks(b.data as Book[]);
    setStudents(s.data!);
    setLoans(l.data as unknown as Loan[]);
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function add(e: FormEvent<HTMLFormElement>, table: "books" | "loans") {
    e.preventDefault();
    const form = e.currentTarget;
    const { error } = await supabase.from(table).insert(Object.fromEntries(new FormData(form)) as never);
    setError(error ? (error.code === "23505" ? "This student already has that book." : error.message) : "");
    if (!error) { form.reset(); await load(); }
  }

  async function giveBack(id: string) {
    const { error } = await supabase.from("loans").update({ returned_on: today }).eq("id", id);
    setError(error?.message ?? "");
    await load();
  }

  const available = (b: Book) => b.copies - loans.filter((l) => l.book_id === b.id).length;
  const shown = books.filter((b) => `${b.title} ${b.author}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-lg font-semibold">Library</h1>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      <form onSubmit={(e) => add(e, "books")} className="flex flex-wrap gap-2 sm:flex-nowrap">
        <Input name="title" required placeholder="Book title" aria-label="Book title" />
        <Input name="author" required placeholder="Author" aria-label="Author" />
        <Input name="copies" type="number" min={1} required placeholder="Copies" aria-label="Copies" className="w-24 shrink-0" />
        <Button type="submit">Add book</Button>
      </form>

      <form onSubmit={(e) => add(e, "loans")} className="flex flex-wrap gap-2 sm:flex-nowrap">
        <select name="book_id" required aria-label="Book" className={selectClass}>
          <option value="">Book</option>
          {books.filter((b) => available(b) > 0).map((b) => <option key={b.id} value={b.id}>{b.title}</option>)}
        </select>
        <select name="student_id" required aria-label="Student" className={selectClass}>
          <option value="">Student</option>
          {students.map((s) => <option key={s.id} value={s.id}>{s.full_name} ({s.admission_no})</option>)}
        </select>
        <Input name="due_on" type="date" min={today} required aria-label="Due date" className="w-40 shrink-0" />
        <Button type="submit">Issue</Button>
      </form>

      <h2 className="font-medium">Issued books</h2>
      <div className="divide-y rounded-md border bg-card text-sm">
        {loans.map((l) => (
          <div key={l.id} className="flex flex-wrap gap-3 px-3 py-2">
            <span className="font-medium">{l.books.title}</span>
            <span>{l.students.full_name} ({l.students.admission_no})</span>
            <span className={`ml-auto ${l.due_on < today ? "text-destructive" : "text-muted-foreground"}`}>Due {l.due_on}</span>
            <button onClick={() => giveBack(l.id)} className="text-primary underline">Return</button>
          </div>
        ))}
        {!loans.length && <p className="px-3 py-2 text-muted-foreground">No books are issued.</p>}
      </div>

      <h2 className="font-medium">Catalogue</h2>
      <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search title or author" aria-label="Search books" className="max-w-xs" />
      <div className="divide-y rounded-md border bg-card text-sm">
        {shown.map((b) => (
          <div key={b.id} className="flex gap-3 px-3 py-2">
            <span className="font-medium">{b.title}</span>
            <span className="text-muted-foreground">{b.author}</span>
            <span className="ml-auto">{available(b)} of {b.copies} available</span>
          </div>
        ))}
        {!shown.length && <p className="px-3 py-2 text-muted-foreground">No books found.</p>}
      </div>
    </div>
  );
}