import { useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/lib/supabase";
import { AuthContext, type Profile } from "./auth-context";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [userId, setUserId] = useState<string | null | undefined>(undefined);
  const [result, setResult] = useState<{ id: string; profile: Profile | null } | null>(null);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setUserId(session?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    supabase.from("profiles").select("id, school_id, role, full_name, email").eq("id", userId).single()
      .then(({ data, error }) => {
        if (error) console.error(error);
        if (active) setResult({ id: userId, profile: data as Profile | null });
      });
    return () => { active = false; };
  }, [userId]);

  const loading = userId === undefined || (!!userId && result?.id !== userId);
  const profile = userId && result?.id === userId ? result.profile : null;

  return <AuthContext.Provider value={{ profile, loading, signedIn: !!userId }}>{children}</AuthContext.Provider>;
}