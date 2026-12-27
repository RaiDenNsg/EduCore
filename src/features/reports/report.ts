import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Point = { label: string; value: number };
export type Report = {
  students: number; teachers: number; marked: number; present: number; booksOut: number;
  attendance: Point[]; collections: Point[];
  dues: { name: string; number: string; due: number }[];
  results: (Point & { entries: number })[];
};

export function useReport(examId = "") {
  const [data, setData] = useState<Report | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    supabase.rpc("school_report", { exam_ref: examId || null }).then(({ data, error }) => {
      if (!active) return;
      setError(error?.message ?? "");
      if (data) setData(data as Report);
    });
    return () => { active = false; };
  }, [examId]);

  return { data, error };
}