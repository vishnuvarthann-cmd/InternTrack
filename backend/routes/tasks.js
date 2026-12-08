const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { queryOne, queryAll, execute, withTransaction } = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { upload, verifyUploadedFile } = require('../middleware/upload');
const { taskSchema, reviewTaskSchema } = require('../validators/schemas');
const { logAudit } = require('../utils/audit');
const { createNotification, notifyAdmins } = require('../utils/notify');

const router = express.Router();

// GET /api/tasks
router.get('/', authenticate, async (req, res) => {
  const { status = '', student_internship_id = '' } = req.query;
  const where = [];
  const params = [];

  if (req.user.role === 'student') {
    where.push('sp.profile_id = ?');
    params.push(req.user.id);
  } else if (req.user.role === 'mentor') {
    where.push('si.mentor_id = ?');
    params.push(req.user.mentorProfileId || 'none');
  }

  if (status) {
    where.push('t.status = ?');
    params.push(status);
  }
  if (student_internship_id) {
    where.push('t.student_internship_id = ?');
    params.push(student_internship_id);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const tasks = await queryAll(`
    SELECT t.*, p.full_name as student_name, sp.student_code, ip.domain,
           ab.full_name as assigned_by_name
    FROM tasks t
    JOIN student_internships si ON si.id = t.student_internship_id
    JOIN student_profiles sp ON sp.id = si.student_id
    JOIN profiles p ON p.id = sp.profile_id
    JOIN internship_programs ip ON ip.id = si.program_id
    JOIN profiles ab ON ab.id = t.assigned_by
    ${whereSql}
    ORDER BY t.due_date ASC
  `, params);

  const enriched = await Promise.all(
    tasks.map(async (t) => ({
      ...t,
      latest_submission: (await queryOne('SELECT * FROM task_submissions WHERE task_id = ? ORDER BY created_at DESC LIMIT 1', [t.id])) || null
    }))
  );

  res.json({ data: enriched });
});

// POST /api/tasks
router.post('/', authenticate, authorize('admin', 'mentor'), upload.single('attachment'), verifyUploadedFile, validate(taskSchema), async (req, res) => {
  const d = req.validated;
  const si = await queryOne(
    `SELECT si.*, sp.profile_id as student_profile_id
     FROM student_internships si
     JOIN student_profiles sp ON sp.id = si.student_id
     WHERE si.id = ?`,
    [d.student_internship_id]
  );

  if (!si) return res.status(404).json({ error: 'Student internship not found' });
  if (req.user.role === 'mentor' && si.mentor_id !== req.user.mentorProfileId) {
    return res.status(403).json({ error: 'You can only assign tasks to your own interns' });
  }

  const id = uuidv4();
  const attachmentUrl = req.file ? `/uploads/${req.file.filename}` : null;
  const attachmentName = req.file ? req.file.originalname : null;

  await execute(
    `INSERT INTO tasks (id, student_internship_id, assigned_by, title, description, priority, status, due_date, attachment_url, attachment_name)
     VALUES (?, ?, ?, ?, ?, ?, 'assigned', ?, ?, ?)`,
    [id, d.student_internship_id, req.user.id, d.title, d.description, d.priority, d.due_date, attachmentUrl, attachmentName]
  );

  createNotification({
    userId: si.student_profile_id,
    title: 'New Task Assigned',
    message: `"${d.title}" has been assigned to you (Due: ${d.due_date}).`,
    category: 'task',
    link: '/student/tasks'
  });

  logAudit({ req, action: 'TASK_CREATED', entityType: 'task', entityId: id, details: { title: d.title } });
  res.status(201).json({ message: 'Task created successfully', id });
});

// PATCH /api/tasks/:id/status
router.patch('/:id/status', authenticate, async (req, res) => {
  const { status } = req.body;
  const allowed = ['assigned', 'in_progress', 'submitted', 'under_review', 'completed', 'revision_required'];
  if (!allowed.includes(status)) return res.status(400).json({ error: 'Invalid status' });

  const task = await queryOne(
    `SELECT t.*, si.mentor_id, sp.profile_id as student_profile_id
     FROM tasks t
     JOIN student_internships si ON si.id = t.student_internship_id
     JOIN student_profiles sp ON sp.id = si.student_id
     WHERE t.id = ?`,
    [req.params.id]
  );

  if (!task) return res.status(404).json({ error: 'Task not found' });

  if (req.user.role === 'student') {
    if (task.student_profile_id !== req.user.id) return res.status(403).json({ error: 'Access denied' });
    if (!['in_progress', 'submitted'].includes(status)) {
      return res.status(403).json({ error: 'Students can only move tasks to In Progress or Submitted' });
    }
  }

  await execute("UPDATE tasks SET status = ?, updated_at = datetime('now') WHERE id = ?", [status, task.id]);
  res.json({ message: 'Task status updated' });
});

// POST /api/tasks/:id/submit
router.post('/:id/submit', authenticate, authorize('student'), upload.single('file'), verifyUploadedFile, async (req, res) => {
  const { submission_notes, submission_url } = req.body;
  if (!submission_notes || String(submission_notes).trim().length < 3) {
    return res.status(400).json({ error: 'Submission notes are required' });
  }

  const task = await queryOne(
    `SELECT t.*, sp.profile_id as student_profile_id, mp.profile_id as mentor_profile_id
     FROM tasks t
     JOIN student_internships si ON si.id = t.student_internship_id
     JOIN student_profiles sp ON sp.id = si.student_id
     LEFT JOIN mentor_profiles mp ON mp.id = si.mentor_id
     WHERE t.id = ?`,
    [req.params.id]
  );

  if (!task || task.student_profile_id !== req.user.id) {
    return res.status(403).json({ error: 'Task not found or access denied' });
  }

  const subId = uuidv4();
  const fileUrl = req.file ? `/uploads/${req.file.filename}` : null;
  const fileName = req.file ? req.file.originalname : null;

  try {
    await withTransaction(async (tx) => {
      await tx.execute(
        `INSERT INTO task_submissions (id, task_id, submitted_by, submission_notes, submission_url, file_url, file_name)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [subId, task.id, req.user.id, submission_notes, submission_url || null, fileUrl, fileName]
      );

      await tx.execute("UPDATE tasks SET status = 'submitted', updated_at = datetime('now') WHERE id = ?", [task.id]);
    });
  } catch (err) {
    console.error('Submit task error:', err.message);
    return res.status(500).json({ error: 'Failed to submit task' });
  }

  if (task.mentor_profile_id) {
    createNotification({
      userId: task.mentor_profile_id,
      title: 'Task Submitted for Review',
      message: `${req.user.full_name} submitted "${task.title}".`,
      category: 'task',
      link: '/mentor/submissions'
    });
  }

  notifyAdmins({
    title: 'Intern Task Submitted',
    message: `${req.user.full_name} submitted "${task.title}" for review.`,
    category: 'task',
    link: '/admin/tasks'
  });

  res.status(201).json({ message: 'Work submitted successfully', id: subId });
});

// POST /api/tasks/:id/review
router.post('/:id/review', authenticate, authorize('admin', 'mentor'), validate(reviewTaskSchema), async (req, res) => {
  const { status, mentor_feedback, rating } = req.validated;

  const task = await queryOne(
    `SELECT t.*, si.mentor_id, sp.profile_id as student_profile_id
     FROM tasks t
     JOIN student_internships si ON si.id = t.student_internship_id
     JOIN student_profiles sp ON sp.id = si.student_id
     WHERE t.id = ?`,
    [req.params.id]
  );

  if (!task) return res.status(404).json({ error: 'Task not found' });
  if (req.user.role === 'mentor' && task.mentor_id !== req.user.mentorProfileId) {
    return res.status(403).json({ error: 'Access denied' });
  }

  await execute("UPDATE tasks SET status = ?, updated_at = datetime('now') WHERE id = ?", [status, task.id]);

  const latestSub = await queryOne('SELECT id FROM task_submissions WHERE task_id = ? ORDER BY created_at DESC LIMIT 1', [task.id]);
  if (latestSub) {
    await execute(
      `UPDATE task_submissions
       SET mentor_feedback = ?, rating = COALESCE(?, rating), reviewed_by = ?, reviewed_at = datetime('now'), updated_at = datetime('now')
       WHERE id = ?`,
      [mentor_feedback || '', rating ? Number(rating) : null, req.user.id, latestSub.id]
    );
  }

  createNotification({
    userId: task.student_profile_id,
    title: 'Task Feedback Received',
    message: `Your task "${task.title}" was marked as ${status.replace('_', ' ')}.`,
    category: 'task',
    link: '/student/tasks'
  });

  logAudit({ req, action: 'TASK_REVIEWED', entityType: 'task', entityId: task.id, details: { status } });
  res.json({ message: 'Task review saved' });
});

module.exports = router;
