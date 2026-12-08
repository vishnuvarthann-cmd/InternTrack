const express = require('express');
const { queryAll } = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// GET /api/reports/summary?domain=&department=&batch_id=
router.get('/summary', authenticate, authorize('admin'), async (req, res) => {
  const { domain = '', department = '', batch_id = '' } = req.query;
  const where = [];
  const params = [];

  if (domain) {
    where.push('ip.domain = ?');
    params.push(domain);
  }
  if (department) {
    where.push('sp.department = ?');
    params.push(department);
  }
  if (batch_id) {
    where.push('si.batch_id = ?');
    params.push(batch_id);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const rows = (await queryAll(`
    SELECT sp.student_code, p.full_name as student_name, p.email, sp.department, sp.college, sp.graduation_year,
           ip.title as program_title, ip.domain, ib.name as batch_name,
           mp_p.full_name as mentor_name, si.joining_date, si.completion_date, si.status as internship_status,
           (SELECT COUNT(*) FROM attendance a WHERE a.student_internship_id = si.id AND a.status = 'present') as present_days,
           (SELECT COUNT(*) FROM attendance a WHERE a.student_internship_id = si.id AND a.status IN ('present','absent','leave')) as applicable_days,
           (SELECT COUNT(*) FROM tasks t WHERE t.student_internship_id = si.id AND t.status = 'completed') as completed_tasks,
           (SELECT COUNT(*) FROM tasks t WHERE t.student_internship_id = si.id) as total_tasks,
           (SELECT AVG(overall_score) FROM performance_evaluations pe WHERE pe.student_internship_id = si.id) as avg_performance,
           c.certificate_number, c.status as certificate_status
    FROM student_internships si
    JOIN student_profiles sp ON sp.id = si.student_id
    JOIN profiles p ON p.id = sp.profile_id
    JOIN internship_programs ip ON ip.id = si.program_id
    LEFT JOIN internship_batches ib ON ib.id = si.batch_id
    LEFT JOIN mentor_profiles mp ON mp.id = si.mentor_id
    LEFT JOIN profiles mp_p ON mp_p.id = mp.profile_id
    LEFT JOIN certificates c ON c.student_internship_id = si.id
    ${whereSql}
    ORDER BY p.full_name ASC
  `, params)).map((r) => {
    const present = Number(r.present_days || 0);
    const applicable = Number(r.applicable_days || 0);
    return {
      ...r,
      present_days: present,
      applicable_days: applicable,
      completed_tasks: Number(r.completed_tasks || 0),
      total_tasks: Number(r.total_tasks || 0),
      avg_performance: r.avg_performance ? Number(Number(r.avg_performance).toFixed(2)) : null,
      attendance_pct: applicable > 0 ? Number(((present / applicable) * 100).toFixed(1)) : 0
    };
  });

  res.json({ data: rows });
});

// GET /api/reports/export/csv
router.get('/export/csv', authenticate, authorize('admin'), async (req, res) => {
  const rows = await queryAll(`
    SELECT sp.student_code, p.full_name, p.email, sp.department, ip.domain,
           si.status, si.joining_date, si.completion_date,
           (SELECT COUNT(*) FROM attendance a WHERE a.student_internship_id = si.id AND a.status = 'present') as present_days,
           (SELECT COUNT(*) FROM attendance a WHERE a.student_internship_id = si.id AND a.status IN ('present','absent','leave')) as applicable_days,
           c.certificate_number
    FROM student_internships si
    JOIN student_profiles sp ON sp.id = si.student_id
    JOIN profiles p ON p.id = sp.profile_id
    JOIN internship_programs ip ON ip.id = si.program_id
    LEFT JOIN certificates c ON c.student_internship_id = si.id
    ORDER BY sp.student_code ASC
  `);

  const headers = ['Student Code', 'Full Name', 'Email', 'Department', 'Domain', 'Status', 'Joining Date', 'Completion Date', 'Attendance %', 'Certificate ID'];
  const csvLines = [
    headers.join(','),
    ...rows.map((r) => {
      const present = Number(r.present_days || 0);
      const applicable = Number(r.applicable_days || 0);
      const pct = applicable > 0 ? ((present / applicable) * 100).toFixed(1) : '0.0';
      return [
        r.student_code,
        `"${r.full_name}"`,
        r.email,
        `"${r.department}"`,
        `"${r.domain}"`,
        r.status,
        r.joining_date,
        r.completion_date,
        pct,
        r.certificate_number || 'N/A'
      ].join(',');
    })
  ];

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="interntrack-report.csv"');
  res.send(csvLines.join('\n'));
});

// GET /api/reports/audit-logs
router.get('/audit-logs', authenticate, authorize('admin'), async (req, res) => {
  const logs = await queryAll('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 100');
  res.json({ data: logs });
});

module.exports = router;
