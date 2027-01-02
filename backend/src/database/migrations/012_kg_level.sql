ALTER TABLE classes DROP CONSTRAINT classes_school_level_check;
ALTER TABLE classes ADD CONSTRAINT classes_school_level_check
    CHECK (school_level IN ('kg', 'primary', 'jhs'));