create table public.notices (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default private.my_school() references public.schools(id),
  title text not null check (btrim(title) <> ''),
  body text not null check (btrim(body) <> ''),
  audience text not null check (audience in ('all','teachers','students','parents')),
  created_at timestamptz not null default now()
);
create table public.books (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default private.my_school() references public.schools(id),
  title text not null check (btrim(title) <> ''),
  author text not null,
  copies int not null check (copies > 0),
  unique (id, school_id)
);
create table public.loans (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default private.my_school(),
  book_id uuid not null,
  student_id uuid not null,
  issued_on date not null default (now() at time zone 'Asia/Kathmandu')::date,
  due_on date not null,
  returned_on date,
  check (due_on >= issued_on),
  foreign key (book_id, school_id) references public.books(id, school_id) on delete restrict,
  foreign key (student_id, school_id) references public.students(id, school_id) on delete restrict
);
create unique index loans_open_idx on public.loans (book_id, student_id) where returned_on is null;

create function private.check_loan() returns trigger
language plpgsql set search_path = '' as $$
declare total int;
begin
  select copies into total from public.books where id = new.book_id for update;
  if (select count(*) from public.loans where book_id = new.book_id and returned_on is null) >= total then
    raise exception 'No copies are available';
  end if;
  return new;
end $$;
create trigger loans_check before insert on public.loans
for each row execute function private.check_loan();

alter table public.notices enable row level security;
alter table public.books enable row level security;
alter table public.loans enable row level security;
revoke all on public.notices, public.books, public.loans from anon, authenticated;
grant select, insert, delete on public.notices, public.books to authenticated;
grant select, insert on public.loans to authenticated;
grant update (returned_on) on public.loans to authenticated;

create policy notices_read on public.notices for select to authenticated
  using (school_id = private.my_school() and (audience = 'all' or audience = private.my_role()::text || 's'));
create policy notices_admin on public.notices for all to authenticated
  using (school_id = private.my_school() and private.my_role() = 'school_admin')
  with check (school_id = private.my_school() and private.my_role() = 'school_admin');
create policy books_admin on public.books for all to authenticated
  using (school_id = private.my_school() and private.my_role() = 'school_admin')
  with check (school_id = private.my_school() and private.my_role() = 'school_admin');
create policy loans_admin on public.loans for all to authenticated
  using (school_id = private.my_school() and private.my_role() = 'school_admin')
  with check (school_id = private.my_school() and private.my_role() = 'school_admin');