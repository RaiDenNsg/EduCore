import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/lib/supabase";

const required = z.string().trim().min(1, "Required");
const schema = z.object({
  admission_no: required,
  full_name: required,
  section_id: required,
  roll_no: z.string().regex(/^([1-9]\d*)?$/, "Enter a positive number"),
  gender: z.enum(["female", "male", "other"]),
  date_of_birth: required.refine((d) => new Date(d) < new Date(), "Must be in the past"),
  guardian_name: required,
  guardian_phone: z.string().trim().regex(/^\+?[\d\s-]{7,15}$/, "Enter a valid phone number"),
  status: z.enum(["active", "left", "graduated"]),
});
type Values = z.infer<typeof schema>;

export type Student = Omit<Values, "roll_no"> & { id: string; roll_no: number | null };
export type Option = { id: string; label: string };
export const selectClass = "h-8 w-full rounded-md border border-input bg-card px-2 text-sm";

const inputs = [
  ["admission_no", "Admission no.", "text"], ["full_name", "Full name", "text"],
  ["roll_no", "Roll no.", "number"], ["date_of_birth", "Date of birth", "date"],
  ["guardian_name", "Guardian name", "text"], ["guardian_phone", "Guardian phone", "tel"],
] as const;

export function StudentForm({ student, sections, onDone }: {
  student: Student | null; sections: Option[]; onDone: (saved: boolean) => void;
}) {
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: student
      ? { ...student, roll_no: student.roll_no?.toString() ?? "" }
      : { gender: "female", status: "active", section_id: "", roll_no: "" },
  });

  const onSubmit = handleSubmit(async ({ roll_no, ...values }) => {
    const row = { ...values, roll_no: roll_no ? Number(roll_no) : null };
    const query = student
      ? supabase.from("students").update(row).eq("id", student.id)
      : supabase.from("students").insert(row);
    const { error } = await query.select("id").single();
    if (error) {
      setError("root", { message: error.code === "23505" ? "Admission number or roll number is already in use." : error.message });
    } else onDone(true);
  });

  const message = (key: keyof Values) =>
    errors[key] && <p className="text-sm text-destructive">{errors[key]?.message}</p>;

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-3 rounded-md border bg-card p-4">
      <h2 className="font-medium">{student ? "Edit student" : "New admission"}</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {inputs.map(([name, label, type]) => (
          <div key={name} className="space-y-1">
            <Label htmlFor={name}>{label}</Label>
            <Input id={name} type={type} {...register(name)} />
            {message(name)}
          </div>
        ))}
        <div className="space-y-1">
          <Label htmlFor="section_id">Class and section</Label>
          <select id="section_id" className={selectClass} {...register("section_id")}>
            <option value="">Select</option>
            {sections.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
          {message("section_id")}
        </div>
        <div className="space-y-1">
          <Label htmlFor="gender">Gender</Label>
          <select id="gender" className={selectClass} {...register("gender")}>
            <option value="female">Female</option><option value="male">Male</option><option value="other">Other</option>
          </select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="status">Status</Label>
          <select id="status" className={selectClass} {...register("status")}>
            <option value="active">Active</option><option value="left">Left</option><option value="graduated">Graduated</option>
          </select>
        </div>
      </div>
      {errors.root && <p role="alert" className="text-sm text-destructive">{errors.root.message}</p>}
      <div className="flex gap-2">
        <Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Saving…" : "Save"}</Button>
        <Button type="button" variant="outline" onClick={() => onDone(false)}>Cancel</Button>
      </div>
    </form>
  );
}