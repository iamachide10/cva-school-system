-- If you added "Basic 7" while testing, it is the same class as JHS 1
UPDATE classes SET name = 'JHS 1'
WHERE name = 'Basic 7'
  AND NOT EXISTS (SELECT 1 FROM classes WHERE name = 'JHS 1');

INSERT INTO classes (name, school_level) VALUES
    ('Primary 1', 'primary'),
    ('Primary 2', 'primary'),
    ('Primary 3', 'primary'),
    ('Primary 4', 'primary'),
    ('Primary 5', 'primary'),
    ('Primary 6', 'primary'),
    ('JHS 1', 'jhs'),
    ('JHS 2', 'jhs'),
    ('JHS 3', 'jhs')
ON CONFLICT (name) DO NOTHING;