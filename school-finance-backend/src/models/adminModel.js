import pool from "../config/db.js";

// ─── Daily fees (session_records) ─────────────────────────────────────────────

export const getDailyFeesCollectedToday = async () => {
  const { rows } = await pool.query(`
    SELECT COALESCE(SUM(sr.fee_amount), 0) AS total
    FROM session_records sr
    JOIN session s ON sr.session_id = s.id
    WHERE sr.has_paid = true
      AND DATE(s.time) = CURRENT_DATE;
  `);
  return rows[0].total;
};

export const getDailyFeesCollectedThisWeek = async () => {
  const { rows } = await pool.query(`
    SELECT COALESCE(SUM(sr.fee_amount), 0) AS total
    FROM session_records sr
    JOIN session s ON sr.session_id = s.id
    WHERE sr.has_paid = true
      AND s.time >= DATE_TRUNC('week', CURRENT_DATE);
  `);
  return rows[0].total;
};

export const getDailyFeesCollectedThisMonth = async () => {
  const { rows } = await pool.query(`
    SELECT COALESCE(SUM(sr.fee_amount), 0) AS total
    FROM session_records sr
    JOIN session s ON sr.session_id = s.id
    WHERE sr.has_paid = true
      AND DATE_TRUNC('month', s.time) = DATE_TRUNC('month', CURRENT_DATE);
  `);
  return rows[0].total;
};

export const getDailyFeesCollectedThisTerm = async () => {
  const { rows } = await pool.query(`
    SELECT COALESCE(SUM(sr.fee_amount), 0) AS total
    FROM session_records sr
    JOIN session s ON sr.session_id = s.id
    WHERE sr.has_paid = true
      AND s.time >= CASE
        WHEN EXTRACT(MONTH FROM CURRENT_DATE) BETWEEN 1  AND 4  THEN DATE_TRUNC('year', CURRENT_DATE)
        WHEN EXTRACT(MONTH FROM CURRENT_DATE) BETWEEN 5  AND 8  THEN (DATE_TRUNC('year', CURRENT_DATE) + INTERVAL '4 months')
        WHEN EXTRACT(MONTH FROM CURRENT_DATE) BETWEEN 9  AND 12 THEN (DATE_TRUNC('year', CURRENT_DATE) + INTERVAL '8 months')
      END;
  `);
  return rows[0].total;
};

// ─── School fees (student_fees_payments) ──────────────────────────────────────

export const getSchoolFeesCollectedToday = async () => {
  const { rows } = await pool.query(`
    SELECT COALESCE(SUM(amount), 0) AS total
    FROM student_fees_payments
    WHERE DATE(payment_date) = CURRENT_DATE;
  `);
  return rows[0].total;
};

export const getSchoolFeesCollectedThisWeek = async () => {
  const { rows } = await pool.query(`
    SELECT COALESCE(SUM(amount), 0) AS total
    FROM student_fees_payments
    WHERE payment_date >= DATE_TRUNC('week', CURRENT_DATE);
  `);
  return rows[0].total;
};

export const getSchoolFeesCollectedThisMonth = async () => {
  const { rows } = await pool.query(`
    SELECT COALESCE(SUM(amount), 0) AS total
    FROM student_fees_payments
    WHERE DATE_TRUNC('month', payment_date) = DATE_TRUNC('month', CURRENT_DATE);
  `);
  return rows[0].total;
};

export const getSchoolFeesCollectedThisTerm = async () => {
  const { rows } = await pool.query(`
    SELECT COALESCE(SUM(amount), 0) AS total
    FROM student_fees_payments
    WHERE payment_date >= CASE
      WHEN EXTRACT(MONTH FROM CURRENT_DATE) BETWEEN 1  AND 4  THEN DATE_TRUNC('year', CURRENT_DATE)
      WHEN EXTRACT(MONTH FROM CURRENT_DATE) BETWEEN 5  AND 8  THEN (DATE_TRUNC('year', CURRENT_DATE) + INTERVAL '4 months')
      WHEN EXTRACT(MONTH FROM CURRENT_DATE) BETWEEN 9  AND 12 THEN (DATE_TRUNC('year', CURRENT_DATE) + INTERVAL '8 months')
    END;
  `);
  return rows[0].total;
};

// ─── Outstanding balance school-wide ──────────────────────────────────────────
// All-time outstanding (for the collection ring and progress bar)
export const getOutstandingBalance = async () => {
  const { rows } = await pool.query(`
    SELECT
      COALESCE(SUM(st.required_fees), 0)                              AS total_required,
      COALESCE(SUM(p.paid), 0)                                        AS total_paid,
      COALESCE(SUM(st.required_fees), 0) - COALESCE(SUM(p.paid), 0)  AS outstanding
    FROM students st
    LEFT JOIN (
      SELECT student_id, SUM(amount) AS paid
      FROM student_fees_payments
      WHERE payment_date >= CASE
        WHEN EXTRACT(MONTH FROM CURRENT_DATE) BETWEEN 1  AND 4  THEN DATE_TRUNC('year', CURRENT_DATE)
        WHEN EXTRACT(MONTH FROM CURRENT_DATE) BETWEEN 5  AND 8  THEN (DATE_TRUNC('year', CURRENT_DATE) + INTERVAL '4 months')
        WHEN EXTRACT(MONTH FROM CURRENT_DATE) BETWEEN 9  AND 12 THEN (DATE_TRUNC('year', CURRENT_DATE) + INTERVAL '8 months')
      END
      GROUP BY student_id
    ) p ON p.student_id = st.student_code;
  `);
  return rows[0];
};

// ─── Collection rate (%) ──────────────────────────────────────────────────────
export const getCollectionRate = async () => {
  const { rows } = await pool.query(`
    SELECT
      CASE
        WHEN SUM(st.required_fees) = 0 THEN 0
        ELSE ROUND(
          (COALESCE(SUM(p.paid), 0) / SUM(st.required_fees)) * 100, 1
        )
      END AS rate
    FROM students st
    LEFT JOIN (
      SELECT student_id, SUM(amount) AS paid
      FROM student_fees_payments
      GROUP BY student_id
    ) p ON p.student_id = st.student_code;
  `);
  return rows[0].rate;
};

// ─── Total students enrolled ──────────────────────────────────────────────────
export const getTotalStudents = async () => {
  const { rows } = await pool.query(`SELECT COUNT(*) AS total FROM students;`);
  return rows[0].total;
};

// ─── Pending sessions ─────────────────────────────────────────────────────────
export const getPendingSessionsCount = async () => {
  const { rows } = await pool.query(`
    SELECT COUNT(*) AS count
    FROM session
    WHERE finished = true AND confirmed = false;
  `);
  return rows[0].count;
};

// ─── Unpaid students count ────────────────────────────────────────────────────
export const getUnpaidStudentsCount = async () => {
  const { rows } = await pool.query(`
    SELECT COUNT(*) AS count
    FROM students st
    LEFT JOIN (
      SELECT student_id, SUM(amount) AS paid
      FROM student_fees_payments
      GROUP BY student_id
    ) p ON p.student_id = st.student_code
    WHERE p.paid IS NULL OR p.paid < st.required_fees;
  `);
  return rows[0].count;
};

// ─── Outstanding per class ────────────────────────────────────────────────────
export const getOutstandingByClass = async () => {
  const { rows } = await pool.query(`
    SELECT
      c.name                                                              AS class_name,
      COUNT(st.id)                                                        AS student_count,
      COALESCE(SUM(st.required_fees), 0)                                  AS total_required,
      COALESCE(SUM(p.paid), 0)                                            AS total_paid,
      COALESCE(SUM(st.required_fees), 0) - COALESCE(SUM(p.paid), 0)      AS outstanding
    FROM classes c
    LEFT JOIN students st ON st.class_id = c.id
    LEFT JOIN (
      SELECT student_id, SUM(amount) AS paid
      FROM student_fees_payments
      GROUP BY student_id
    ) p ON p.student_id = st.student_code
    GROUP BY c.id, c.name
    ORDER BY outstanding DESC;
  `);
  return rows;
};

// ─── Recent sessions ──────────────────────────────────────────────────────────
export const getRecentSessions = async (limit = 5) => {
  const { rows } = await pool.query(`
    SELECT
      s.id,
      s.time,
      s.confirmed,
      s.finished,
      c.name                                                              AS class_name,
      COUNT(sr.id)                                                        AS total_students,
      SUM(CASE WHEN sr.has_paid = true THEN 1 ELSE 0 END)                AS paid_count,
      COALESCE(SUM(CASE WHEN sr.has_paid = true THEN sr.fee_amount ELSE 0 END), 0)
                                                                          AS amount_collected
    FROM session s
    JOIN classes c ON s.class_id = c.id
    LEFT JOIN session_records sr ON sr.session_id = s.id
    GROUP BY s.id, c.name
    ORDER BY s.time DESC
    LIMIT $1;
  `, [limit]);
  return rows;
};