const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const { v4: uuidv4 } = require('uuid');
const { queryOne, execute } = require('../config/db');
const { authenticate, revokeToken, JWT_SECRET } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { loginSchema, updateProfileSchema, updatePasswordSchema } = require('../validators/schemas');
const { logAudit } = require('../utils/audit');

const router = express.Router();

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts from this IP. Please try again in 15 minutes.' }
});

function setSessionCookie(res, token) {
  const isProd = process.env.NODE_ENV === 'production';
  res.cookie('interntrack_session', token, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
}

// POST /api/auth/login
router.post('/login', authLimiter, validate(loginSchema), async (req, res) => {
  const { email, password } = req.validated;
  const normalizedEmail = email.toLowerCase().trim();

  const attemptRow = await queryOne('SELECT attempts, locked_until FROM login_attempts WHERE email = ?', [normalizedEmail]);
  if (attemptRow?.locked_until && Number(attemptRow.locked_until) > Date.now()) {
    const minsLeft = Math.ceil((Number(attemptRow.locked_until) - Date.now()) / 60000);
    return res.status(429).json({
      error: `Account temporarily locked due to repeated failed attempts. Try again in ${minsLeft} minute(s).`
    });
  }

  const user = await queryOne(
    `SELECT id, email, password_hash, full_name, role, phone, avatar_url, account_status
     FROM profiles
     WHERE lower(email) = ?`,
    [normalizedEmail]
  );

  if (!user || !user.password_hash || !bcrypt.compareSync(password, user.password_hash)) {
    const nextAttempts = (Number(attemptRow?.attempts) || 0) + 1;
    const lockedUntil = nextAttempts >= MAX_FAILED_ATTEMPTS ? Date.now() + LOCKOUT_MS : null;
    await execute(
      `INSERT INTO login_attempts (email, attempts, locked_until)
       VALUES (?, ?, ?)
       ON CONFLICT(email) DO UPDATE SET attempts = excluded.attempts, locked_until = excluded.locked_until`,
      [normalizedEmail, nextAttempts, lockedUntil]
    );

    logAudit({
      req,
      actor: { id: user?.id || null, full_name: normalizedEmail, role: user?.role || 'anonymous' },
      action: lockedUntil ? 'ACCOUNT_LOCKED' : 'LOGIN_FAILED',
      entityType: 'profile',
      entityId: user?.id || null,
      details: { attempts: nextAttempts }
    });

    return res.status(401).json({ error: 'Invalid email or password' });
  }

  if (user.account_status !== 'active') {
    return res.status(403).json({ error: 'Your account is currently inactive. Contact an administrator.' });
  }

  await execute('DELETE FROM login_attempts WHERE email = ?', [normalizedEmail]);
  await execute("UPDATE profiles SET last_login_at = datetime('now') WHERE id = ?", [user.id]);

  const jti = uuidv4();
  const token = jwt.sign(
    { sub: user.id, role: user.role, jti },
    JWT_SECRET,
    { algorithm: 'HS256', expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

  setSessionCookie(res, token);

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

// POST /api/auth/logout
router.post('/logout', authenticate, async (req, res) => {
  if (req.tokenMeta?.jti) {
    await revokeToken(req.tokenMeta.jti, req.tokenMeta.exp);
  }
  const isProd = process.env.NODE_ENV === 'production';
  res.clearCookie('interntrack_session', {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/'
  });
  logAudit({
    req,
    actor: req.user,
    action: 'USER_LOGOUT',
    entityType: 'profile',
    entityId: req.user.id
  });
  res.json({ message: 'Logged out securely' });
});

// GET /api/auth/me
router.get('/me', authenticate, async (req, res) => {
  let extra = {};
  if (req.user.role === 'student') {
    const sp = await queryOne('SELECT * FROM student_profiles WHERE profile_id = ?', [req.user.id]);
    const si = sp
      ? await queryOne(
          `SELECT si.*, ip.title as program_title, ip.domain, ib.name as batch_name,
                  mp.designation as mentor_designation, p.full_name as mentor_name, p.email as mentor_email
           FROM student_internships si
           JOIN internship_programs ip ON ip.id = si.program_id
           LEFT JOIN internship_batches ib ON ib.id = si.batch_id
           LEFT JOIN mentor_profiles mp ON mp.id = si.mentor_id
           LEFT JOIN profiles p ON p.id = mp.profile_id
           WHERE si.student_id = ?
           ORDER BY si.created_at DESC LIMIT 1`,
          [sp.id]
        )
      : null;
    extra = { studentProfile: sp, activeInternship: si };
  } else if (req.user.role === 'mentor') {
    const mp = await queryOne('SELECT * FROM mentor_profiles WHERE profile_id = ?', [req.user.id]);
    extra = { mentorProfile: mp };
  }

  res.json({ user: req.user, ...extra });
});

// PATCH /api/auth/profile
router.patch('/profile', authenticate, validate(updateProfileSchema), async (req, res) => {
  const { full_name, phone } = req.validated;

  await execute(
    `UPDATE profiles
     SET full_name = ?, phone = COALESCE(?, phone), updated_at = datetime('now')
     WHERE id = ?`,
    [full_name.trim(), phone ?? null, req.user.id]
  );

  const updated = await queryOne(
    'SELECT id, email, full_name, role, phone, avatar_url, account_status FROM profiles WHERE id = ?',
    [req.user.id]
  );
  res.json({ user: updated });
});

// PATCH /api/auth/password
router.patch('/password', authenticate, validate(updatePasswordSchema), async (req, res) => {
  const { current_password, new_password } = req.validated;

  const user = await queryOne('SELECT password_hash FROM profiles WHERE id = ?', [req.user.id]);
  if (!user || !bcrypt.compareSync(current_password, user.password_hash)) {
    return res.status(400).json({ error: 'Current password is incorrect' });
  }

  const newHash = bcrypt.hashSync(new_password, 12);
  await execute("UPDATE profiles SET password_hash = ?, updated_at = datetime('now') WHERE id = ?", [newHash, req.user.id]);

  logAudit({ req, action: 'PASSWORD_CHANGED', entityType: 'profile', entityId: req.user.id });
  res.json({ message: 'Password updated successfully' });
});

module.exports = router;
