import { BookOpen, Briefcase, CalendarCheck, GraduationCap, LayoutDashboard, Settings, Shapes, Users, Wallet } from "lucide-react";
import { AttendancePage } from "@/features/attendance/AttendancePage";
import type { Role } from "@/features/auth/auth-context";
import { ClassesPage } from "@/features/classes/ClassesPage";
import { DashboardPage } from "@/features/dashboard/DashboardPage";
import { ExamsPage } from "@/features/exams/ExamsPage";
import { FeesPage } from "@/features/fees/FeesPage";
import { SchoolSettingsPage } from "@/features/school/SchoolSettingsPage";
import { StaffPage } from "@/features/staff/StaffPage";
import { StudentsPage } from "@/features/students/StudentsPage";
import { SubjectsPage } from "@/features/subjects/SubjectsPage";

const admin: Role[] = ["school_admin"];
const academic: Role[] = ["school_admin", "teacher"];

export const pages: { path: string; label: string; icon: typeof Settings; roles?: Role[]; element: React.ReactNode }[] = [
  { path: "/", label: "Dashboard", icon: LayoutDashboard, element: <DashboardPage /> },
  { path: "/students", label: "Students", icon: Users, roles: academic, element: <StudentsPage /> },
  { path: "/attendance", label: "Attendance", icon: CalendarCheck, roles: academic, element: <AttendancePage /> },
  { path: "/exams", label: "Exams", icon: GraduationCap, roles: academic, element: <ExamsPage /> },
  { path: "/fees", label: "Fees", icon: Wallet, roles: admin, element: <FeesPage /> },
  { path: "/staff", label: "Staff", icon: Briefcase, roles: admin, element: <StaffPage /> },
  { path: "/classes", label: "Classes", icon: Shapes, roles: admin, element: <ClassesPage /> },
  { path: "/subjects", label: "Subjects", icon: BookOpen, roles: admin, element: <SubjectsPage /> },
  { path: "/settings", label: "School settings", icon: Settings, roles: admin, element: <SchoolSettingsPage /> },
];