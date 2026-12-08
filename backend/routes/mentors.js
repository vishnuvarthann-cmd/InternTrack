const express = require('express');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { queryOne, queryAll, execute, withTransaction } = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { createMentorSchema, updateMentorSchema } = require('../validators/schemas');
const { logAudit } = require('../utils/audit');

const router = express.Router();

// GET /api/mentors
router.get('/', authenticate, authorize('admin', 'mentor'), async (req, res) => {
  const mentors = (await queryAll(`
    SELECT mp.*, p.full_name, p.email, p.phone, p.account_status,
           (SELECT COUNT(*) FROM student_internships si WHERE si.mentor_id = mp.id AND si.status IN ('active', 'onboarding')) as active_interns_count,
           (SELECT COUNT(*) FROM student_internships si WHERE si.mentor_id = mp.id) as total_interns_count
    FROM mentor_profiles mp
    JOIN profiles p ON p.id = mp.profile_id
    ORDER BY p.full_name ASC
  `)).map((m) => ({
    ...m,
    active_interns_count: Number(m.active_interns_count || 0),
    total_interns_count: Number(m.total_interns_count || 0)
  }));

  res.json({ data: mentors });
});

// POST /api/mentors
router.post('/', authenticate, authorize('admin'), validate(createMentorSchema), async (req, res) => {
  const data = req.validated;
  const exists = await queryOne('SELECT id FROM profiles WHERE lower(email) = lower(?)', [data.email]);
  if (exists) return res.status(409).json({ error: 'Email already registered' });

  const empExists = await queryOne('SELECT id FROM mentor_profiles WHERE employee_id = ?', [data.employee_id]);
  if (empExists) return res.status(409).json({ error: 'Employee ID already exists' });

  const profileId = uuidv4();
  const mentorId = uuidv4();
  const passwordHash = bcrypt.hashSync(data.password || 'Password123!', 10);

  try {
    await withTransaction(async (tx) => {
      await tx.execute(
        `INSERT INTO profiles (id, email, password_hash, full_name, role, phone, account_status)
         VALUES (?, ?, ?, ?, 'mentor', ?, 'active')`,
        [profileId, data.email, passwordHash, data.full_name, data.phone]
      );

      await tx.execute(
        `INSERT INTO mentor_profiles (id, profile_id, employee_id, department, designation, expertise, max_interns, bio)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [mentorId, profileId, data.employee_id, data.department, data.designation, data.expertise, data.max_interns, data.bio || '']
      );
    });
  } catch (err) {
    console.error('Create mentor error:', err.message);
    return res.status(500).json({ error: 'Failed to create mentor' });
  }

  logAudit({ req, action: 'MENTOR_CREATED', entityType: 'mentor_profile', entityId: mentorId, details: { fullName: data.full_name } });
  res.status(201).json({ message: 'Mentor created successfully', id: mentorId });
});

// PATCH /api/mentors/:id
router.patch('/:id', authenticate, authorize('admin'), validate(updateMentorSchema), async (req, res) => {
  const { id } = req.params;
  const mentor = await queryOne('SELECT * FROM mentor_profiles WHERE id = ?', [id]);
  if (!mentor) return res.status(404).json({ error: 'Mentor not found' });

  const { full_name, email, phone, password, department, designation, expertise, max_interns, account_status } = req.validated;

  if (email) {
    const dup = await queryOne('SELECT id FROM profiles WHERE lower(email) = lower(?) AND id != ?', [email, mentor.profile_id]);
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
      [full_name ?? null, email ?? null, phone ?? null, passwordHash, account_status ?? null, mentor.profile_id]
    );
  }

  await execute(
    `UPDATE mentor_profiles
     SET department = COALESCE(?, department),
         designation = COALESCE(?, designation),
         expertise = COALESCE(?, expertise),
         max_interns = COALESCE(?, max_interns),
         updated_at = datetime('now')
     WHERE id = ?`,
    [department ?? null, designation ?? null, expertise ?? null, max_interns ? Number(max_interns) : null, id]
  );

  logAudit({ req, action: 'MENTOR_UPDATED', entityType: 'mentor_profile', entityId: id });
  res.json({ message: 'Mentor updated successfully' });
});

// DELETE /api/mentors/:id
router.delete('/:id', authenticate, authorize('admin'), async (req, res) => {
  const { id } = req.params;
  const mentor = await queryOne(
    `SELECT mp.id, mp.profile_id, p.full_name
     FROM mentor_profiles mp
     JOIN profiles p ON p.id = mp.profile_id
     WHERE mp.id = ?`,
    [id]
  );

  if (!mentor) return res.status(404).json({ error: 'Mentor not found' });

  await execute('DELETE FROM profiles WHERE id = ?', [mentor.profile_id]);
  logAudit({
    req,
    action: 'MENTOR_DELETED',
    entityType: 'mentor_profile',
    entityId: id,
    details: { fullName: mentor.full_name }
  });

  res.json({ message: 'Mentor deleted successfully' });
});

module.exports = router;
