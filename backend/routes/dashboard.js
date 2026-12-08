const express = require('express');
const { queryOne, queryAll } = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// GET /api/dashboard/admin
router.get('/admin', authenticate, authorize('admin'), async (req, res) => {
  const totalStudents = Number((await queryOne('SELECT COUNT(*) as c FROM student_profiles')).c);
  const activeInterns = Number((await queryOne("SELECT COUNT(*) as c FROM student_internships WHERE status IN ('active', 'onboarding')")).c);
  const completedInternships = Number((await queryOne("SELECT COUNT(*) as c FROM student_internships WHERE status = 'completed'")).c);
  const assignedMentors = Number((await queryOne('SELECT COUNT(DISTINCT mentor_id) as c FROM student_internships WHERE mentor_id IS NOT NULL')).c);
  const certificatesIssued = Number((await queryOne("SELECT COUNT(*) as c FROM certificates WHERE status = 'issued'")).c);

  const attStats = await queryOne(`
    SELECT
      SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) as present_days,
      SUM(CASE WHEN status IN ('present', 'absent', 'leave') THEN 1 ELSE 0 END) as applicable_days
    FROM attendance
  `);
  const presentTotal = Number(attStats?.present_days || 0);
  const applicableTotal = Number(attStats?.applicable_days || 0);
  const averageAttendance = applicableTotal > 0 ? Number(((presentTotal / applicableTotal) * 100).toFixed(1)) : 0;

  const monthlyEnrollment = (await queryAll(`
    SELECT strftime('%Y-%m', created_at) as month, COUNT(*) as students
    FROM student_profiles
    GROUP BY strftime('%Y-%m', created_at)
    ORDER BY month ASC
  `)).map((r) => ({ ...r, students: Number(r.students) }));

  const attendanceOverview = (await queryAll(`
    SELECT attendance_date as date,
      SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) as present,
      SUM(CASE WHEN status = 'absent' THEN 1 ELSE 0 END) as absent,
      SUM(CASE WHEN status = 'leave' THEN 1 ELSE 0 END) as on_leave
    FROM attendance
    WHERE status != 'holiday'
    GROUP BY attendance_date
    ORDER BY attendance_date DESC
    LIMIT 10
  `)).reverse().map((r) => ({
    ...r,
    present: Number(r.present),
    absent: Number(r.absent),
    on_leave: Number(r.on_leave)
  }));

  const completionBreakdown = (await queryAll(`
    SELECT status, COUNT(*) as count
    FROM student_internships
    GROUP BY status
  `)).map((r) => ({ ...r, count: Number(r.count) }));

  const domainDistribution = (await queryAll(`
    SELECT ip.domain, COUNT(si.id) as count
    FROM internship_programs ip
    LEFT JOIN student_internships si ON si.program_id = ip.id
    GROUP BY ip.domain
  `)).map((r) => ({ ...r, count: Number(r.count) }));

  const recentStudents = await queryAll(`
    SELECT sp.id, sp.student_code, sp.department, p.full_name, p.email, p.created_at,
           ip.domain, si.status as internship_status
    FROM student_profiles sp
    JOIN profiles p ON p.id = sp.profile_id
    LEFT JOIN student_internships si ON si.student_id = sp.id
    LEFT JOIN internship_programs ip ON ip.id = si.program_id
    ORDER BY p.created_at DESC
    LIMIT 5
  `);

  const latestDateRow = await queryOne('SELECT MAX(attendance_date) as d FROM attendance');
  const latestDate = latestDateRow?.d;
  const todayAttendance = latestDate
    ? (await queryAll(
        `SELECT status, COUNT(*) as count
         FROM attendance
         WHERE attendance_date = ?
         GROUP BY status`,
        [latestDate]
      )).map((r) => ({ ...r, count: Number(r.count) }))
    : [];

  const allAttStudents = await queryAll(`
    SELECT sp.id, sp.student_code, p.full_name, ip.domain,
      SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END) as present_days,
      SUM(CASE WHEN a.status IN ('present', 'absent', 'leave') THEN 1 ELSE 0 END) as total_days
    FROM student_internships si
    JOIN student_profiles sp ON sp.id = si.student_id
    JOIN profiles p ON p.id = sp.profile_id
    JOIN internship_programs ip ON ip.id = si.program_id
    LEFT JOIN attendance a ON a.student_internship_id = si.id
    GROUP BY si.id, sp.id, sp.student_code, p.full_name, ip.domain
  `);

  const lowAttendanceStudents = allAttStudents
    .map((r) => {
      const present = Number(r.present_days || 0);
      const total = Number(r.total_days || 0);
      return {
        ...r,
        present_days: present,
        total_days: total,
        percentage: total > 0 ? Number(((present / total) * 100).toFixed(1)) : 100
      };
    })
    .filter((r) => r.total_days > 0 && r.percentage < 80)
    .sort((a, b) => a.percentage - b.percentage)
    .slice(0, 5);

  const pendingEvaluations = await queryAll(`
    SELECT t.id, t.title, t.status, t.due_date, p.full_name as student_name
    FROM tasks t
    JOIN student_internships si ON si.id = t.student_internship_id
    JOIN student_profiles sp ON sp.id = si.student_id
    JOIN profiles p ON p.id = sp.profile_id
    WHERE t.status IN ('submitted', 'under_review')
    ORDER BY t.updated_at DESC
    LIMIT 5
  `);

  const pendingCompletions = await queryAll(`
    SELECT si.id, p.full_name as student_name, sp.student_code, ip.title as program_title, ip.domain, si.completion_date
    FROM student_internships si
    JOIN student_profiles sp ON sp.id = si.student_id
    JOIN profiles p ON p.id = sp.profile_id
    JOIN internship_programs ip ON ip.id = si.program_id
    WHERE si.status = 'pending_completion'
    LIMIT 5
  `);

  const recentCertificates = await queryAll(`
    SELECT id, certificate_number, student_name, internship_domain, issue_date, status
    FROM certificates
    ORDER BY created_at DESC
    LIMIT 5
  `);

  const recentActivities = await queryAll(`
    SELECT id, actor_name, actor_role, action, entity_type, entity_id, created_at
    FROM audit_logs
    ORDER BY created_at DESC
    LIMIT 8
  `);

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
router.get('/mentor', authenticate, authorize('mentor'), async (req, res) => {
  const mentorId = req.user.mentorProfileId;
  if (!mentorId) return res.json({ stats: {}, interns: [], pendingSubmissions: [], recentEvaluations: [] });

  const interns = await queryAll(`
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
  `, [mentorId]);

  const pendingSubmissions = await queryAll(`
    SELECT ts.id as submission_id, ts.task_id, ts.submission_notes, ts.submission_url, ts.created_at,
           t.title as task_title, t.status as task_status, p.full_name as student_name
    FROM task_submissions ts
    JOIN tasks t ON t.id = ts.task_id
    JOIN student_internships si ON si.id = t.student_internship_id
    JOIN student_profiles sp ON sp.id = si.student_id
    JOIN profiles p ON p.id = sp.profile_id
    WHERE si.mentor_id = ? AND t.status IN ('submitted', 'under_review')
    ORDER BY ts.created_at DESC
  `, [mentorId]);

  const recentEvaluations = await queryAll(`
    SELECT pe.*, p.full_name as student_name
    FROM performance_evaluations pe
    JOIN student_internships si ON si.id = pe.student_internship_id
    JOIN student_profiles sp ON sp.id = si.student_id
    JOIN profiles p ON p.id = sp.profile_id
    WHERE si.mentor_id = ?
    ORDER BY pe.created_at DESC
    LIMIT 5
  `, [mentorId]);

  res.json({
    stats: {
      assignedInterns: interns.length,
      activeInterns: interns.filter((i) => i.status === 'active').length,
      pendingReviews: pendingSubmissions.length,
      evaluationsSubmitted: recentEvaluations.length
    },
    interns: interns.map((i) => {
      const pDays = Number(i.present_days || 0);
      const tDays = Number(i.total_days || 0);
      return {
        ...i,
        present_days: pDays,
        total_days: tDays,
        completed_tasks: Number(i.completed_tasks || 0),
        total_tasks: Number(i.total_tasks || 0),
        attendancePct: tDays > 0 ? Number(((pDays / tDays) * 100).toFixed(1)) : 0
      };
    }),
    pendingSubmissions,
    recentEvaluations
  });
});

// GET /api/dashboard/student
router.get('/student', authenticate, authorize('student'), async (req, res) => {
  const studentId = req.user.studentProfileId;
  if (!studentId) return res.json({ internship: null });

  const internship = await queryOne(`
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
  `, [studentId]);

  if (!internship) return res.json({ internship: null });

  const att = await queryOne(`
    SELECT
      SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) as present_days,
      SUM(CASE WHEN status = 'absent' THEN 1 ELSE 0 END) as absent_days,
      SUM(CASE WHEN status = 'leave' THEN 1 ELSE 0 END) as leave_days,
      SUM(CASE WHEN status IN ('present', 'absent', 'leave') THEN 1 ELSE 0 END) as applicable_days
    FROM attendance WHERE student_internship_id = ?
  `, [internship.id]);

  const presentDays = Number(att?.present_days || 0);
  const applicableDays = Number(att?.applicable_days || 0);
  const attendancePct = applicableDays > 0 ? Number(((presentDays / applicableDays) * 100).toFixed(1)) : 0;

  const tasks = await queryAll('SELECT * FROM tasks WHERE student_internship_id = ? ORDER BY due_date ASC', [internship.id]);
  const evaluations = await queryAll(`
    SELECT pe.*, p.full_name as evaluator_name
    FROM performance_evaluations pe
    JOIN profiles p ON p.id = pe.evaluator_id
    WHERE pe.student_internship_id = ? AND pe.is_published = 1
    ORDER BY pe.created_at DESC
  `, [internship.id]);

  const certificate = await queryOne("SELECT * FROM certificates WHERE student_internship_id = ? AND status = 'issued'", [internship.id]);
  const recentAttendance = await queryAll(
    'SELECT attendance_date, status, remarks FROM attendance WHERE student_internship_id = ? ORDER BY attendance_date DESC LIMIT 10',
    [internship.id]
  );

  res.json({
    companyName: process.env.COMPANY_NAME || 'Acme Technologies Inc.',
    internship,
    stats: {
      attendancePercentage: attendancePct,
      presentDays,
      absentDays: Number(att?.absent_days || 0),
      leaveDays: Number(att?.leave_days || 0),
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
