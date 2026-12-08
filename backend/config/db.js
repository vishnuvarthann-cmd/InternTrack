const path = require('path');
const fs = require('fs');
const { Pool } = require('pg');
const { createClient } = require('@supabase/supabase-js');

const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const isPostgres = Boolean(process.env.DATABASE_URL);
let pool = null;
let sqliteDb = null;

if (isPostgres) {
  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false }
  });
} else {
  const { DatabaseSync } = require('node:sqlite');
  const dbPath = process.env.DB_PATH ? path.resolve(process.env.DB_PATH) : path.join(dataDir, 'interntrack.db');
  const dbDir = path.dirname(dbPath);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }
  sqliteDb = new DatabaseSync(dbPath);
  sqliteDb.exec('PRAGMA foreign_keys = ON;');
}

// Convert SQLite-style SQL (? placeholders, datetime('now'), strftime, INSERT OR IGNORE) to PostgreSQL
function toPgSql(sql) {
  let idx = 0;
  let pgSql = sql
    .replace(/datetime\('now'\)/gi, 'CURRENT_TIMESTAMP')
    .replace(/strftime\('%Y-%m',\s*([^)]+)\)/gi, "to_char($1::timestamp, 'YYYY-MM')")
    .replace(/CAST\(([^)]+)\s+AS\s+REAL\)/gi, 'CAST($1 AS DOUBLE PRECISION)')
    .replace(/INSERT\s+OR\s+IGNORE\s+INTO\s+/gi, 'INSERT INTO ');

  if (/INSERT\s+OR\s+IGNORE/i.test(sql) && !/ON\s+CONFLICT/i.test(pgSql)) {
    pgSql = pgSql.replace(/;\s*$/, '') + ' ON CONFLICT DO NOTHING';
  }

  pgSql = pgSql.replace(/\?/g, () => `$${++idx}`);
  return pgSql;
}

async function queryOne(sql, params = [], client = null) {
  if (isPostgres) {
    const runner = client || pool;
    const res = await runner.query(toPgSql(sql), params);
    return res.rows[0];
  }
  return sqliteDb.prepare(sql).get(...params);
}

async function queryAll(sql, params = [], client = null) {
  if (isPostgres) {
    const runner = client || pool;
    const res = await runner.query(toPgSql(sql), params);
    return res.rows;
  }
  return sqliteDb.prepare(sql).all(...params);
}

async function execute(sql, params = [], client = null) {
  if (isPostgres) {
    const runner = client || pool;
    return runner.query(toPgSql(sql), params);
  }
  return sqliteDb.prepare(sql).run(...params);
}

async function withTransaction(fn) {
  if (isPostgres) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const tx = {
        queryOne: (sql, params = []) => queryOne(sql, params, client),
        queryAll: (sql, params = []) => queryAll(sql, params, client),
        execute: (sql, params = []) => execute(sql, params, client)
      };
      const result = await fn(tx);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  sqliteDb.exec('BEGIN TRANSACTION');
  try {
    const tx = { queryOne, queryAll, execute };
    const result = await fn(tx);
    sqliteDb.exec('COMMIT');
    return result;
  } catch (err) {
    sqliteDb.exec('ROLLBACK');
    throw err;
  }
}

async function initSchema() {
  const schemaStatements = `
    CREATE TABLE IF NOT EXISTS profiles (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('admin', 'mentor', 'student')),
      phone TEXT,
      avatar_url TEXT,
      account_status TEXT NOT NULL DEFAULT 'active' CHECK (account_status IN ('active', 'inactive', 'suspended')),
      last_login_at TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS mentor_profiles (
      id TEXT PRIMARY KEY,
      profile_id TEXT NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
      employee_id TEXT NOT NULL UNIQUE,
      department TEXT NOT NULL,
      designation TEXT NOT NULL,
      expertise TEXT NOT NULL,
      max_interns INTEGER NOT NULL DEFAULT 10,
      bio TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS student_profiles (
      id TEXT PRIMARY KEY,
      profile_id TEXT NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
      student_code TEXT NOT NULL UNIQUE,
      college TEXT NOT NULL,
      registration_number TEXT NOT NULL UNIQUE,
      department TEXT NOT NULL,
      graduation_year INTEGER NOT NULL,
      skills TEXT,
      emergency_contact TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS internship_programs (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      domain TEXT NOT NULL,
      description TEXT,
      duration_weeks INTEGER NOT NULL DEFAULT 12,
      working_days TEXT NOT NULL DEFAULT 'Mon,Tue,Wed,Thu,Fri',
      min_attendance_pct REAL NOT NULL DEFAULT 75.0,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('upcoming', 'active', 'closed')),
      created_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS internship_batches (
      id TEXT PRIMARY KEY,
      program_id TEXT NOT NULL REFERENCES internship_programs(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      batch_code TEXT NOT NULL UNIQUE,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      capacity INTEGER NOT NULL DEFAULT 30,
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('upcoming', 'active', 'completed')),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS student_internships (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
      program_id TEXT NOT NULL REFERENCES internship_programs(id) ON DELETE CASCADE,
      batch_id TEXT REFERENCES internship_batches(id) ON DELETE SET NULL,
      mentor_id TEXT REFERENCES mentor_profiles(id) ON DELETE SET NULL,
      joining_date TEXT NOT NULL,
      completion_date TEXT NOT NULL,
      actual_completed_at TEXT,
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('onboarding', 'active', 'pending_completion', 'completed', 'terminated')),
      completion_approved_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
      completion_notes TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(student_id, program_id)
    );

    CREATE TABLE IF NOT EXISTS attendance (
      id TEXT PRIMARY KEY,
      student_internship_id TEXT NOT NULL REFERENCES student_internships(id) ON DELETE CASCADE,
      attendance_date TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('present', 'absent', 'leave', 'holiday')),
      remarks TEXT,
      marked_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
      updated_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(student_internship_id, attendance_date)
    );

    CREATE TABLE IF NOT EXISTS leave_requests (
      id TEXT PRIMARY KEY,
      student_internship_id TEXT NOT NULL REFERENCES student_internships(id) ON DELETE CASCADE,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      reason TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
      reviewed_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
      review_notes TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      student_internship_id TEXT NOT NULL REFERENCES student_internships(id) ON DELETE CASCADE,
      assigned_by TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
      status TEXT NOT NULL DEFAULT 'assigned' CHECK (status IN ('assigned', 'in_progress', 'submitted', 'under_review', 'completed', 'revision_required')),
      due_date TEXT NOT NULL,
      attachment_url TEXT,
      attachment_name TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS task_submissions (
      id TEXT PRIMARY KEY,
      task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
      submitted_by TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      submission_notes TEXT NOT NULL,
      submission_url TEXT,
      file_url TEXT,
      file_name TEXT,
      mentor_feedback TEXT,
      rating INTEGER CHECK (rating >= 1 AND rating <= 5),
      reviewed_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
      reviewed_at TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS performance_evaluations (
      id TEXT PRIMARY KEY,
      student_internship_id TEXT NOT NULL REFERENCES student_internships(id) ON DELETE CASCADE,
      evaluator_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      evaluation_period TEXT NOT NULL,
      technical_skills REAL NOT NULL CHECK (technical_skills BETWEEN 1 AND 10),
      communication REAL NOT NULL CHECK (communication BETWEEN 1 AND 10),
      problem_solving REAL NOT NULL CHECK (problem_solving BETWEEN 1 AND 10),
      task_completion REAL NOT NULL CHECK (task_completion BETWEEN 1 AND 10),
      professionalism REAL NOT NULL CHECK (professionalism BETWEEN 1 AND 10),
      attendance_score REAL NOT NULL CHECK (attendance_score BETWEEN 1 AND 10),
      overall_score REAL NOT NULL,
      feedback TEXT NOT NULL,
      is_published INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS certificates (
      id TEXT PRIMARY KEY,
      certificate_number TEXT NOT NULL UNIQUE,
      student_internship_id TEXT NOT NULL UNIQUE REFERENCES student_internships(id) ON DELETE CASCADE,
      student_name TEXT NOT NULL,
      company_name TEXT NOT NULL,
      internship_domain TEXT NOT NULL,
      internship_duration TEXT NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      issue_date TEXT NOT NULL,
      signatory_name TEXT NOT NULL,
      signatory_title TEXT NOT NULL,
      verification_code TEXT NOT NULL UNIQUE,
      status TEXT NOT NULL DEFAULT 'issued' CHECK (status IN ('pending', 'issued', 'revoked')),
      revoked_reason TEXT,
      issued_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
      pdf_url TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'general',
      is_read INTEGER NOT NULL DEFAULT 0,
      link TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      actor_id TEXT REFERENCES profiles(id) ON DELETE SET NULL,
      actor_name TEXT,
      actor_role TEXT,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT,
      details TEXT,
      ip_address TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS revoked_tokens (
      jti TEXT PRIMARY KEY,
      expires_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS login_attempts (
      email TEXT PRIMARY KEY,
      attempts INTEGER NOT NULL DEFAULT 0,
      locked_until BIGINT
    );
  `;

  if (isPostgres) {
    await pool.query(schemaStatements);
  } else {
    sqliteDb.exec(schemaStatements);
  }
}

let supabase = null;
if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
  supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}

module.exports = {
  isPostgres,
  queryOne,
  queryAll,
  execute,
  withTransaction,
  initSchema,
  toPgSql,
  supabase,
  isSupabaseEnabled: Boolean(supabase),
  uploadsDir
};
