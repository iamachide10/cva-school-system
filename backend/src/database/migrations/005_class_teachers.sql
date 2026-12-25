CREATE TABLE class_teachers (
    class_id BIGINT NOT NULL REFERENCES classes(id),
    academic_year_id BIGINT NOT NULL REFERENCES academic_years(id),
    teacher_id BIGINT NOT NULL REFERENCES users(id),
    PRIMARY KEY (class_id, academic_year_id)
);