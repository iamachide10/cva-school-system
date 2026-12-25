
-- =========================================
-- SCHOOL MARKS SYSTEM
-- Initial PostgreSQL Database Schema
-- =========================================

-- 1. USERS
CREATE TABLE users (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    phone_number VARCHAR(20) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'teacher'
        CHECK (role IN ('admin', 'teacher')),
    account_status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (account_status IN ('pending', 'active', 'suspended')),
    phone_verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. TEACHER REGISTRATION REQUESTS
CREATE TABLE registration_requests (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id),
    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'rejected')),
    reviewed_by BIGINT REFERENCES users(id),
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. CLASSES
CREATE TABLE classes (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    school_level VARCHAR(20) NOT NULL
        CHECK (school_level IN ('primary', 'jhs')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. SUBJECTS
CREATE TABLE subjects (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. SUBJECTS OFFERED IN EACH CLASS
CREATE TABLE class_subjects (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    class_id BIGINT NOT NULL REFERENCES classes(id),
    subject_id BIGINT NOT NULL REFERENCES subjects(id),
    UNIQUE (class_id, subject_id),
    UNIQUE (id, class_id)
);

-- 6. STUDENTS
CREATE TABLE students (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    student_number VARCHAR(50) UNIQUE,
    full_name VARCHAR(150) NOT NULL,
    gender VARCHAR(20),
    date_of_birth DATE,
    status VARCHAR(20) DEFAULT 'active'
        CHECK (status IN ('active', 'inactive')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. ACADEMIC YEARS
CREATE TABLE academic_years (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(30) NOT NULL UNIQUE,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    status VARCHAR(20) DEFAULT 'planned'
        CHECK (status IN ('planned', 'active', 'completed')),
    CHECK (end_date > start_date)
);

-- 8. STUDENT ENROLLMENTS
CREATE TABLE student_enrollments (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    student_id BIGINT NOT NULL REFERENCES students(id),
    class_id BIGINT NOT NULL REFERENCES classes(id),
    academic_year_id BIGINT NOT NULL REFERENCES academic_years(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),

    UNIQUE (student_id, academic_year_id),
    UNIQUE (id, class_id)
);

-- 9. ACADEMIC TERMS
CREATE TABLE academic_terms (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    academic_year_id BIGINT NOT NULL REFERENCES academic_years(id),
    name VARCHAR(30) NOT NULL,
    term_number SMALLINT NOT NULL CHECK (term_number BETWEEN 1 AND 3),
    status VARCHAR(20) NOT NULL DEFAULT 'locked'
        CHECK (status IN ('locked', 'open', 'closed')),
    opened_by BIGINT REFERENCES users(id),
    opened_at TIMESTAMPTZ,
    closed_by BIGINT REFERENCES users(id),
    closed_at TIMESTAMPTZ,

    UNIQUE (academic_year_id, term_number),
    UNIQUE (id, academic_year_id)
);

-- Only one term can be open across the school at a time.
CREATE UNIQUE INDEX one_open_term
ON academic_terms (status)
WHERE status = 'open';

-- 10. TEACHER ASSIGNMENT REQUESTS
CREATE TABLE assignment_requests (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    registration_request_id BIGINT NOT NULL
        REFERENCES registration_requests(id),
    class_subject_id BIGINT NOT NULL REFERENCES class_subjects(id),
    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'rejected')),
    reviewed_by BIGINT REFERENCES users(id),
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),

    UNIQUE (registration_request_id, class_subject_id)
);

-- 11. APPROVED TEACHER ASSIGNMENTS
CREATE TABLE teacher_assignments (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    teacher_id BIGINT NOT NULL REFERENCES users(id),
    class_subject_id BIGINT NOT NULL REFERENCES class_subjects(id),
    academic_year_id BIGINT NOT NULL REFERENCES academic_years(id),
    assigned_by BIGINT REFERENCES users(id),
    status VARCHAR(20) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'inactive')),
    created_at TIMESTAMPTZ DEFAULT NOW(),

    UNIQUE (teacher_id, class_subject_id, academic_year_id),
    UNIQUE (id, class_subject_id)
);

-- 12. ASSESSMENT SCHEMES
CREATE TABLE assessment_schemes (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    class_subject_id BIGINT NOT NULL REFERENCES class_subjects(id),
    academic_year_id BIGINT NOT NULL REFERENCES academic_years(id),
    name VARCHAR(100) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),

    UNIQUE (id, class_subject_id),
    UNIQUE (class_subject_id, academic_year_id, name)
);

-- 13. ASSESSMENT COMPONENTS
CREATE TABLE assessment_components (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    assessment_scheme_id BIGINT NOT NULL
        REFERENCES assessment_schemes(id),
    name VARCHAR(100) NOT NULL,
    maximum_score NUMERIC(8,2) NOT NULL CHECK (maximum_score > 0),
    weight_percentage NUMERIC(5,2) NOT NULL
        CHECK (weight_percentage >= 0 AND weight_percentage <= 100),
    position INTEGER NOT NULL DEFAULT 1,

    UNIQUE (id, assessment_scheme_id),
    UNIQUE (assessment_scheme_id, name)
);

-- 14. MARK SHEETS
CREATE TABLE mark_sheets (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    teacher_assignment_id BIGINT NOT NULL,
    class_subject_id BIGINT NOT NULL,
    academic_year_id BIGINT NOT NULL,
    academic_term_id BIGINT NOT NULL,
    assessment_scheme_id BIGINT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'submitted')),
    submitted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    FOREIGN KEY (teacher_assignment_id, class_subject_id)
        REFERENCES teacher_assignments(id, class_subject_id),

    FOREIGN KEY (assessment_scheme_id, class_subject_id)
        REFERENCES assessment_schemes(id, class_subject_id),

    FOREIGN KEY (academic_term_id, academic_year_id)
        REFERENCES academic_terms(id, academic_year_id),

    UNIQUE (
        teacher_assignment_id,
        academic_term_id,
        assessment_scheme_id
    ),

    UNIQUE (id, assessment_scheme_id)
);

-- 15. INDIVIDUAL STUDENT MARKS
CREATE TABLE marks (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    mark_sheet_id BIGINT NOT NULL,
    assessment_scheme_id BIGINT NOT NULL,
    enrollment_id BIGINT NOT NULL,
    assessment_component_id BIGINT NOT NULL,
    score NUMERIC(8,2),
    entered_by BIGINT REFERENCES users(id),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    FOREIGN KEY (mark_sheet_id, assessment_scheme_id)
        REFERENCES mark_sheets(id, assessment_scheme_id),

    FOREIGN KEY (assessment_component_id, assessment_scheme_id)
        REFERENCES assessment_components(id, assessment_scheme_id),

    UNIQUE (mark_sheet_id, enrollment_id, assessment_component_id),

    CHECK (score IS NULL OR score >= 0)
);

-- 16. AUDIT LOGS
CREATE TABLE audit_logs (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT REFERENCES users(id),
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(100) NOT NULL,
    entity_id BIGINT,
    details JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =========================================
-- USEFUL INDEXES
-- =========================================

CREATE INDEX idx_students_name
ON students(full_name);

CREATE INDEX idx_enrollments_class
ON student_enrollments(class_id, academic_year_id);

CREATE INDEX idx_teacher_assignments_teacher
ON teacher_assignments(teacher_id, academic_year_id);

CREATE INDEX idx_mark_sheets_term
ON mark_sheets(academic_term_id);

CREATE INDEX idx_marks_sheet
ON marks(mark_sheet_id);

CREATE INDEX idx_audit_logs_user
ON audit_logs(user_id);
