create table public.exams (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default private.my_school() references public.schools(id),
  name text not null check (btrim(name) <> ''),
  exam_date date not null,
  full_marks int not null default 100 check (full_marks > 0),
  published boolean not null default false,
  unique (school_id, name),
  unique (id, school_id)
);

create table public.marks (
  school_id uuid not null default private.my_school(),
  exam_id uuid not null,
  student_id uuid not null,
  subject_id uuid not null,
  obtained numeric(6,2) not null check (obtained >= 0),
  primary key (exam_id, student_id, subject_id),
  foreign key (exam_id, school_id) references public.exams(id, school_id) on delete cascade,
  foreign key (student_id, school_id) references public.students(id, school_id) on delete cascade,
  foreign key (subject_id, school_id) references public.subjects(id, school_id) on delete restrict
);
create index marks_student_idx on public.marks (student_id);

create function private.check_mark() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.obtained > (select full_marks from public.exams where id = new.exam_id) then
    raise exception 'Marks exceed full marks';
  end if;
  return new;
end $$;
create trigger marks_limit before insert or update on public.marks
for each row execute function private.check_mark();

create function private.teaches_subject(student uuid, subject uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.students st
    join public.teaching_assignments a on a.section_id = st.section_id
    join public.staff s on s.id = a.staff_id
    where st.id = student and a.subject_id = subject
      and s.profile_id = auth.uid() and s.status = 'active')
$$;

alter table public.exams enable row level security;
alter table public.marks enable row level security;
revoke all on public.exams, public.marks from anon, authenticated;
grant select, insert, update, delete on public.exams, public.marks to authenticated;

create policy exams_read on public.exams for select to authenticated
  using (school_id = private.my_school() and private.my_role() in ('school_admin','teacher'));
create policy exams_admin on public.exams for all to authenticated
  using (school_id = private.my_school() and private.my_role() = 'school_admin')
  with check (school_id = private.my_school() and private.my_role() = 'school_admin');

create policy marks_admin on public.marks for all to authenticated
  using (school_id = private.my_school() and private.my_role() = 'school_admin')
  with check (school_id = private.my_school() and private.my_role() = 'school_admin');
create policy marks_teacher_read on public.marks for select to authenticated
  using (private.my_role() = 'teacher' and private.teaches_subject(student_id, subject_id));
create policy marks_teacher_write on public.marks for all to authenticated
  using (private.my_role() = 'teacher' and private.teaches_subject(student_id, subject_id)
    and exists (select 1 from public.exams e where e.id = exam_id and not e.published))
  with check (school_id = private.my_school() and private.my_role() = 'teacher'
    and private.teaches_subject(student_id, subject_id)
    and exists (select 1 from public.exams e where e.id = exam_id and not e.published));

create function public.marks_options() returns table (section_id uuid, subject_id uuid, label text)
language sql stable security definer set search_path = '' as $$
  select a.section_id, a.subject_id, c.name || ' · ' || s.name || ' · ' || sub.name
  from public.teaching_assignments a
  join public.sections s on s.id = a.section_id
  join public.classes c on c.id = s.class_id
  join public.subjects sub on sub.id = a.subject_id
  join public.staff t on t.id = a.staff_id
  where a.school_id = private.my_school()
    and (private.my_role() = 'school_admin'
      or (private.my_role() = 'teacher' and t.profile_id = auth.uid() and t.status = 'active'))
  order by 3
$$;
revoke execute on function public.marks_options() from public, anon;
grant execute on function public.marks_options() to authenticated;