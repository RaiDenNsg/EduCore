create type public.user_role as enum ('super_admin','school_admin','teacher','student','parent');

create table public.schools (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text not null unique,
  address text,
  phone text,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  school_id uuid references public.schools(id) on delete restrict,
  role public.user_role,  -- null = no access until assigned
  full_name text not null,
  email text not null,
  created_at timestamptz not null default now(),
  check (role is null or role = 'super_admin' or school_id is not null)
);
create index profiles_school_role_idx on public.profiles (school_id, role);

create schema private;
grant usage on schema private to authenticated;

create function private.my_role() returns public.user_role
language sql stable security definer set search_path = '' as
$$ select role from public.profiles where id = auth.uid() $$;

create function private.my_school() returns uuid
language sql stable security definer set search_path = '' as
$$ select school_id from public.profiles where id = auth.uid() $$;

create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1)));
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function private.handle_new_user();

alter table public.schools enable row level security;
alter table public.profiles enable row level security;

revoke all on public.schools, public.profiles from anon, authenticated;
grant select, insert, update on public.schools to authenticated;
grant select on public.profiles to authenticated;

create policy schools_read on public.schools for select to authenticated
  using (private.my_role() = 'super_admin' or id = private.my_school());
create policy schools_insert on public.schools for insert to authenticated
  with check (private.my_role() = 'super_admin');
create policy schools_update on public.schools for update to authenticated
  using (private.my_role() = 'super_admin'
    or (private.my_role() = 'school_admin' and id = private.my_school()));

create policy profiles_read on public.profiles for select to authenticated
  using (id = auth.uid()
    or private.my_role() = 'super_admin'
    or (private.my_role() = 'school_admin' and school_id = private.my_school()));
    