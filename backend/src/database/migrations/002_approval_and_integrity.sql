-- Admin approves or returns submitted mark sheets
ALTER TABLE mark_sheets DROP CONSTRAINT mark_sheets_status_check;
ALTER TABLE mark_sheets
    ADD CONSTRAINT mark_sheets_status_check
    CHECK (status IN ('draft', 'submitted', 'approved', 'returned')),
    ADD COLUMN reviewed_by BIGINT REFERENCES users(id),
    ADD COLUMN reviewed_at TIMESTAMPTZ,
    ADD COLUMN review_note TEXT;

-- Every mark must belong to a real enrollment
ALTER TABLE marks
    ADD CONSTRAINT marks_enrollment_fk
    FOREIGN KEY (enrollment_id) REFERENCES student_enrollments(id);

-- A mark sheet's year must match its assignment and scheme
ALTER TABLE teacher_assignments
    ADD UNIQUE (id, class_subject_id, academic_year_id);
ALTER TABLE assessment_schemes
    ADD UNIQUE (id, class_subject_id, academic_year_id);
ALTER TABLE mark_sheets
    ADD FOREIGN KEY (teacher_assignment_id, class_subject_id, academic_year_id)
        REFERENCES teacher_assignments (id, class_subject_id, academic_year_id),
    ADD FOREIGN KEY (assessment_scheme_id, class_subject_id, academic_year_id)
        REFERENCES assessment_schemes (id, class_subject_id, academic_year_id);

-- One active teacher per class subject per year
CREATE UNIQUE INDEX one_active_teacher_per_class_subject
    ON teacher_assignments (class_subject_id, academic_year_id)
    WHERE status = 'active';

    