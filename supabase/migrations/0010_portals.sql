alter table public.students add column profile_id uuid unique references public.profiles(id) on delete set null;

create table public.guardians (
  parent_id uuid not null references public.profiles(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  primary key (parent_id, student_id)
);
alter table public.guardians enable row level security;
revoke all on public.guardians from anon, authenticated;

create function private.my_student(student uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.students s
    where s.id = student and s.school_id = private.my_school()
      and ((private.my_role() = 'student' and s.profile_id = auth.uid())
        or (private.my_role() = 'parent' and exists (
          select 1 from public.guardians g where g.student_id = s.id and g.parent_id = auth.uid()))))
$$;

create function private.my_section(section uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.students s
    where s.section_id = section and s.status = 'active' and private.my_student(s.id))
$$;

create policy students_portal on public.students for select to authenticated using (private.my_student(id));
create policy attendance_portal on public.student_attendance for select to authenticated using (private.my_student(person_id));
create policy payments_portal on public.payments for select to authenticated using (private.my_student(student_id));
create policy loans_portal on public.loans for select to authenticated using (private.my_student(student_id));
create policy books_portal on public.books for select to authenticated
  using (exists (select 1 from public.loans l where l.book_id = books.id and private.my_student(l.student_id)));
create policy periods_portal on public.periods for select to authenticated using (private.my_section(section_id));
create policy homework_portal on public.homework for select to authenticated using (private.my_section(section_id));
create policy assignments_portal on public.teaching_assignments for select to authenticated using (private.my_section(section_id));
create policy fees_portal on public.fees for select to authenticated
  using (exists (select 1 from public.students st join public.sections se on se.id = st.section_id
    where se.class_id = fees.class_id and private.my_student(st.id)));
create policy exams_portal on public.exams for select to authenticated
  using (published and school_id = private.my_school() and private.my_role() in ('student','parent'));
create policy marks_portal on public.marks for select to authenticated
  using (private.my_student(student_id)
    and exists (select 1 from public.exams e where e.id = exam_id and e.published));

create function public.link_portal_account(student uuid, login_email text, kind text) returns void
language plpgsql security definer set search_path = '' as $$
declare st public.students; account public.profiles;
begin
  select * into st from public.students where id = student and school_id = private.my_school();
  if private.my_role() is distinct from 'school_admin' or st.id is null or kind not in ('student','parent') then
    raise exception 'Not allowed';
  end if;
  select * into account from public.profiles where lower(email) = lower(btrim(login_email));
  if account.id is null then raise exception 'No login exists with that email'; end if;
  if account.role is not null and not
    (kind = 'parent' and account.role = 'parent' and account.school_id = st.school_id) then
    raise exception 'That login is already in use';
  end if;
  if kind = 'student' then
    if st.profile_id is not null then raise exception 'This student already has a login'; end if;
    update public.profiles set role = 'student', school_id = st.school_id, full_name = st.full_name where id = account.id;
    update public.students set profile_id = account.id where id = st.id;
  else
    update public.profiles set role = 'parent', school_id = st.school_id,
      full_name = case when account.role is null then st.guardian_name else full_name end
      where id = account.id;
    insert into public.guardians values (account.id, st.id) on conflict do nothing;
  end if;
end $$;
revoke execute on function public.link_portal_account(uuid, text, text) from public, anon;
grant execute on function public.link_portal_account(uuid, text, text) to authenticated;