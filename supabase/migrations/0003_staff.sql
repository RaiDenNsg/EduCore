create table public.staff (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default private.my_school() references public.schools(id),
  profile_id uuid unique references public.profiles(id) on delete set null,
  employee_no text not null check (btrim(employee_no) <> ''),
  full_name text not null check (btrim(full_name) <> ''),
  kind text not null check (kind in ('teacher','staff')),
  designation text not null,
  email text not null,
  phone text not null,
  status text not null default 'active' check (status in ('active','left')),
  unique (school_id, employee_no),
  unique (id, school_id)
);

create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default private.my_school() references public.schools(id),
  code text not null check (btrim(code) <> ''),
  name text not null check (btrim(name) <> ''),
  unique (school_id, code),
  unique (id, school_id)
);

create table public.teaching_assignments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default private.my_school(),
  section_id uuid not null,
  subject_id uuid not null,
  staff_id uuid not null,
  unique (section_id, subject_id),
  foreign key (section_id, school_id) references public.sections(id, school_id) on delete cascade,
  foreign key (subject_id, school_id) references public.subjects(id, school_id) on delete cascade,
  foreign key (staff_id, school_id) references public.staff(id, school_id) on delete cascade
);
create index teaching_staff_idx on public.teaching_assignments (staff_id);

do $$ declare t text; begin
  foreach t in array array['staff','subjects','teaching_assignments'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format($p$create policy %I on public.%I for all to authenticated
      using (school_id = private.my_school() and private.my_role() = 'school_admin')
      with check (school_id = private.my_school() and private.my_role() = 'school_admin')$p$, t || '_admin', t);
  end loop;
end $$;

create policy subjects_read on public.subjects for select to authenticated
  using (school_id = private.my_school());

create function private.teaches(section uuid) returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (
  select 1 from public.teaching_assignments a
  join public.staff s on s.id = a.staff_id
  where a.section_id = section and s.profile_id = auth.uid() and s.status = 'active'
) $$;

drop policy students_read on public.students;
create policy students_read on public.students for select to authenticated
  using (school_id = private.my_school() and private.my_role() = 'teacher' and private.teaches(section_id));

-- Gives an existing, unassigned login the teacher role
create function public.link_teacher_account(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare t public.staff; account uuid;
begin
  select * into t from public.staff where id = target and school_id = private.my_school();
  if private.my_role() is distinct from 'school_admin' or t.id is null or t.kind <> 'teacher' then
    raise exception 'Not allowed';
  end if;
  select id into account from public.profiles where lower(email) = lower(t.email) and role is null;
  if account is null then raise exception 'No unassigned login exists for %', t.email; end if;
  update public.profiles set role = 'teacher', school_id = t.school_id, full_name = t.full_name where id = account;
  update public.staff set profile_id = account where id = t.id;
end $$;
revoke execute on function public.link_teacher_account(uuid) from public, anon;
grant execute on function public.link_teacher_account(uuid) to authenticated;

with s as (select id from public.schools where code = 'KIST')
insert into public.staff (school_id, employee_no, full_name, kind, designation, email, phone)
select s.id, v.* from s, (values
  ('T001','Ramesh Adhikari','teacher','Physics Lecturer','ramesh@example.com','9800000001'),
  ('T002','Sunita Maharjan','teacher','English Lecturer','sunita@example.com','9800000002'),
  ('S001','Hari Bhandari','staff','Accountant','hari@example.com','9800000003')
) v;

insert into public.subjects (school_id, code, name)
select id, v.* from public.schools, (values ('PHY','Physics'), ('ENG','English'), ('ACC','Accountancy')) v
where schools.code = 'KIST';