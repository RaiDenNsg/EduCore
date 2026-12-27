create table public.periods (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default private.my_school() references public.schools(id),
  section_id uuid not null,
  subject_id uuid not null,
  weekday int not null check (weekday between 0 and 5), -- 0 = Sunday
  starts_at time not null,
  ends_at time not null check (ends_at > starts_at),
  foreign key (section_id, subject_id)
    references public.teaching_assignments(section_id, subject_id) on delete cascade
);
create index periods_section_idx on public.periods (section_id, weekday);

create function private.check_period() returns trigger
language plpgsql security definer set search_path = '' as $$
declare teacher uuid;
begin
  perform pg_advisory_xact_lock(hashtext(new.school_id::text));
  select staff_id into teacher from public.teaching_assignments
    where section_id = new.section_id and subject_id = new.subject_id and school_id = new.school_id;
  if teacher is null then raise exception 'Invalid teaching assignment'; end if;
  if exists (
    select 1 from public.periods p
    join public.teaching_assignments a on a.section_id = p.section_id and a.subject_id = p.subject_id
    where p.id <> new.id and p.weekday = new.weekday
      and p.starts_at < new.ends_at and new.starts_at < p.ends_at
      and (p.section_id = new.section_id or a.staff_id = teacher)
  ) then raise exception 'The section or teacher already has a class at this time'; end if;
  return new;
end $$;
create trigger periods_check before insert or update on public.periods
for each row execute function private.check_period();

create table public.homework (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default private.my_school(),
  section_id uuid not null,
  subject_id uuid not null,
  title text not null check (btrim(title) <> ''),
  details text not null default '',
  due_date date not null,
  created_at timestamptz not null default now(),
  foreign key (section_id, school_id) references public.sections(id, school_id) on delete cascade,
  foreign key (subject_id, school_id) references public.subjects(id, school_id) on delete restrict
);
create index homework_section_idx on public.homework (section_id, due_date);

create function private.teaches_assignment(section uuid, subject uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.teaching_assignments a
    join public.staff s on s.id = a.staff_id
    where a.section_id = section and a.subject_id = subject
      and s.profile_id = auth.uid() and s.status = 'active')
$$;

alter table public.periods enable row level security;
alter table public.homework enable row level security;
revoke all on public.periods, public.homework from anon, authenticated;
grant select, insert, update, delete on public.periods, public.homework to authenticated;

create policy periods_admin on public.periods for all to authenticated
  using (school_id = private.my_school() and private.my_role() = 'school_admin')
  with check (school_id = private.my_school() and private.my_role() = 'school_admin');
create policy periods_teacher on public.periods for select to authenticated
  using (private.teaches_assignment(section_id, subject_id));

create policy homework_admin on public.homework for all to authenticated
  using (school_id = private.my_school() and private.my_role() = 'school_admin')
  with check (school_id = private.my_school() and private.my_role() = 'school_admin');
create policy homework_teacher on public.homework for all to authenticated
  using (school_id = private.my_school() and private.my_role() = 'teacher'
    and private.teaches_assignment(section_id, subject_id))
  with check (school_id = private.my_school() and private.my_role() = 'teacher'
    and private.teaches_assignment(section_id, subject_id));