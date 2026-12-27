create table public.classes (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default private.my_school() references public.schools(id),
  name text not null check (btrim(name) <> ''),
  unique (school_id, name),
  unique (id, school_id)
);

create table public.sections (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default private.my_school(),
  class_id uuid not null,
  name text not null check (btrim(name) <> ''),
  unique (class_id, name),
  unique (id, school_id),
  foreign key (class_id, school_id) references public.classes(id, school_id) on delete restrict
);

create table public.students (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default private.my_school(),
  section_id uuid not null,
  admission_no text not null check (btrim(admission_no) <> ''),
  roll_no int check (roll_no > 0),
  full_name text not null check (btrim(full_name) <> ''),
  gender text not null check (gender in ('female','male','other')),
  date_of_birth date not null check (date_of_birth < current_date),
  guardian_name text not null,
  guardian_phone text not null,
  status text not null default 'active' check (status in ('active','left','graduated')),
  admitted_on date not null default current_date,
  unique (school_id, admission_no),
  foreign key (section_id, school_id) references public.sections(id, school_id) on delete restrict
);
create index students_section_idx on public.students (section_id);
create index students_name_idx on public.students (school_id, full_name);
create unique index students_roll_idx on public.students (section_id, roll_no) where status = 'active';

alter table public.classes enable row level security;
alter table public.sections enable row level security;
alter table public.students enable row level security;
revoke all on public.classes, public.sections, public.students from anon, authenticated;
grant select, insert, update, delete on public.classes, public.sections to authenticated;
grant select, insert, update on public.students to authenticated;

create policy classes_read on public.classes for select to authenticated
  using (school_id = private.my_school());
create policy classes_admin on public.classes for all to authenticated
  using (school_id = private.my_school() and private.my_role() = 'school_admin')
  with check (school_id = private.my_school() and private.my_role() = 'school_admin');
create policy sections_read on public.sections for select to authenticated
  using (school_id = private.my_school());
create policy sections_admin on public.sections for all to authenticated
  using (school_id = private.my_school() and private.my_role() = 'school_admin')
  with check (school_id = private.my_school() and private.my_role() = 'school_admin');
create policy students_read on public.students for select to authenticated
  using (school_id = private.my_school() and private.my_role() in ('school_admin','teacher'));
create policy students_admin on public.students for all to authenticated
  using (school_id = private.my_school() and private.my_role() = 'school_admin')
  with check (school_id = private.my_school() and private.my_role() = 'school_admin');