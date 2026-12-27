create function public.school_report(exam_ref uuid default null) returns jsonb
language sql stable security invoker set search_path = '' as $$
with t as (select (now() at time zone 'Asia/Kathmandu')::date as today)
select jsonb_build_object(
  'students', (select count(*) from public.students where status = 'active'),
  'teachers', (select count(*) from public.staff where status = 'active' and kind = 'teacher'),
  'marked', (select count(*) from public.student_attendance, t where date = t.today),
  'present', (select count(*) from public.student_attendance, t where date = t.today and status in ('present','late')),
  'booksOut', (select count(*) from public.loans where returned_on is null),
  'attendance', (select coalesce(jsonb_agg(x), '[]') from (
     select c.name || ' · ' || s.name as label,
       round(100.0 * count(*) filter (where a.status in ('present','late')) / count(*)) as value
     from public.student_attendance a
     join public.students st on st.id = a.person_id
     join public.sections s on s.id = st.section_id
     join public.classes c on c.id = s.class_id, t
     where a.date > t.today - 30
     group by 1 order by 1) x),
  'collections', (select coalesce(jsonb_agg(x), '[]') from (
     select to_char(paid_on, 'YYYY-MM') as label, sum(amount) as value
     from public.payments group by 1 order by 1 desc limit 12) x),
  'dues', (select coalesce(jsonb_agg(x), '[]') from (
     select st.full_name as name, st.admission_no as number,
       sum(f.amount - coalesce((select sum(p.amount) from public.payments p
         where p.student_id = st.id and p.fee_id = f.id), 0)) as due
     from public.students st
     join public.sections s on s.id = st.section_id
     join public.fees f on f.class_id = s.class_id
     where st.status = 'active'
     group by st.id
     having sum(f.amount - coalesce((select sum(p.amount) from public.payments p
         where p.student_id = st.id and p.fee_id = f.id), 0)) > 0
     order by due desc, name) x),
  'results', (select coalesce(jsonb_agg(x), '[]') from (
     select c.name || ' · ' || s.name || ' · ' || sub.name as label,
       round(avg(m.obtained * 100 / e.full_marks), 1) as value, count(*) as entries
     from public.marks m
     join public.exams e on e.id = m.exam_id
     join public.students st on st.id = m.student_id
     join public.sections s on s.id = st.section_id
     join public.classes c on c.id = s.class_id
     join public.subjects sub on sub.id = m.subject_id
     where m.exam_id = exam_ref
     group by 1 order by 1) x)
)
where private.my_role() = 'school_admin'
from t limit 1
$$;
revoke execute on function public.school_report(uuid) from public, anon;
grant execute on function public.school_report(uuid) to authenticated;