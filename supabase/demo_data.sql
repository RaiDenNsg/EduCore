-- two weeks of attendance, Saturdays off
insert into public.student_attendance (school_id, person_id, date, status)
select st.school_id, st.id, d.day,
  case abs(hashtext(st.id::text || d.day::text)) % 12
    when 0 then 'absent' when 1 then 'late' when 2 then 'leave' else 'present' end
from public.students st
join public.schools sc on sc.id = st.school_id and sc.code = 'KIST'
cross join (select (now() at time zone 'Asia/Kathmandu')::date - n as day from generate_series(1, 14) n) d
where st.status = 'active' and extract(dow from d.day) <> 6
on conflict do nothing;

-- marks for every assigned subject (existing marks are kept)
insert into public.marks (school_id, exam_id, student_id, subject_id, obtained)
select st.school_id, e.id, st.id, a.subject_id,
  45 + abs(hashtext(st.id::text || a.subject_id::text)) % 50
from public.exams e
join public.schools sc on sc.id = e.school_id and sc.code = 'KIST'
join public.students st on st.school_id = sc.id and st.status = 'active'
join public.teaching_assignments a on a.section_id = st.section_id
where e.name = 'First Terminal'
on conflict do nothing;

-- payments over three months
insert into public.payments (school_id, student_id, fee_id, amount, method, paid_on)
select st.school_id, st.id, f.id,
  case when st.roll_no % 3 = 0 then f.amount else round(f.amount / 2, 2) end,
  (array['cash','bank','online'])[1 + st.roll_no % 3],
  (now() at time zone 'Asia/Kathmandu')::date - (st.roll_no % 3) * 30
from public.students st
join public.schools sc on sc.id = st.school_id and sc.code = 'KIST'
join public.sections s on s.id = st.section_id
join public.fees f on f.class_id = s.class_id and f.name = 'Tuition'
where st.roll_no <= 6 and st.admission_no <> 'KIST-1009'
  and not exists (select 1 from public.payments p where p.student_id = st.id and p.fee_id = f.id);