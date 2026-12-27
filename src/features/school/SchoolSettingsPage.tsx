import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/features/auth/auth-context";
import { supabase } from "@/lib/supabase";

const schema = z.object({
  name: z.string().trim().min(2, "School name is required"),
  address: z.string().trim(),
  phone: z.string().trim(),
});
type Values = z.infer<typeof schema>;

const fields = [["name", "School name"], ["address", "Address"], ["phone", "Phone"]] as const;

export function SchoolSettingsPage() {
  const schoolId = useAuth().profile!.school_id!;
  const [status, setStatus] = useState("");
  const [ready, setReady] = useState(false);
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } =
    useForm<Values>({ resolver: zodResolver(schema) });

  useEffect(() => {
    supabase.from("schools").select("name, address, phone").eq("id", schoolId).single()
      .then(({ data, error }) => {
        if (error) return setStatus(error.message);
        reset({ name: data.name, address: data.address ?? "", phone: data.phone ?? "" });
        setReady(true);
      });
  }, [schoolId, reset]);

  const onSubmit = handleSubmit(async (values) => {
    setStatus("");
    const { error } = await supabase.from("schools").update(values).eq("id", schoolId).select("id").single();
    setStatus(error ? error.message : "Changes saved.");
  });

  return (
    <form onSubmit={onSubmit} noValidate className="max-w-md space-y-4">
      <h1 className="text-lg font-semibold">School settings</h1>
      {fields.map(([name, label]) => (
        <div key={name} className="space-y-1.5">
          <Label htmlFor={name}>{label}</Label>
          <Input id={name} disabled={!ready} {...register(name)} />
          {errors[name] && <p className="text-sm text-destructive">{errors[name].message}</p>}
        </div>
      ))}
      <Button type="submit" disabled={!ready || isSubmitting}>{isSubmitting ? "Saving…" : "Save changes"}</Button>
      <p role="status" className="text-sm text-muted-foreground">{status}</p>
    </form>
  );
}