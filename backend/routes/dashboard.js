const express = require('express');
const { db } = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// GET /api/dashboard/admin
router.get('/admin', authenticate, authorize('admin'), (req, res) => {
  const totalStudents = db.prepare('SELECT COUNT(*) as c FROM student_profiles').get().c;
  const activeInterns = db.prepare("SELECT COUNT(*) as c FROM student_internships WHERE status IN ('active', 'onboarding')").get().c;
  const completedInternships = db.prepare("SELECT COUNT(*) as c FROM student_internships WHERE status = 'completed'").get().c;
  const assignedMentors = db.prepare('SELECT COUNT(DISTINCT mentor_id) as c FROM student_internships WHERE mentor_id IS NOT NULL').get().c;
  const certificatesIssued = db.prepare("SELECT COUNT(*) as c FROM certificates WHERE status = 'issued'").get().c;

  // Average Attendance: Present / (Present + Absent + Leave) * 100
  const attStats = db.prepare(`
    SELECT
      SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) as present_days,
      SUM(CASE WHEN status IN ('present', 'absent', 'leave') THEN 1 ELSE 0 END) as applicable_days
    FROM attendance
  `).get();
  const averageAttendance = attStats.applicable_days > 0
    ? Number(((attStats.present_days / attStats.applicable_days) * 100).toFixed(1))
    : 0;

  // Monthly enrollment chart (from profiles/student_internships)
  const monthlyEnrollment = db.prepare(`
    SELECT strftime('%Y-%m', created_at) as month, COUNT(*) as students
    FROM student_profiles
    GROUP BY strftime('%Y-%m', created_at)
    ORDER BY month ASC
  `).all();

  // Attendance overview chart (last 10 recorded dates)
  const attendanceOverview = db.prepare(`
    SELECT attendance_date as date,
      SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) as present,
      SUM(CASE WHEN status = 'absent' THEN 1 ELSE 0 END) as absent,
      SUM(CASE WHEN status = 'leave' THEN 1 ELSE 0 END) as on_leave
    FROM attendance
    WHERE status != 'holiday'
    GROUP BY attendance_date
    ORDER BY attendance_date DESC
    LIMIT 10
  `).all().reverse();

  // Internship completion breakdown
  const completionBreakdown = db.prepare(`
    SELECT status, COUNT(*) as count
    FROM student_internships
    GROUP BY status
  `).all();

  // Domain distribution
  const domainDistribution = db.prepare(`
    SELECT ip.domain, COUNT(si.id) as count
    FROM internship_programs ip
    LEFT JOIN student_internships si ON si.program_id = ip.id
    GROUP BY ip.domain
  `).all();

  // Recently registered students
  const recentStudents = db.prepare(`
    SELECT sp.id, sp.student_code, sp.department, p.full_name, p.email, p.created_at,
           ip.domain, si.status as internship_status
    FROM student_profiles sp
    JOIN profiles p ON p.id = sp.profile_id
    LEFT JOIN student_internships si ON si.student_id = sp.id
    LEFT JOIN internship_programs ip ON ip.id = si.program_id
    ORDER BY p.created_at DESC
    LIMIT 5
  `).all();

  // Today's (or latest) attendance summary
  const latestDateRow = db.prepare('SELECT MAX(attendance_date) as d FROM attendance').get();
  const latestDate = latestDateRow?.d;
  const todayAttendance = latestDate
    ? db.prepare(`
        SELECT status, COUNT(*) as count
        FROM attendance
        WHERE attendance_date = ?
        GROUP BY status
      `).all(latestDate)
    : [];

  // Students with low attendance (< 80%)
  const lowAttendanceStudents = db.prepare(`
    SELECT sp.id, sp.student_code, p.full_name, ip.domain,
      SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END) as present_days,
      SUM(CASE WHEN a.status IN ('present', 'absent', 'leave') THEN 1 ELSE 0 END) as total_days
    FROM student_internships si
    JOIN student_profiles sp ON sp.id = si.student_id
    JOIN profiles p ON p.id = sp.profile_id
    JOIN internship_programs ip ON ip.id = si.program_id
    LEFT JOIN attendance a ON a.student_internship_id = si.id
    GROUP BY si.id
    HAVING total_days > 0 AND (CAST(present_days AS REAL) / total_days) * 100 < 80
    ORDER BY (CAST(present_days AS REAL) / total_days) ASC
    LIMIT 5
  `).all().map((r) => ({
    ...r,
    percentage: Number(((r.present_days / r.total_days) * 100).toFixed(1))
  }));

  // Pending task evaluations
  const pendingEvaluations = db.prepare(`
    SELECT t.id, t.title, t.status, t.due_date, p.full_name as student_name
    FROM tasks t
    JOIN student_internships si ON si.id = t.student_internship_id
    JOIN student_profiles sp ON sp.id = si.student_id
    JOIN profiles p ON p.id = sp.profile_id
    WHERE t.status IN ('submitted', 'under_review')
    ORDER BY t.updated_at DESC
    LIMIT 5
  `).all();

  // Pending completion approvals
  const pendingCompletions = db.prepare(`
    SELECT si.id, p.full_name as student_name, sp.student_code, ip.title as program_title, ip.domain, si.completion_date
    FROM student_internships si
    JOIN student_profiles sp ON sp.id = si.student_id
    JOIN profiles p ON p.id = sp.profile_id
    JOIN internship_programs ip ON ip.id = si.program_id
    WHERE si.status = 'pending_completion'
    LIMIT 5
  `).all();

  // Recently issued certificates
  const recentCertificates = db.prepare(`
    SELECT id, certificate_number, student_name, internship_domain, issue_date, status
    FROM certificates
    ORDER BY created_at DESC
    LIMIT 5
  `).all();

  // Recent admin activities
  const recentActivities = db.prepare(`
    SELECT id, actor_name, actor_role, action, entity_type, entity_id, created_at
    FROM audit_logs
    ORDER BY created_at DESC
    LIMIT 8
  `).all();

  res.json({
    stats: {
      totalStudents,
      activeInterns,
      completedInternships,
      assignedMentors,
      averageAttendance,
      certificatesIssued
    },
    charts: {
      monthlyEnrollment,
      attendanceOverview,
      completionBreakdown,
      domainDistribution
    },
    sections: {
      recentStudents,
      latestAttendanceDate: latestDate,
      todayAttendance,
      lowAttendanceStudents,
      pendingEvaluations,
      pendingCompletions,
      recentCertificates,
      recentActivities
    }
  });
});

// GET /api/dashboard/mentor
router.get('/mentor', authenticate, authorize('mentor'), (req, res) => {
  const mentorId = req.user.mentorProfileId;
  if (!mentorId) return res.json({ stats: {}, interns: [], pendingSubmissions: [], recentEvaluations: [] });

  const interns = db.prepare(`
    SELECT si.id as internship_id, si.status, si.joining_date, si.completion_date,
           sp.id as student_id, sp.student_code, sp.department, p.full_name, p.email,
           ip.title as program_title, ip.domain,
           (SELECT COUNT(*) FROM attendance a WHERE a.student_internship_id = si.id AND a.status = 'present') as present_days,
           (SELECT COUNT(*) FROM attendance a WHERE a.student_internship_id = si.id AND a.status IN ('present','absent','leave')) as total_days,
           (SELECT COUNT(*) FROM tasks t WHERE t.student_internship_id = si.id AND t.status = 'completed') as completed_tasks,
           (SELECT COUNT(*) FROM tasks t WHERE t.student_internship_id = si.id) as total_tasks
    FROM student_internships si
    JOIN student_profiles sp ON sp.id = si.student_id
    JOIN profiles p ON p.id = sp.profile_id
    JOIN internship_programs ip ON ip.id = si.program_id
    WHERE si.mentor_id = ?
    ORDER BY p.full_name ASC
  `).all(mentorId);

  const pendingSubmissions = db.prepare(`
    SELECT ts.id as submission_id, ts.task_id, ts.submission_notes, ts.submission_url, ts.created_at,
           t.title as task_title, t.status as task_status, p.full_name as student_name
    FROM task_submissions ts
    JOIN tasks t ON t.id = ts.task_id
    JOIN student_internships si ON si.id = t.student_internship_id
    JOIN student_profiles sp ON sp.id = si.student_id
    JOIN profiles p ON p.id = sp.profile_id
    WHERE si.mentor_id = ? AND t.status IN ('submitted', 'under_review')
    ORDER BY ts.created_at DESC
  `).all(mentorId);

  const recentEvaluations = db.prepare(`
    SELECT pe.*, p.full_name as student_name
    FROM performance_evaluations pe
    JOIN student_internships si ON si.id = pe.student_internship_id
    JOIN student_profiles sp ON sp.id = si.student_id
    JOIN profiles p ON p.id = sp.profile_id
    WHERE si.mentor_id = ?
    ORDER BY pe.created_at DESC
    LIMIT 5
  `).all(mentorId);

  res.json({
    stats: {
      assignedInterns: interns.length,
      activeInterns: interns.filter((i) => i.status === 'active').length,
      pendingReviews: pendingSubmissions.length,
      evaluationsSubmitted: recentEvaluations.length
    },
    interns: interns.map((i) => ({
      ...i,
      attendancePct: i.total_days > 0 ? Number(((i.present_days / i.total_days) * 100).toFixed(1)) : 0
    })),
    pendingSubmissions,
    recentEvaluations
  });
});

// GET /api/dashboard/student
router.get('/student', authenticate, authorize('student'), (req, res) => {
  const studentId = req.user.studentProfileId;
  if (!studentId) return res.json({ internship: null });

  const internship = db.prepare(`
    SELECT si.*, ip.title as program_title, ip.domain, ip.duration_weeks,
           ib.name as batch_name, p.full_name as mentor_name, p.email as mentor_email,
           mp.designation as mentor_designation
    FROM student_internships si
    JOIN internship_programs ip ON ip.id = si.program_id
    LEFT JOIN internship_batches ib ON ib.id = si.batch_id
    LEFT JOIN mentor_profiles mp ON mp.id = si.mentor_id
    LEFT JOIN profiles p ON p.id = mp.profile_id
    WHERE si.student_id = ?
    ORDER BY si.created_at DESC LIMIT 1
  `).get(studentId);

  if (!internship) return res.json({ internship: null });

  const att = db.prepare(`
    SELECT
      SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) as present_days,
      SUM(CASE WHEN status = 'absent' THEN 1 ELSE 0 END) as absent_days,
      SUM(CASE WHEN status = 'leave' THEN 1 ELSE 0 END) as leave_days,
      SUM(CASE WHEN status IN ('present', 'absent', 'leave') THEN 1 ELSE 0 END) as applicable_days
    FROM attendance WHERE student_internship_id = ?
  `).get(internship.id);

  const attendancePct = att.applicable_days > 0
    ? Number(((att.present_days / att.applicable_days) * 100).toFixed(1))
    : 0;

  const tasks = db.prepare(`
    SELECT * FROM tasks WHERE student_internship_id = ? ORDER BY due_date ASC
  `).all(internship.id);

  const evaluations = db.prepare(`
    SELECT pe.*, p.full_name as evaluator_name
    FROM performance_evaluations pe
    JOIN profiles p ON p.id = pe.evaluator_id
    WHERE pe.student_internship_id = ? AND pe.is_published = 1
    ORDER BY pe.created_at DESC
  `).all(internship.id);

  const certificate = db.prepare(`
    SELECT * FROM certificates WHERE student_internship_id = ? AND status = 'issued'
  `).get(internship.id);

  const recentAttendance = db.prepare(`
    SELECT attendance_date, status, remarks
    FROM attendance
    WHERE student_internship_id = ?
    ORDER BY attendance_date DESC
    LIMIT 10
  `).all(internship.id);

  res.json({
    companyName: process.env.COMPANY_NAME || 'Acme Technologies Inc.',
    internship,
    stats: {
      attendancePercentage: attendancePct,
      presentDays: att.present_days || 0,
      absentDays: att.absent_days || 0,
      leaveDays: att.leave_days || 0,
      completedTasks: tasks.filter((t) => t.status === 'completed').length,
      pendingTasks: tasks.filter((t) => t.status !== 'completed').length
    },
    tasks,
    evaluations,
    certificate: certificate || null,
    recentAttendance
  });
});

module.exports = router;
