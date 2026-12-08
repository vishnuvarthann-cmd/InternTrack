const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../server');

let server;
let baseUrl;
let adminToken;
let mentorToken;
let studentToken;

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      baseUrl = `http://localhost:${server.address().port}`;
      resolve();
    });
  });
});

test.after(() => {
  server?.close();
});

test('1. Health check returns ok', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.status, 'ok');
});

test('2. Authentication works for Admin, Mentor, and Student', async () => {
  const login = async (email) => {
    const r = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'Password123!' })
    });
    assert.equal(r.status, 200);
    return r.json();
  };

  const a = await login('admin@interntrack.io');
  assert.equal(a.user.role, 'admin');
  adminToken = a.token;

  const m = await login('mentor@interntrack.io');
  assert.equal(m.user.role, 'mentor');
  mentorToken = m.token;

  const s = await login('student@interntrack.io');
  assert.equal(s.user.role, 'student');
  studentToken = s.token;
});

test('3. RBAC blocks student from admin dashboard & attendance marking', async () => {
  const r1 = await fetch(`${baseUrl}/api/dashboard/admin`, {
    headers: { Authorization: `Bearer ${studentToken}` }
  });
  assert.equal(r1.status, 403);

  const r2 = await fetch(`${baseUrl}/api/attendance/mark`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${studentToken}`
    },
    body: JSON.stringify({ records: [{ student_internship_id: '66666666-6666-6666-6666-666666666601', attendance_date: '2026-12-04', status: 'present' }] })
  });
  assert.equal(r2.status, 403);
});

test('4. Admin dashboard returns real database statistics', async () => {
  const res = await fetch(`${baseUrl}/api/dashboard/admin`, {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.ok(data.stats.totalStudents >= 8);
  assert.ok(data.stats.certificatesIssued >= 2);
  assert.ok(Array.isArray(data.charts.monthlyEnrollment));
});

test('5. Certificate PDF generation and Public QR verification work', async () => {
  // Public verification
  const verRes = await fetch(`${baseUrl}/api/certificates/verify/CERT-2026-0001`);
  assert.equal(verRes.status, 200);
  const verData = await verRes.json();
  assert.equal(verData.valid, true);
  assert.equal(verData.certificate.student_name, 'Maya Lin');
  assert.equal(verData.certificate.email, undefined); // Private info not exposed

  // PDF generation
  const pdfRes = await fetch(`${baseUrl}/api/certificates/77777777-7777-7777-7777-777777777701/pdf`, {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.equal(pdfRes.status, 200);
  assert.equal(pdfRes.headers.get('content-type'), 'application/pdf');
  const buf = await pdfRes.arrayBuffer();
  assert.ok(buf.byteLength > 1000);
});

test('6. Mentor dashboard returns assigned interns', async () => {
  const res = await fetch(`${baseUrl}/api/dashboard/mentor`, {
    headers: { Authorization: `Bearer ${mentorToken}` }
  });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.ok(data.interns.length > 0);
});

test('7. Student dashboard returns own internship & stats', async () => {
  const res = await fetch(`${baseUrl}/api/dashboard/student`, {
    headers: { Authorization: `Bearer ${studentToken}` }
  });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.internship.domain, 'Software Engineering');
  assert.ok(typeof data.stats.attendancePercentage === 'number');
});
