const jwt = require('jsonwebtoken');
const { db, supabase, isSupabaseEnabled } = require('../config/db');

const JWT_SECRET = process.env.JWT_SECRET || 'interntrack-dev-secret-key-change-in-prod';

async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const token = authHeader.split(' ')[1];
    let userId = null;

    // Verify local JWT first
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      userId = decoded.sub;
    } catch (jwtErr) {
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

    // Attach role-specific profile IDs for fast authorization checks
    if (user.role === 'mentor') {
      const mentor = db.prepare('SELECT id FROM mentor_profiles WHERE profile_id = ?').get(user.id);
      req.user.mentorProfileId = mentor ? mentor.id : null;
    } else if (user.role === 'student') {
      const student = db.prepare('SELECT id FROM student_profiles WHERE profile_id = ?').get(user.id);
      req.user.studentProfileId = student ? student.id : null;
    }

    next();
  } catch (err) {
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

module.exports = { authenticate, authorize, JWT_SECRET };
