require('dotenv').config();
const express = require('express');
const Layer = require('express/lib/router/layer');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const fs = require('fs');

// Ensure Express 4 forwards rejected promises from async route handlers to error middleware
const origHandleRequest = Layer.prototype.handle_request;
Layer.prototype.handle_request = function handle(req, res, next) {
  const fn = this.handle;
  if (fn.length > 3) return origHandleRequest.call(this, req, res, next);
  try {
    const result = fn(req, res, next);
    if (result && typeof result.catch === 'function') {
      result.catch(next);
    }
  } catch (err) {
    next(err);
  }
};

const { uploadsDir, initSchema, isPostgres } = require('./config/db');
const { seedDatabase } = require('./config/seed');
const { authenticate } = require('./middleware/auth');

const authRoutes = require('./routes/auth');
const dashboardRoutes = require('./routes/dashboard');
const studentRoutes = require('./routes/students');
const mentorRoutes = require('./routes/mentors');
const programRoutes = require('./routes/programs');
const attendanceRoutes = require('./routes/attendance');
const taskRoutes = require('./routes/tasks');
const evaluationRoutes = require('./routes/evaluations');
const certificateRoutes = require('./routes/certificates');
const notificationRoutes = require('./routes/notifications');
const reportRoutes = require('./routes/reports');

// Ensure schema & seed are initialized before handling any request
const dbState = { ready: false, mode: isPostgres ? 'postgresql' : 'sqlite', error: null };
const dbReadyPromise = initSchema()
  .then(() => seedDatabase())
  .then(() => {
    dbState.ready = true;
    console.log(`Database ready (${dbState.mode})`);
  })
  .catch((err) => {
    dbState.error = err.message;
    console.error('Database initialization error:', err);
  });

const app = express();
const PORT = process.env.PORT || 5000;
const isProd = process.env.NODE_ENV === 'production';

app.use(async (_req, _res, next) => {
  await dbReadyPromise;
  next();
});

// Disable server technology fingerprinting
app.disable('x-powered-by');
if (isProd) {
  app.set('trust proxy', 1);
  // Enforce HTTPS in production behind reverse proxy
  app.use((req, res, next) => {
    if (req.headers['x-forwarded-proto'] && req.headers['x-forwarded-proto'] !== 'https') {
      return res.redirect(301, `https://${req.headers.host}${req.originalUrl}`);
    }
    next();
  });
}

// Strict Security Headers (CSP, HSTS, Frameguard, Referrer-Policy, Permissions-Policy)
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      imgSrc: ["'self'", 'data:', 'blob:'],
      connectSrc: ["'self'"],
      frameAncestors: ["'none'"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"]
    }
  },
  frameguard: { action: 'deny' },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  hsts: isProd ? { maxAge: 31536000, includeSubDomains: true, preload: true } : false,
  crossOriginResourcePolicy: { policy: 'same-site' }
}));

app.use((_req, res, next) => {
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  next();
});

// Strict CORS configuration
const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Origin not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

// Global API Rate Limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please slow down.' }
});
app.use('/api/', apiLimiter);

// Request body size limits
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));

// CSRF protection for cookie-authenticated state-changing requests
app.use('/api/', (req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const hasCookieSession = req.headers.cookie?.includes('interntrack_session=');
  const hasBearer = req.headers.authorization?.startsWith('Bearer ');
  if (hasCookieSession && !hasBearer) {
    const origin = req.headers.origin;
    const xRequestedWith = req.headers['x-requested-with'];
    if (origin && !allowedOrigins.includes(origin)) {
      return res.status(403).json({ error: 'CSRF validation failed: untrusted origin' });
    }
    if (!origin && xRequestedWith !== 'XMLHttpRequest') {
      return res.status(403).json({ error: 'CSRF validation failed: missing request header' });
    }
  }
  next();
});

// Secure authenticated file download handler (prevents path traversal & server-side execution)
app.get('/uploads/:filename', authenticate, (req, res) => {
  const safeName = path.basename(req.params.filename || '');
  if (!safeName || safeName !== req.params.filename) {
    return res.status(400).json({ error: 'Invalid filename' });
  }
  const filePath = path.join(uploadsDir, safeName);
  if (!filePath.startsWith(uploadsDir) || !fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'File not found' });
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  const ext = path.extname(safeName).toLowerCase();
  if (!['.jpg', '.jpeg', '.png', '.webp'].includes(ext)) {
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
  }
  res.sendFile(filePath);
});

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    status: dbState.ready ? 'ok' : 'degraded',
    service: 'InternTrack API',
    db: dbState,
    timestamp: new Date().toISOString()
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/mentors', mentorRoutes);
app.use('/api/programs', programRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/evaluations', evaluationRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/reports', reportRoutes);

// Production-safe global error handler (never leaks stack traces or internal DB details)
app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err.message);
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'File size exceeds 5MB limit' });
  }
  if (err.message === 'Origin not allowed by CORS') {
    return res.status(403).json({ error: 'CORS policy: origin not allowed' });
  }
  const status = err.status && err.status < 500 ? err.status : 500;
  const message = status < 500 ? err.message : 'Internal server error';
  res.status(status).json({ error: message });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`InternTrack API running on http://localhost:${PORT}`);
  });
}

module.exports = app;
