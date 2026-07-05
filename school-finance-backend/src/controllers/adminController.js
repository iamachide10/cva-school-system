import {
  getDailyFeesCollectedToday,
  getDailyFeesCollectedThisWeek,
  getDailyFeesCollectedThisMonth,
  getDailyFeesCollectedThisTerm,
  getSchoolFeesCollectedToday,
  getSchoolFeesCollectedThisWeek,
  getSchoolFeesCollectedThisMonth,
  getSchoolFeesCollectedThisTerm,
  getOutstandingBalance,
  getCollectionRate,
  getTotalStudents,
  getPendingSessionsCount,
  getUnpaidStudentsCount,
  getOutstandingByClass,
  getRecentSessions,
} from "../models/adminModel.js";

export const getDashboardStats = async (req, res) => {
  try {
    const [
      daily_today,
      daily_week,
      daily_month,
      daily_term,
      school_today,
      school_week,
      school_month,
      school_term,
      outstanding,
      collection_rate,
      total_students,
      pending_sessions,
      unpaid_students,
      class_breakdown,
      recent_sessions,
    ] = await Promise.all([
      getDailyFeesCollectedToday(),
      getDailyFeesCollectedThisWeek(),
      getDailyFeesCollectedThisMonth(),
      getDailyFeesCollectedThisTerm(),
      getSchoolFeesCollectedToday(),
      getSchoolFeesCollectedThisWeek(),
      getSchoolFeesCollectedThisMonth(),
      getSchoolFeesCollectedThisTerm(),
      getOutstandingBalance(),
      getCollectionRate(),
      getTotalStudents(),
      getPendingSessionsCount(),
      getUnpaidStudentsCount(),
      getOutstandingByClass(),
      getRecentSessions(5),
    ]);
    const data={
      daily_fees_today:    Number(daily_today),
      daily_fees_week:     Number(daily_week),
      daily_fees_month:    Number(daily_month),
      daily_fees_term:     Number(daily_term),
      school_fees_today:   Number(school_today),
      school_fees_week:    Number(school_week),
      school_fees_month:   Number(school_month),
      school_fees_term:    Number(school_term),
      total_required:      Number(outstanding.total_required),
      total_paid:          Number(outstanding.total_paid),
      outstanding:         Number(outstanding.outstanding),
      collection_rate:     Number(collection_rate),
      total_students:      Number(total_students),
      pending_sessions:    Number(pending_sessions),
      unpaid_students:     Number(unpaid_students),
      class_breakdown,
      recent_sessions,
    }
    console.log(data);
    
    res.json(data);

  } catch (err) {
    console.error("Dashboard stats error:", err);
    res.status(500).json({ message: "Failed to load dashboard stats." });
  }
};