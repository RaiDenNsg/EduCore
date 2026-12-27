import { useEffect, useState } from "react";
import { useAuth } from "@/features/auth/auth-context";
import { supabase } from "@/lib/supabase";

export function SchoolName() {
  const schoolId = useAuth().profile?.school_id;
  const [name, setName] = useState("");

  useEffect(() => {
    if (!schoolId) return;
    supabase.from("schools").select("name").eq("id", schoolId).single()
      .then(({ data }) => setName(data?.name ?? ""));
  }, [schoolId]);

  return <>{name}</>;
}