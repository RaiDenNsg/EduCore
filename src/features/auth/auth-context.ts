import { createContext, useContext } from "react";

export type Role = "super_admin" | "school_admin" | "teacher" | "student" | "parent";
export type Profile = { id: string; school_id: string | null; role: Role | null; full_name: string; email: string };

export const AuthContext = createContext<{ profile: Profile | null; loading: boolean; signedIn: boolean } | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}