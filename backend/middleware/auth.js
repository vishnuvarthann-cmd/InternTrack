const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { db, supabase, isSupabaseEnabled } = require('../config/db');

// Never use a static hardcoded secret in production.
// In development, generate a random ephemeral secret if JWT_SECRET is not set.
let JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET || JWT_SECRET.length < 32) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('FATAL: JWT_SECRET environment variable must be set and at least 32 characters in production.');
  }
  JWT_SECRET = crypto.randomBytes(32).toString('hex');
}

// Ensure revoked_tokens table exists for secure logout & session invalidation
db.exec(`
  CREATE TABLE IF NOT EXISTS revoked_tokens (
    jti TEXT PRIMARY KEY,
    expires_at INTEGER NOT NULL
  );
`);

function revokeToken(jti, expSeconds) {
  if (!jti) return;
  const expiresAt = expSeconds || Math.floor(Date.now() / 1000) + 7 * 24 * 3600;
  db.prepare('INSERT OR IGNORE INTO revoked_tokens (jti, expires_at) VALUES (?, ?)').run(jti, expiresAt);
  // Prune expired tokens periodically
  db.prepare('DELETE FROM revoked_tokens WHERE expires_at < ?').run(Math.floor(Date.now() / 1000));
}

function isTokenRevoked(jti) {
  if (!jti) return false;
  const row = db.prepare('SELECT 1 FROM revoked_tokens WHERE jti = ?').get(jti);
  return Boolean(row);
}

function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader) return cookies;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const key = part.slice(0, idx).trim();
      const val = decodeURIComponent(part.slice(idx + 1).trim());
      cookies[key] = val;
    }
  }
  return cookies;
}

async function authenticate(req, res, next) {
  try {
    let token = null;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    } else if (req.headers.cookie) {
      const cookies = parseCookies(req.headers.cookie);
      if (cookies.interntrack_session) {
        token = cookies.interntrack_session;
      }
    }

    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    let userId = null;
    let decodedToken = null;

    // Verify local JWT with explicit HS256 algorithm
    try {
      decodedToken = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
      if (isTokenRevoked(decodedToken.jti)) {
        return res.status(401).json({ error: 'Session has been logged out' });
      }
      userId = decodedToken.sub;
    } catch {
      // If Supabase is configured, try verifying as a Supabase JWT
      if (isSupabaseEnabled && supabase) {
        const { data, error } = await supabase.auth.getUser(token);
        if (error || !data?.user) {
          return res.status(401).json({ error: 'Invalid or expired session token' });
        }
        userId = data.user.id;
      } else {
        return res.status(401).json({ error: 'Invalid or expired session token' });
      }
    }

    // Always load authoritative user role and status from the database (never trust client role)
    const user = db.prepare(`
      SELECT id, email, full_name, role, phone, avatar_url, account_status
      FROM profiles
      WHERE id = ?
    `).get(userId);

    if (!user) {
      return res.status(401).json({ error: 'User account not found' });
    }
    if (user.account_status !== 'active') {
      return res.status(403).json({ error: 'Account is inactive or suspended' });
    }

    req.user = user;
    req.tokenMeta = decodedToken;

    if (user.role === 'mentor') {
      const mentor = db.prepare('SELECT id FROM mentor_profiles WHERE profile_id = ?').get(user.id);
      req.user.mentorProfileId = mentor ? mentor.id : null;
    } else if (user.role === 'student') {
      const student = db.prepare('SELECT id FROM student_profiles WHERE profile_id = ?').get(user.id);
      req.user.studentProfileId = student ? student.id : null;
    }

    next();
  } catch {
    return res.status(500).json({ error: 'Authentication verification failed' });
  }
}

function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions for this resource' });
    }
    next();
  };
}

module.exports = { authenticate, authorize, revokeToken, JWT_SECRET };
