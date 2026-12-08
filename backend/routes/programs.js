const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { db } = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { programSchema, batchSchema, updateProgramSchema } = require('../validators/schemas');
const { logAudit } = require('../utils/audit');

const router = express.Router();

// GET /api/programs
router.get('/', authenticate, (req, res) => {
  const programs = db.prepare(`
    SELECT ip.*,
           (SELECT COUNT(*) FROM student_internships si WHERE si.program_id = ip.id) as student_count,
           (SELECT COUNT(DISTINCT si.mentor_id) FROM student_internships si WHERE si.program_id = ip.id AND si.mentor_id IS NOT NULL) as mentor_count,
           (SELECT COUNT(*) FROM student_internships si WHERE si.program_id = ip.id AND si.status = 'completed') as completed_count
    FROM internship_programs ip
    ORDER BY ip.start_date DESC
  `).all();

  res.json({ data: programs });
});

// GET /api/programs/:id
router.get('/:id', authenticate, (req, res) => {
  const program = db.prepare('SELECT * FROM internship_programs WHERE id = ?').get(req.params.id);
  if (!program) return res.status(404).json({ error: 'Program not found' });

  const batches = db.prepare('SELECT * FROM internship_batches WHERE program_id = ? ORDER BY start_date DESC').all(program.id);

  const students = db.prepare(`
    SELECT si.id as internship_id, si.status, si.joining_date, si.completion_date,
           sp.id as student_id, sp.student_code, sp.department, p.full_name, p.email,
           mp_p.full_name as mentor_name,
           (SELECT COUNT(*) FROM tasks t WHERE t.student_internship_id = si.id AND t.status = 'completed') as completed_tasks,
           (SELECT COUNT(*) FROM tasks t WHERE t.student_internship_id = si.id) as total_tasks
    FROM student_internships si
    JOIN student_profiles sp ON sp.id = si.student_id
    JOIN profiles p ON p.id = sp.profile_id
    LEFT JOIN mentor_profiles mp ON mp.id = si.mentor_id
    LEFT JOIN profiles mp_p ON mp_p.id = mp.profile_id
    WHERE si.program_id = ?
    ORDER BY p.full_name ASC
  `).all(program.id);

  res.json({ program, batches, students });
});

// POST /api/programs
router.post('/', authenticate, authorize('admin'), validate(programSchema), (req, res) => {
  const d = req.validated;
  const id = uuidv4();
  db.prepare(`
    INSERT INTO internship_programs (id, title, domain, description, duration_weeks, working_days, min_attendance_pct, start_date, end_date, status, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, d.title, d.domain, d.description, d.duration_weeks, d.working_days, d.min_attendance_pct, d.start_date, d.end_date, d.status, req.user.id);

  logAudit({ req, action: 'PROGRAM_CREATED', entityType: 'internship_program', entityId: id, details: { title: d.title } });
  res.status(201).json({ message: 'Program created', id });
});

// PATCH /api/programs/:id
router.patch('/:id', authenticate, authorize('admin'), validate(updateProgramSchema), (req, res) => {
  const existing = db.prepare('SELECT * FROM internship_programs WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Program not found' });

  const { title, domain, description, duration_weeks, working_days, min_attendance_pct, start_date, end_date, status } = req.validated;
  db.prepare(`
    UPDATE internship_programs
    SET title = COALESCE(?, title),
        domain = COALESCE(?, domain),
        description = COALESCE(?, description),
        duration_weeks = COALESCE(?, duration_weeks),
        working_days = COALESCE(?, working_days),
        min_attendance_pct = COALESCE(?, min_attendance_pct),
        start_date = COALESCE(?, start_date),
        end_date = COALESCE(?, end_date),
        status = COALESCE(?, status),
        updated_at = datetime('now')
    WHERE id = ?
  `).run(title ?? null, domain ?? null, description ?? null, duration_weeks ?? null, working_days ?? null, min_attendance_pct ?? null, start_date ?? null, end_date ?? null, status ?? null, req.params.id);

  logAudit({ req, action: 'PROGRAM_UPDATED', entityType: 'internship_program', entityId: req.params.id });
  res.json({ message: 'Program updated' });
});

// GET /api/programs/batches/all
router.get('/batches/all', authenticate, (req, res) => {
  const batches = db.prepare(`
    SELECT ib.*, ip.title as program_title, ip.domain,
           (SELECT COUNT(*) FROM student_internships si WHERE si.batch_id = ib.id) as enrolled_count
    FROM internship_batches ib
    JOIN internship_programs ip ON ip.id = ib.program_id
    ORDER BY ib.start_date DESC
  `).all();
  res.json({ data: batches });
});

// POST /api/programs/batches
router.post('/batches', authenticate, authorize('admin'), validate(batchSchema), (req, res) => {
  const d = req.validated;
  const dup = db.prepare('SELECT id FROM internship_batches WHERE batch_code = ?').get(d.batch_code);
  if (dup) return res.status(409).json({ error: 'Batch code already exists' });

  const id = uuidv4();
  db.prepare(`
    INSERT INTO internship_batches (id, program_id, name, batch_code, start_date, end_date, capacity, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, d.program_id, d.name, d.batch_code, d.start_date, d.end_date, d.capacity, d.status);

  logAudit({ req, action: 'BATCH_CREATED', entityType: 'internship_batch', entityId: id, details: { name: d.name } });
  res.status(201).json({ message: 'Batch created', id });
});

module.exports = router;
