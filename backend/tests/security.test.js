const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { queryOne, execute } = require('../config/db');
const app = require('../server');

let server;
let baseUrl;
let adminToken;
let studentToken;
let testAdminProfileId;
let testStudentProfileId;

test.before(async () => {
  const hash = bcrypt.hashSync('SecTestPass123!', 10);
  testAdminProfileId = uuidv4();
  testStudentProfileId = uuidv4();
  const studentProfId = uuidv4();

  await execute(
    `INSERT INTO profiles (id, email, password_hash, full_name, role, account_status)
     VALUES (?, 'sec-admin@test.local', ?, 'Sec Admin', 'admin', 'active')`,
    [testAdminProfileId, hash]
  );

  await execute(
    `INSERT INTO profiles (id, email, password_hash, full_name, role, account_status)
     VALUES (?, 'sec-student@test.local', ?, 'Sec Student', 'student', 'active')`,
    [testStudentProfileId, hash]
  );

  await execute(
    `INSERT INTO student_profiles (id, profile_id, student_code, college, registration_number, department, graduation_year)
     VALUES (?, ?, ?, 'Test College', ?, 'Computer Science', 2026)`,
    [studentProfId, testStudentProfileId, `SEC-${Date.now()}`, `REG-SEC-${Date.now()}`]
  );

  await new Promise((resolve) => {
    server = app.listen(0, () => {
      baseUrl = `http://localhost:${server.address().port}`;
      resolve();
    });
  });

  const login = async (email) => {
    const r = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'SecTestPass123!' })
    });
    const d = await r.json();
    return { status: r.status, token: d.token, setCookie: r.headers.get('set-cookie') };
  };

  const a = await login('sec-admin@test.local');
  assert.equal(a.status, 200);
  assert.ok(a.setCookie?.includes('HttpOnly'));
  assert.ok(a.setCookie?.includes('SameSite=Lax'));
  adminToken = a.token;

  const s = await login('sec-student@test.local');
  assert.equal(s.status, 200);
  studentToken = s.token;
});

test.after(async () => {
  await execute('DELETE FROM profiles WHERE id IN (?, ?)', [testAdminProfileId, testStudentProfileId]);
  await execute("DELETE FROM login_attempts WHERE email = 'bruteforce@test.local'");
  server?.close();
});

test('1. Security headers are configured and X-Powered-By is disabled', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.headers.get('x-powered-by'), null);
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(res.headers.get('x-frame-options'), 'DENY');
  assert.ok(res.headers.get('content-security-policy')?.includes("frame-ancestors 'none'"));
  assert.ok(res.headers.get('permissions-policy')?.includes('camera=()'));
});

test('2. Unauthenticated requests to private APIs and /uploads are blocked (401)', async () => {
  const r1 = await fetch(`${baseUrl}/api/students`);
  assert.equal(r1.status, 401);

  const r2 = await fetch(`${baseUrl}/uploads/nonexistent.png`);
  assert.equal(r2.status, 401);
});

test('3. RBAC and IDOR protections enforce strict role boundaries (403)', async () => {
  // Student cannot access admin dashboard or audit logs
  const r1 = await fetch(`${baseUrl}/api/reports/audit-logs`, {
    headers: { Authorization: `Bearer ${studentToken}` }
  });
  assert.equal(r1.status, 403);

  // Student cannot fetch QR for another student's certificate (IDOR fix)
  const anyCert = await queryOne('SELECT id FROM certificates LIMIT 1');
  if (anyCert) {
    const r2 = await fetch(`${baseUrl}/api/certificates/${anyCert.id}/qr`, {
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    assert.equal(r2.status, 403);
  }
});

test('4. SQL Injection and invalid input payloads are safely rejected', async () => {
  const sqli = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: "' OR 1=1 --", password: 'Password123!' })
  });
  assert.equal(sqli.status, 400);

  const badUpdate = await fetch(`${baseUrl}/api/auth/password`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${studentToken}` },
    body: JSON.stringify({ current_password: 'SecTestPass123!', new_password: '123' })
  });
  assert.equal(badUpdate.status, 400);
});

test('5. Path traversal on /uploads is blocked', async () => {
  const res = await fetch(`${baseUrl}/uploads/..%2Fserver.js`, {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.equal(res.status, 400);
});

test('6. Spoofed executable disguised as PNG upload is rejected by magic bytes check', async () => {
  const form = new FormData();
  form.append('full_name', 'Spoof Test');
  form.append('email', 'spoof@test.local');
  form.append('phone', '1234567890');
  form.append('college', 'Test');
  form.append('registration_number', 'REG-SPOOF-1');
  form.append('department', 'CS');
  form.append('graduation_year', '2026');
  form.append('program_id', '44444444-4444-4444-4444-444444444401');
  form.append('joining_date', '2026-12-01');
  form.append('completion_date', '2027-03-01');
  // MZ executable header disguised as image/png
  const fakePng = new Blob([new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00])], { type: 'image/png' });
  form.append('avatar', fakePng, 'evil.png');

  const res = await fetch(`${baseUrl}/api/students`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: form
  });
  assert.equal(res.status, 400);
  const data = await res.json();
  assert.ok(data.error.includes('does not match'));
});

test('7. Brute-force login triggers account lockout (429) after 5 failed attempts', async () => {
  for (let i = 0; i < 5; i++) {
    const r = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'bruteforce@test.local', password: 'WrongPassword!' })
    });
    assert.equal(r.status, 401);
  }
  const locked = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'bruteforce@test.local', password: 'WrongPassword!' })
  });
  assert.equal(locked.status, 429);
});

test('8. Logout revokes JWT session token', async () => {
  const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${studentToken}` }
  });
  assert.equal(logoutRes.status, 200);

  const afterLogout = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Authorization: `Bearer ${studentToken}` }
  });
  assert.equal(afterLogout.status, 401);
});
