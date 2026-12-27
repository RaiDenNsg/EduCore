create table public.fees (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default private.my_school(),
  class_id uuid not null,
  name text not null check (btrim(name) <> ''),
  amount numeric(10,2) not null check (amount > 0),
  due_date date not null,
  unique (class_id, name),
  unique (id, school_id),
  foreign key (class_id, school_id) references public.classes(id, school_id) on delete restrict
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  receipt_no bigint generated always as identity unique,
  school_id uuid not null default private.my_school(),
  student_id uuid not null,
  fee_id uuid not null,
  amount numeric(10,2) not null check (amount > 0),
  method text not null check (method in ('cash','bank','online')),
  paid_on date not null default (now() at time zone 'Asia/Kathmandu')::date,
  foreign key (student_id, school_id) references public.students(id, school_id) on delete restrict,
  foreign key (fee_id, school_id) references public.fees(id, school_id) on delete restrict
);
create index payments_student_idx on public.payments (student_id);

create function private.check_payment() returns trigger
language plpgsql set search_path = '' as $$
declare fee_amount numeric; paid numeric;
begin
  -- lock the student so two payments can't both pass the balance check
  perform 1 from public.students where id = new.student_id for update;
  select f.amount into fee_amount from public.fees f
    join public.sections s on s.class_id = f.class_id
    join public.students st on st.section_id = s.id
    where f.id = new.fee_id and st.id = new.student_id;
  if fee_amount is null then raise exception 'This fee does not apply to the student'; end if;
  select coalesce(sum(amount), 0) into paid from public.payments
    where student_id = new.student_id and fee_id = new.fee_id;
  if paid + new.amount > fee_amount then raise exception 'Payment exceeds the amount due'; end if;
  return new;
end $$;
create trigger payments_check before insert on public.payments
for each row execute function private.check_payment();

alter table public.fees enable row level security;
alter table public.payments enable row level security;
revoke all on public.fees, public.payments from anon, authenticated;
grant select, insert, delete on public.fees to authenticated;
grant select on public.payments to authenticated;
grant insert (student_id, fee_id, amount, method) on public.payments to authenticated;

create policy fees_admin on public.fees for all to authenticated
  using (school_id = private.my_school() and private.my_role() = 'school_admin')
  with check (school_id = private.my_school() and private.my_role() = 'school_admin');
create policy payments_admin on public.payments for all to authenticated
  using (school_id = private.my_school() and private.my_role() = 'school_admin')
  with check (school_id = private.my_school() and private.my_role() = 'school_admin');