const express = require('express');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { queryOne, queryAll, execute, withTransaction } = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { upload, verifyUploadedFile } = require('../middleware/upload');
const { createStudentSchema, updateStudentSchema } = require('../validators/schemas');
const { logAudit } = require('../utils/audit');
const { createNotification } = require('../utils/notify');

const router = express.Router();

// GET /api/students
router.get('/', authenticate, authorize('admin', 'mentor'), async (req, res) => {
  const { search = '', department = '', domain = '', status = '', graduation_year = '', sort = 'newest', page = 1, limit = 10 } = req.query;

  const where = [];
  const params = [];

  if (req.user.role === 'mentor') {
    where.push('si.mentor_id = ?');
    params.push(req.user.mentorProfileId || 'none');
  }

  if (search) {
    where.push('(lower(p.full_name) LIKE lower(?) OR lower(sp.student_code) LIKE lower(?) OR lower(p.email) LIKE lower(?))');
    const q = `%${search}%`;
    params.push(q, q, q);
  }
  if (department) {
    where.push('sp.department = ?');
    params.push(department);
  }
  if (domain) {
    where.push('ip.domain = ?');
    params.push(domain);
  }
  if (status) {
    where.push('si.status = ?');
    params.push(status);
  }
  if (graduation_year) {
    where.push('sp.graduation_year = ?');
    params.push(Number(graduation_year));
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const orderSql =
    sort === 'name_asc' ? 'ORDER BY p.full_name ASC' :
    sort === 'name_desc' ? 'ORDER BY p.full_name DESC' :
    sort === 'oldest' ? 'ORDER BY p.created_at ASC' :
    'ORDER BY p.created_at DESC';

  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.min(100, Math.max(1, Number(limit)));
  const offset = (pageNum - 1) * limitNum;

  const baseQuery = `
    FROM student_profiles sp
    JOIN profiles p ON p.id = sp.profile_id
    LEFT JOIN student_internships si ON si.student_id = sp.id
    LEFT JOIN internship_programs ip ON ip.id = si.program_id
    LEFT JOIN internship_batches ib ON ib.id = si.batch_id
    LEFT JOIN mentor_profiles mp ON mp.id = si.mentor_id
    LEFT JOIN profiles mp_p ON mp_p.id = mp.profile_id
    ${whereSql}
  `;

  const total = Number((await queryOne(`SELECT COUNT(DISTINCT sp.id) as c ${baseQuery}`, params)).c);

  const rows = await queryAll(
    `SELECT sp.id, sp.profile_id, sp.student_code, sp.college, sp.registration_number, sp.department, sp.graduation_year, sp.skills,
            p.full_name, p.email, p.phone, p.avatar_url, p.account_status, p.created_at,
            si.id as internship_id, si.joining_date, si.completion_date, si.status as internship_status,
            ip.id as program_id, ip.title as program_title, ip.domain, ip.duration_weeks,
            ib.id as batch_id, ib.name as batch_name,
            mp.id as mentor_id, mp_p.full_name as mentor_name
     ${baseQuery}
     ${orderSql}
     LIMIT ? OFFSET ?`,
    [...params, limitNum, offset]
  );

  res.json({
    data: rows,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum)
    }
  });
});

// POST /api/students
router.post('/', authenticate, authorize('admin'), upload.single('avatar'), verifyUploadedFile, validate(createStudentSchema), async (req, res) => {
  const data = req.validated;

  const existingEmail = await queryOne('SELECT id FROM profiles WHERE lower(email) = lower(?)', [data.email]);
  if (existingEmail) {
    return res.status(409).json({ error: 'A user with this email already exists' });
  }

  const existingReg = await queryOne('SELECT id FROM student_profiles WHERE registration_number = ?', [data.registration_number]);
  if (existingReg) {
    return res.status(409).json({ error: 'A student with this registration number already exists' });
  }

  const profileId = uuidv4();
  const studentProfileId = uuidv4();
  const internshipId = uuidv4();
  const count = Number((await queryOne('SELECT COUNT(*) as c FROM student_profiles')).c);
  const studentCode = `INT-2026-${String(count + 1).padStart(3, '0')}`;
  const passwordHash = bcrypt.hashSync(data.password || 'Password123!', 10);
  const avatarUrl = req.file ? `/uploads/${req.file.filename}` : null;

  try {
    await withTransaction(async (tx) => {
      await tx.execute(
        `INSERT INTO profiles (id, email, password_hash, full_name, role, phone, avatar_url, account_status)
         VALUES (?, ?, ?, ?, 'student', ?, ?, ?)`,
        [profileId, data.email, passwordHash, data.full_name, data.phone, avatarUrl, data.account_status]
      );

      await tx.execute(
        `INSERT INTO student_profiles (id, profile_id, student_code, college, registration_number, department, graduation_year, skills)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [studentProfileId, profileId, studentCode, data.college, data.registration_number, data.department, data.graduation_year, data.skills || '']
      );

      await tx.execute(
        `INSERT INTO student_internships (id, student_id, program_id, batch_id, mentor_id, joining_date, completion_date, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'active')`,
        [internshipId, studentProfileId, data.program_id, data.batch_id || null, data.mentor_id || null, data.joining_date, data.completion_date]
      );
    });
  } catch (err) {
    console.error('Register student error:', err.message);
    return res.status(500).json({ error: 'Failed to register student' });
  }

  createNotification({
    userId: profileId,
    title: 'Welcome to InternTrack',
    message: 'Your internship account has been created and you have been enrolled in your program.',
    category: 'student',
    link: '/student/internship'
  });

  if (data.mentor_id) {
    const mentor = await queryOne('SELECT profile_id FROM mentor_profiles WHERE id = ?', [data.mentor_id]);
    if (mentor) {
      createNotification({
        userId: mentor.profile_id,
        title: 'New Intern Assigned',
        message: `${data.full_name} (${studentCode}) has been assigned to your mentorship.`,
        category: 'student',
        link: '/mentor/interns'
      });
    }
  }

  logAudit({
    req,
    action: 'STUDENT_REGISTERED',
    entityType: 'student_profile',
    entityId: studentProfileId,
    details: { studentCode, fullName: data.full_name, email: data.email }
  });

  res.status(201).json({
    message: 'Student registered successfully',
    student: { id: studentProfileId, student_code: studentCode, full_name: data.full_name, email: data.email }
  });
});

// GET /api/students/:id
router.get('/:id', authenticate, async (req, res) => {
  const { id } = req.params;
  const student = await queryOne(
    `SELECT sp.*, p.full_name, p.email, p.phone, p.avatar_url, p.account_status, p.created_at as registered_at
     FROM student_profiles sp
     JOIN profiles p ON p.id = sp.profile_id
     WHERE sp.id = ?`,
    [id]
  );

  if (!student) return res.status(404).json({ error: 'Student not found' });

  if (req.user.role === 'student' && student.profile_id !== req.user.id) {
    return res.status(403).json({ error: 'Access denied' });
  }

  const internship = await queryOne(
    `SELECT si.*, ip.title as program_title, ip.domain, ip.duration_weeks,
            ib.name as batch_name, ib.batch_code,
            mp.id as mentor_id, mp.designation as mentor_designation, mp.department as mentor_department,
            mp_p.full_name as mentor_name, mp_p.email as mentor_email, mp_p.phone as mentor_phone
     FROM student_internships si
     JOIN internship_programs ip ON ip.id = si.program_id
     LEFT JOIN internship_batches ib ON ib.id = si.batch_id
     LEFT JOIN mentor_profiles mp ON mp.id = si.mentor_id
     LEFT JOIN profiles mp_p ON mp_p.id = mp.profile_id
     WHERE si.student_id = ?
     ORDER BY si.created_at DESC LIMIT 1`,
    [student.id]
  );

  if (req.user.role === 'mentor' && internship?.mentor_id !== req.user.mentorProfileId) {
    return res.status(403).json({ error: 'You can only view interns assigned to you' });
  }

  let attendanceSummary = { present: 0, absent: 0, leave: 0, holiday: 0, percentage: 0 };
  let attendanceRecords = [];
  let tasks = [];
  let evaluations = [];
  let certificate = null;

  if (internship) {
    attendanceRecords = await queryAll(
      'SELECT * FROM attendance WHERE student_internship_id = ? ORDER BY attendance_date DESC',
      [internship.id]
    );

    const present = attendanceRecords.filter((a) => a.status === 'present').length;
    const absent = attendanceRecords.filter((a) => a.status === 'absent').length;
    const leave = attendanceRecords.filter((a) => a.status === 'leave').length;
    const holiday = attendanceRecords.filter((a) => a.status === 'holiday').length;
    const applicable = present + absent + leave;
    attendanceSummary = {
      present,
      absent,
      leave,
      holiday,
      percentage: applicable > 0 ? Number(((present / applicable) * 100).toFixed(1)) : 0
    };

    tasks = await queryAll('SELECT * FROM tasks WHERE student_internship_id = ? ORDER BY due_date DESC', [internship.id]);
    evaluations = await queryAll(
      `SELECT pe.*, p.full_name as evaluator_name
       FROM performance_evaluations pe
       JOIN profiles p ON p.id = pe.evaluator_id
       WHERE pe.student_internship_id = ?
       ORDER BY pe.created_at DESC`,
      [internship.id]
    );
    certificate = (await queryOne('SELECT * FROM certificates WHERE student_internship_id = ?', [internship.id])) || null;
  }

  const timeline = await queryAll(
    `SELECT action, entity_type, details, created_at, actor_name
     FROM audit_logs
     WHERE entity_id = ? OR entity_id = ?
     ORDER BY created_at DESC LIMIT 15`,
    [student.id, internship?.id || '']
  );

  res.json({
    student,
    internship,
    attendanceSummary,
    attendanceRecords,
    tasks,
    evaluations,
    certificate,
    timeline
  });
});

// PATCH /api/students/:id
router.patch('/:id', authenticate, authorize('admin'), validate(updateStudentSchema), async (req, res) => {
  const { id } = req.params;
  const student = await queryOne('SELECT * FROM student_profiles WHERE id = ?', [id]);
  if (!student) return res.status(404).json({ error: 'Student not found' });

  const { full_name, email, phone, password, college, department, graduation_year, skills, account_status, mentor_id, batch_id, status } = req.validated;

  if (email) {
    const dup = await queryOne('SELECT id FROM profiles WHERE lower(email) = lower(?) AND id != ?', [email, student.profile_id]);
    if (dup) return res.status(409).json({ error: 'Another user already uses this email' });
  }

  const passwordHash = password && String(password).length >= 6 ? bcrypt.hashSync(password, 10) : null;

  if (full_name || email || phone || account_status || passwordHash) {
    await execute(
      `UPDATE profiles
       SET full_name = COALESCE(?, full_name),
           email = COALESCE(?, email),
           phone = COALESCE(?, phone),
           password_hash = COALESCE(?, password_hash),
           account_status = COALESCE(?, account_status),
           updated_at = datetime('now')
       WHERE id = ?`,
      [full_name ?? null, email ?? null, phone ?? null, passwordHash, account_status ?? null, student.profile_id]
    );
  }

  await execute(
    `UPDATE student_profiles
     SET college = COALESCE(?, college),
         department = COALESCE(?, department),
         graduation_year = COALESCE(?, graduation_year),
         skills = COALESCE(?, skills),
         updated_at = datetime('now')
     WHERE id = ?`,
    [college ?? null, department ?? null, graduation_year ?? null, skills ?? null, id]
  );

  if (mentor_id !== undefined || batch_id !== undefined || status !== undefined) {
    await execute(
      `UPDATE student_internships
       SET mentor_id = COALESCE(?, mentor_id),
           batch_id = COALESCE(?, batch_id),
           status = COALESCE(?, status),
           updated_at = datetime('now')
       WHERE student_id = ?`,
      [mentor_id ?? null, batch_id ?? null, status ?? null, id]
    );
  }

  logAudit({ req, action: 'STUDENT_UPDATED', entityType: 'student_profile', entityId: id });
  res.json({ message: 'Student updated successfully' });
});

// DELETE /api/students/:id
router.delete('/:id', authenticate, authorize('admin'), async (req, res) => {
  const { id } = req.params;
  const student = await queryOne(
    `SELECT sp.id, sp.profile_id, sp.student_code, p.full_name
     FROM student_profiles sp
     JOIN profiles p ON p.id = sp.profile_id
     WHERE sp.id = ?`,
    [id]
  );

  if (!student) return res.status(404).json({ error: 'Student not found' });

  await execute('DELETE FROM profiles WHERE id = ?', [student.profile_id]);
  logAudit({
    req,
    action: 'STUDENT_DELETED',
    entityType: 'student_profile',
    entityId: id,
    details: { studentCode: student.student_code, fullName: student.full_name }
  });

  res.json({ message: 'Student deleted successfully' });
});

module.exports = router;
