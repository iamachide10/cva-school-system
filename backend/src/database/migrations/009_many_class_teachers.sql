ALTER TABLE class_teachers DROP CONSTRAINT class_teachers_pkey;
ALTER TABLE class_teachers ADD PRIMARY KEY (class_id, academic_year_id, teacher_id);