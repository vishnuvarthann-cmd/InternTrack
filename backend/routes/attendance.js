const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { queryOne, queryAll, execute, withTransaction } = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { attendanceMarkSchema, leaveRequestSchema } = require('../validators/schemas');
const { logAudit } = require('../utils/audit');
const { createNotification, notifyAdmins } = require('../utils/notify');

const router = express.Router();

// GET /api/attendance?date=YYYY-MM-DD&batch_id=&student_internship_id=&month=YYYY-MM
router.get('/', authenticate, async (req, res) => {
  const { date, batch_id, student_internship_id, month } = req.query;
  const where = [];
  const params = [];

  if (req.user.role === 'student') {
    where.push('sp.profile_id = ?');
    params.push(req.user.id);
  } else if (req.user.role === 'mentor') {
    where.push('si.mentor_id = ?');
    params.push(req.user.mentorProfileId || 'none');
  }

  if (date) {
    where.push('a.attendance_date = ?');
    params.push(date);
  }
  if (month) {
    where.push("strftime('%Y-%m', a.attendance_date) = ?");
    params.push(month);
  }
  if (batch_id) {
    where.push('si.batch_id = ?');
    params.push(batch_id);
  }
  if (student_internship_id) {
    where.push('a.student_internship_id = ?');
    params.push(student_internship_id);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const records = await queryAll(`
    SELECT a.*, si.student_id, sp.student_code, p.full_name as student_name,
           ip.domain, ib.name as batch_name
    FROM attendance a
    JOIN student_internships si ON si.id = a.student_internship_id
    JOIN student_profiles sp ON sp.id = si.student_id
    JOIN profiles p ON p.id = sp.profile_id
    JOIN internship_programs ip ON ip.id = si.program_id
    LEFT JOIN internship_batches ib ON ib.id = si.batch_id
    ${whereSql}
    ORDER BY a.attendance_date DESC, p.full_name ASC
  `, params);

  const summaryWhere = [];
  const summaryParams = [];
  if (req.user.role === 'student') {
    summaryWhere.push('sp.profile_id = ?');
    summaryParams.push(req.user.id);
  } else if (req.user.role === 'mentor') {
    summaryWhere.push('si.mentor_id = ?');
    summaryParams.push(req.user.mentorProfileId || 'none');
  }
  if (batch_id) {
    summaryWhere.push('si.batch_id = ?');
    summaryParams.push(batch_id);
  }
  const summaryWhereSql = summaryWhere.length ? `WHERE ${summaryWhere.join(' AND ')}` : '';

  const summaries = (await queryAll(`
    SELECT si.id as student_internship_id, sp.student_code, p.full_name as student_name,
           ip.domain, ib.name as batch_name,
           SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END) as present_days,
           SUM(CASE WHEN a.status = 'absent' THEN 1 ELSE 0 END) as absent_days,
           SUM(CASE WHEN a.status = 'leave' THEN 1 ELSE 0 END) as leave_days,
           SUM(CASE WHEN a.status = 'holiday' THEN 1 ELSE 0 END) as holiday_days,
           SUM(CASE WHEN a.status IN ('present', 'absent', 'leave') THEN 1 ELSE 0 END) as applicable_days
    FROM student_internships si
    JOIN student_profiles sp ON sp.id = si.student_id
    JOIN profiles p ON p.id = sp.profile_id
    JOIN internship_programs ip ON ip.id = si.program_id
    LEFT JOIN internship_batches ib ON ib.id = si.batch_id
    LEFT JOIN attendance a ON a.student_internship_id = si.id
    ${summaryWhereSql}
    GROUP BY si.id, sp.student_code, p.full_name, ip.domain, ib.name
    ORDER BY p.full_name ASC
  `, summaryParams)).map((s) => {
    const present = Number(s.present_days || 0);
    const applicable = Number(s.applicable_days || 0);
    return {
      ...s,
      present_days: present,
      absent_days: Number(s.absent_days || 0),
      leave_days: Number(s.leave_days || 0),
      holiday_days: Number(s.holiday_days || 0),
      applicable_days: applicable,
      percentage: applicable > 0 ? Number(((present / applicable) * 100).toFixed(1)) : 0
    };
  });

  res.json({ records, summaries });
});

// POST /api/attendance/mark
router.post('/mark', authenticate, authorize('admin', 'mentor'), validate(attendanceMarkSchema), async (req, res) => {
  const { records } = req.validated;

  if (req.user.role === 'mentor') {
    for (const rec of records) {
      const si = await queryOne('SELECT mentor_id FROM student_internships WHERE id = ?', [rec.student_internship_id]);
      if (!si || si.mentor_id !== req.user.mentorProfileId) {
        return res.status(403).json({ error: 'You can only mark attendance for your assigned interns' });
      }
    }
  }

  const upsertSql = `
    INSERT INTO attendance (id, student_internship_id, attendance_date, status, remarks, marked_by, updated_by)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(student_internship_id, attendance_date)
    DO UPDATE SET status = excluded.status, remarks = excluded.remarks, updated_by = excluded.updated_by, updated_at = datetime('now')
  `;

  try {
    await withTransaction(async (tx) => {
      for (const rec of records) {
        await tx.execute(upsertSql, [uuidv4(), rec.student_internship_id, rec.attendance_date, rec.status, rec.remarks || null, req.user.id, req.user.id]);

        const si = await tx.queryOne(
          `SELECT sp.profile_id FROM student_internships si
           JOIN student_profiles sp ON sp.id = si.student_id
           WHERE si.id = ?`,
          [rec.student_internship_id]
        );
        if (si) {
          createNotification({
            userId: si.profile_id,
            title: 'Attendance Updated',
            message: `Your attendance for ${rec.attendance_date} was marked as ${rec.status.toUpperCase()}.`,
            category: 'attendance',
            link: '/student/attendance'
          });
        }
      }
    });
  } catch (err) {
    console.error('Save attendance error:', err.message);
    return res.status(500).json({ error: 'Failed to save attendance' });
  }

  logAudit({
    req,
    action: 'ATTENDANCE_MARKED',
    entityType: 'attendance',
    details: { count: records.length, date: records[0]?.attendance_date }
  });

  res.json({ message: 'Attendance saved successfully', count: records.length });
});

// GET /api/attendance/leaves
router.get('/leaves', authenticate, async (req, res) => {
  const where = [];
  const params = [];
  if (req.user.role === 'student') {
    where.push('sp.profile_id = ?');
    params.push(req.user.id);
  } else if (req.user.role === 'mentor') {
    where.push('si.mentor_id = ?');
    params.push(req.user.mentorProfileId || 'none');
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const leaves = await queryAll(`
    SELECT lr.*, p.full_name as student_name, sp.student_code
    FROM leave_requests lr
    JOIN student_internships si ON si.id = lr.student_internship_id
    JOIN student_profiles sp ON sp.id = si.student_id
    JOIN profiles p ON p.id = sp.profile_id
    ${whereSql}
    ORDER BY lr.created_at DESC
  `, params);
  res.json({ data: leaves });
});

// POST /api/attendance/leaves
router.post('/leaves', authenticate, validate(leaveRequestSchema), async (req, res) => {
  const { student_internship_id, start_date, end_date, reason } = req.validated;
  if (req.user.role === 'student') {
    const si = await queryOne(
      `SELECT si.id FROM student_internships si
       JOIN student_profiles sp ON sp.id = si.student_id
       WHERE si.id = ? AND sp.profile_id = ?`,
      [student_internship_id, req.user.id]
    );
    if (!si) return res.status(403).json({ error: 'Invalid internship record' });
  }

  const id = uuidv4();
  await execute(
    `INSERT INTO leave_requests (id, student_internship_id, start_date, end_date, reason, status)
     VALUES (?, ?, ?, ?, ?, 'pending')`,
    [id, student_internship_id, start_date, end_date, reason]
  );

  notifyAdmins({
    title: 'New Leave Request',
    message: `${req.user.full_name} requested leave (${start_date} to ${end_date}).`,
    category: 'attendance',
    link: '/admin/attendance',
    excludeUserId: req.user.id
  });

  res.status(201).json({ message: 'Leave request submitted', id });
});

// PATCH /api/attendance/leaves/:id
router.patch('/leaves/:id', authenticate, authorize('admin', 'mentor'), async (req, res) => {
  const { status, review_notes } = req.body;
  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'Status must be approved or rejected' });
  }
  await execute(
    `UPDATE leave_requests
     SET status = ?, review_notes = ?, reviewed_by = ?, updated_at = datetime('now')
     WHERE id = ?`,
    [status, review_notes || null, req.user.id, req.params.id]
  );

  const lr = await queryOne(
    `SELECT sp.profile_id as student_profile_id
     FROM leave_requests lr
     JOIN student_internships si ON si.id = lr.student_internship_id
     JOIN student_profiles sp ON sp.id = si.student_id
     WHERE lr.id = ?`,
    [req.params.id]
  );

  if (lr) {
    createNotification({
      userId: lr.student_profile_id,
      title: `Leave Request ${status === 'approved' ? 'Approved' : 'Rejected'}`,
      message: `Your leave request was ${status} by ${req.user.full_name}.`,
      category: 'attendance',
      link: '/student/attendance'
    });
  }

  logAudit({ req, action: `LEAVE_${status.toUpperCase()}`, entityType: 'leave_request', entityId: req.params.id });
  res.json({ message: `Leave request ${status}` });
});

module.exports = router;
