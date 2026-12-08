const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { db } = require('../config/db');
const { authenticate, JWT_SECRET } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { loginSchema } = require('../validators/schemas');
const { logAudit } = require('../utils/audit');

const router = express.Router();

// POST /api/auth/login
router.post('/login', validate(loginSchema), (req, res) => {
  const { email, password } = req.validated;
  const user = db.prepare(`
    SELECT id, email, password_hash, full_name, role, phone, avatar_url, account_status
    FROM profiles
    WHERE lower(email) = lower(?)
  `).get(email);

  if (!user || !user.password_hash || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  if (user.account_status !== 'active') {
    return res.status(403).json({ error: 'Your account is currently inactive. Contact an administrator.' });
  }

  db.prepare("UPDATE profiles SET last_login_at = datetime('now') WHERE id = ?").run(user.id);

  const token = jwt.sign(
    { sub: user.id, role: user.role },
    JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

  logAudit({
    req,
    actor: user,
    action: 'USER_LOGIN',
    entityType: 'profile',
    entityId: user.id
  });

  const { password_hash, ...safeUser } = user;
  res.json({ token, user: safeUser });
});

// GET /api/auth/me
router.get('/me', authenticate, (req, res) => {
  let extra = {};
  if (req.user.role === 'student') {
    const sp = db.prepare('SELECT * FROM student_profiles WHERE profile_id = ?').get(req.user.id);
    const si = sp
      ? db.prepare(`
          SELECT si.*, ip.title as program_title, ip.domain, ib.name as batch_name,
                 mp.designation as mentor_designation, p.full_name as mentor_name, p.email as mentor_email
          FROM student_internships si
          JOIN internship_programs ip ON ip.id = si.program_id
          LEFT JOIN internship_batches ib ON ib.id = si.batch_id
          LEFT JOIN mentor_profiles mp ON mp.id = si.mentor_id
          LEFT JOIN profiles p ON p.id = mp.profile_id
          WHERE si.student_id = ?
          ORDER BY si.created_at DESC LIMIT 1
        `).get(sp.id)
      : null;
    extra = { studentProfile: sp, activeInternship: si };
  } else if (req.user.role === 'mentor') {
    const mp = db.prepare('SELECT * FROM mentor_profiles WHERE profile_id = ?').get(req.user.id);
    extra = { mentorProfile: mp };
  }

  res.json({ user: req.user, ...extra });
});

// PATCH /api/auth/profile
router.patch('/profile', authenticate, (req, res) => {
  const { full_name, phone } = req.body;
  if (!full_name || String(full_name).trim().length < 2) {
    return res.status(400).json({ error: 'Full name must be at least 2 characters' });
  }

  db.prepare(`
    UPDATE profiles
    SET full_name = ?, phone = COALESCE(?, phone), updated_at = datetime('now')
    WHERE id = ?
  `).run(String(full_name).trim(), phone ?? null, req.user.id);

  const updated = db.prepare('SELECT id, email, full_name, role, phone, avatar_url, account_status FROM profiles WHERE id = ?').get(req.user.id);
  res.json({ user: updated });
});

// PATCH /api/auth/password
router.patch('/password', authenticate, (req, res) => {
  const { current_password, new_password } = req.body;
  if (!current_password || !new_password || new_password.length < 6) {
    return res.status(400).json({ error: 'Current password and new password (min 6 chars) are required' });
  }

  const user = db.prepare('SELECT password_hash FROM profiles WHERE id = ?').get(req.user.id);
  if (!user || !bcrypt.compareSync(current_password, user.password_hash)) {
    return res.status(400).json({ error: 'Current password is incorrect' });
  }

  const newHash = bcrypt.hashSync(new_password, 10);
  db.prepare("UPDATE profiles SET password_hash = ?, updated_at = datetime('now') WHERE id = ?").run(newHash, req.user.id);
  res.json({ message: 'Password updated successfully' });
});

module.exports = router;
