const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { queryOne, queryAll, execute } = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { evaluationSchema } = require('../validators/schemas');
const { logAudit } = require('../utils/audit');
const { createNotification, notifyAdmins } = require('../utils/notify');

const router = express.Router();

// GET /api/evaluations
router.get('/', authenticate, async (req, res) => {
  const where = [];
  const params = [];

  if (req.user.role === 'student') {
    where.push('sp.profile_id = ? AND pe.is_published = 1');
    params.push(req.user.id);
  } else if (req.user.role === 'mentor') {
    where.push('si.mentor_id = ?');
    params.push(req.user.mentorProfileId || 'none');
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const data = await queryAll(`
    SELECT pe.*, p.full_name as student_name, sp.student_code, ip.domain,
           ev.full_name as evaluator_name
    FROM performance_evaluations pe
    JOIN student_internships si ON si.id = pe.student_internship_id
    JOIN student_profiles sp ON sp.id = si.student_id
    JOIN profiles p ON p.id = sp.profile_id
    JOIN internship_programs ip ON ip.id = si.program_id
    JOIN profiles ev ON ev.id = pe.evaluator_id
    ${whereSql}
    ORDER BY pe.created_at DESC
  `, params);

  res.json({ data });
});

// POST /api/evaluations
router.post('/', authenticate, authorize('admin', 'mentor'), validate(evaluationSchema), async (req, res) => {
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
    return res.status(403).json({ error: 'You can only evaluate interns assigned to you' });
  }

  const overall = Number((
    (d.technical_skills + d.communication + d.problem_solving + d.task_completion + d.professionalism + d.attendance_score) / 6
  ).toFixed(2));

  const id = uuidv4();
  await execute(
    `INSERT INTO performance_evaluations (
      id, student_internship_id, evaluator_id, evaluation_period,
      technical_skills, communication, problem_solving, task_completion, professionalism, attendance_score,
      overall_score, feedback, is_published
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id, d.student_internship_id, req.user.id, d.evaluation_period,
      d.technical_skills, d.communication, d.problem_solving, d.task_completion, d.professionalism, d.attendance_score,
      overall, d.feedback, d.is_published ? 1 : 0
    ]
  );

  if (d.is_published) {
    createNotification({
      userId: si.student_profile_id,
      title: 'Performance Evaluation Published',
      message: `Your ${d.evaluation_period} evaluation is now available (Overall Score: ${overall}/10).`,
      category: 'evaluation',
      link: '/student/progress'
    });

    notifyAdmins({
      title: 'Evaluation Submitted',
      message: `${req.user.full_name} published "${d.evaluation_period}" (${overall}/10).`,
      category: 'evaluation',
      link: '/admin/completion',
      excludeUserId: req.user.id
    });
  }

  logAudit({ req, action: 'EVALUATION_CREATED', entityType: 'performance_evaluation', entityId: id, details: { overall } });
  res.status(201).json({ message: 'Performance evaluation saved', id, overall_score: overall });
});

module.exports = router;
