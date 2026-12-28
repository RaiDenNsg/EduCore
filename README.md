# EduCore

A school management system built with React, TypeScript, Vite, Tailwind CSS, shadcn/ui and Supabase.

## Features
- Role-based access for school admins, teachers, students and parents, enforced with Row Level Security
- Students, staff, classes, sections and subjects
- Student and staff attendance
- Timetable and homework
- Exams, marks and printable report cards
- Fees, part payments and receipts
- Library, notices, reports and dashboard

## Setup
1. `npm install`
2. Create a Supabase project and turn off public sign-ups.
3. Run `supabase/migrations/0001_auth_foundation.sql` in the SQL Editor.
4. Add an admin user under Authentication, then run (with that email):
   ```sql
   with s as (
     insert into public.schools (name, code) values ('KIST College & SS','KIST') returning id
   )
   update public.profiles set role = 'school_admin', school_id = s.id
   from s where email = 'admin@example.com';
   ```
5. Run migrations `0002` to `0011` in order.
6. Run `supabase/seed.sql` for demo students.
7. Create `.env.local`:
   ```
   VITE_SUPABASE_URL=your_project_url
   VITE_SUPABASE_ANON_KEY=your_publishable_key
   ```
8. `npm run dev`

## Demo data
`supabase/demo_data.sql` adds attendance, marks and payments. Before running it, create teaching assignments, an exam named `First Terminal` and a `Tuition` fee in the app.

## Logins
Create users in Supabase Authentication, then link them:
- Teachers: **Staff → Link**
- Students and parents: **Portal access**

## Known limitations
- No Super Admin screens
- Homework has no online submission
- No academic years or student promotion; fee dues follow the current class
- Simplified letter grading
- zzzz
