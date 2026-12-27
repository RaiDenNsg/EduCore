alter table public.students add constraint students_id_school_key unique (id, school_id);

create table public.student_attendance (
  school_id uuid not null default private.my_school(),
  person_id uuid not null,
  date date not null check (date <= (now() at time zone 'Asia/Kathmandu')::date),
  status text not null check (status in ('present','absent','late','leave')),
  primary key (person_id, date),
  foreign key (person_id, school_id) references public.students(id, school_id) on delete cascade
);

create table public.staff_attendance (
  school_id uuid not null default private.my_school(),
  person_id uuid not null,
  date date not null check (date <= (now() at time zone 'Asia/Kathmandu')::date),
  status text not null check (status in ('present','absent','late','leave')),
  primary key (person_id, date),
  foreign key (person_id, school_id) references public.staff(id, school_id) on delete cascade
);

alter table public.student_attendance enable row level security;
alter table public.staff_attendance enable row level security;
revoke all on public.student_attendance, public.staff_attendance from anon, authenticated;
grant select, insert, update on public.student_attendance, public.staff_attendance to authenticated;

create policy student_attendance_access on public.student_attendance for all to authenticated
  using (school_id = private.my_school() and (private.my_role() = 'school_admin'
    or (private.my_role() = 'teacher' and exists (
      select 1 from public.students s where s.id = person_id and private.teaches(s.section_id)))))
  with check (school_id = private.my_school() and (private.my_role() = 'school_admin'
    or (private.my_role() = 'teacher' and exists (
      select 1 from public.students s where s.id = person_id and private.teaches(s.section_id)))));

create policy staff_attendance_admin on public.staff_attendance for all to authenticated
  using (school_id = private.my_school() and private.my_role() = 'school_admin')
  with check (school_id = private.my_school() and private.my_role() = 'school_admin');

create function public.attendance_sections() returns table (id uuid, label text)
language sql stable security definer set search_path = '' as $$
  select s.id, c.name || ' · ' || s.name
  from public.sections s join public.classes c on c.id = s.class_id
  where s.school_id = private.my_school()
    and (private.my_role() = 'school_admin' or (private.my_role() = 'teacher' and private.teaches(s.id)))
  order by 2
$$;
revoke execute on function public.attendance_sections() from public, anon;
grant execute on function public.attendance_sections() to authenticated;