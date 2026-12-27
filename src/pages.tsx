import {
  BookOpen, Briefcase, CalendarCheck, ChartColumn, Clock, GraduationCap, KeyRound, LayoutDashboard,
  Library, Megaphone, NotebookPen, Settings, Shapes, Users, Wallet,
} from "lucide-react";
import { AttendancePage } from "@/features/attendance/AttendancePage";
import type { Role } from "@/features/auth/auth-context";
import { ClassesPage } from "@/features/classes/ClassesPage";
import { DashboardPage } from "@/features/dashboard/DashboardPage";
import { ExamsPage } from "@/features/exams/ExamsPage";
import { FeesPage } from "@/features/fees/FeesPage";
import { HomeworkPage } from "@/features/homework/HomeworkPage";
import { LibraryPage } from "@/features/library/LibraryPage";
import { NoticesPage } from "@/features/notices/NoticesPage";
import { AccessPage } from "@/features/portal/AccessPage";
import { ReportsPage } from "@/features/reports/ReportsPage";
import { SchoolSettingsPage } from "@/features/school/SchoolSettingsPage";
import { StaffPage } from "@/features/staff/StaffPage";
import { StudentsPage } from "@/features/students/StudentsPage";
import { SubjectsPage } from "@/features/subjects/SubjectsPage";
import { TimetablePage } from "@/features/timetable/TimetablePage";

const admin: Role[] = ["school_admin"];
const academic: Role[] = ["school_admin", "teacher"];

export const pages: { path: string; label: string; icon: typeof Settings; roles?: Role[]; element: React.ReactNode }[] = [
  { path: "/", label: "Dashboard", icon: LayoutDashboard, element: <DashboardPage /> },
  { path: "/students", label: "Students", icon: Users, roles: academic, element: <StudentsPage /> },
  { path: "/attendance", label: "Attendance", icon: CalendarCheck, roles: academic, element: <AttendancePage /> },
  { path: "/timetable", label: "Timetable", icon: Clock, roles: academic, element: <TimetablePage /> },
  { path: "/homework", label: "Homework", icon: NotebookPen, roles: academic, element: <HomeworkPage /> },
  { path: "/exams", label: "Exams", icon: GraduationCap, roles: academic, element: <ExamsPage /> },
  { path: "/notices", label: "Notices", icon: Megaphone, element: <NoticesPage /> },
  { path: "/fees", label: "Fees", icon: Wallet, roles: admin, element: <FeesPage /> },
  { path: "/library", label: "Library", icon: Library, roles: admin, element: <LibraryPage /> },
  { path: "/reports", label: "Reports", icon: ChartColumn, roles: admin, element: <ReportsPage /> },
  { path: "/staff", label: "Staff", icon: Briefcase, roles: admin, element: <StaffPage /> },
  { path: "/classes", label: "Classes", icon: Shapes, roles: admin, element: <ClassesPage /> },
  { path: "/subjects", label: "Subjects", icon: BookOpen, roles: admin, element: <SubjectsPage /> },
  { path: "/access", label: "Portal access", icon: KeyRound, roles: admin, element: <AccessPage /> },
  { path: "/settings", label: "School settings", icon: Settings, roles: admin, element: <SchoolSettingsPage /> },
];