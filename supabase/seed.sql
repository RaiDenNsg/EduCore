with s as (select id from public.schools where code = 'KIST'),
c as (
  insert into public.classes (school_id, name)
  select s.id, n from s, unnest(array['Class 11','Class 12']) n returning id, school_id
),
sec as (
  insert into public.sections (school_id, class_id, name)
  select c.school_id, c.id, n from c, unnest(array['Science','Management']) n returning id, school_id
),
numbered as (select *, row_number() over () as k from sec)
insert into public.students
  (school_id, section_id, admission_no, roll_no, full_name, gender, date_of_birth, guardian_name, guardian_phone)
select school_id, id, format('KIST-%s', 1000 + (k - 1) * 8 + i), i,
  (array['Aarav','Sita','Bibek','Anisha','Rohan','Priya','Sujan','Nisha'])[i] || ' ' ||
  (array['Shrestha','Karki','Thapa','Gurung'])[k],
  case when i % 2 = 0 then 'female' else 'male' end,
  date '2009-01-15' + (i * 37)::int,
  'Guardian of student ' || ((k - 1) * 8 + i), '9800000000'
from numbered, generate_series(1, 8) i;