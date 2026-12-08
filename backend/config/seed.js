const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { queryOne, execute } = require('./db');

async function seedDatabase() {
  const existing = await queryOne('SELECT COUNT(*) as count FROM profiles');
  if (Number(existing?.count || 0) > 0) {
    return;
  }

  const passwordHash = bcrypt.hashSync('Password123!', 10);

  const adminId = '11111111-1111-1111-1111-111111111101';
  const mentorProfileIds = [
    '11111111-1111-1111-1111-111111111102',
    '11111111-1111-1111-1111-111111111103',
    '11111111-1111-1111-1111-111111111104'
  ];
  const studentProfileIds = [
    '11111111-1111-1111-1111-111111111111',
    '11111111-1111-1111-1111-111111111112',
    '11111111-1111-1111-1111-111111111113',
    '11111111-1111-1111-1111-111111111114',
    '11111111-1111-1111-1111-111111111115',
    '11111111-1111-1111-1111-111111111116',
    '11111111-1111-1111-1111-111111111117',
    '11111111-1111-1111-1111-111111111118'
  ];

  const insertProfileSql = `
    INSERT INTO profiles (id, email, password_hash, full_name, role, phone, account_status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 'active', ?)
  `;

  await execute(insertProfileSql, [adminId, 'admin@interntrack.io', passwordHash, 'Sarah Jenkins', 'admin', '+1 (415) 555-0100', '2026-06-01T09:00:00Z']);
  await execute(insertProfileSql, [mentorProfileIds[0], 'mentor@interntrack.io', passwordHash, 'Marcus Chen', 'mentor', '+1 (415) 555-0102', '2026-06-15T09:00:00Z']);
  await execute(insertProfileSql, [mentorProfileIds[1], 'priya.patel@interntrack.io', passwordHash, 'Priya Patel', 'mentor', '+1 (415) 555-0103', '2026-06-15T09:00:00Z']);
  await execute(insertProfileSql, [mentorProfileIds[2], 'david.kim@interntrack.io', passwordHash, 'David Kim', 'mentor', '+1 (415) 555-0104', '2026-07-01T09:00:00Z']);

  const studentsSeed = [
    { pid: studentProfileIds[0], email: 'student@interntrack.io', name: 'Alex Rivera', phone: '+1 (415) 555-0201', code: 'INT-2026-001', college: 'State Institute of Technology', reg: 'REG-2026-8841', dept: 'Computer Science', grad: 2026, skills: 'React, TypeScript, Node.js, PostgreSQL', created: '2026-07-10T10:00:00Z' },
    { pid: studentProfileIds[1], email: 'maya.lin@university.edu', name: 'Maya Lin', phone: '+1 (415) 555-0202', code: 'INT-2026-002', college: 'Metro Engineering College', reg: 'REG-2026-8842', dept: 'Data Science', grad: 2026, skills: 'Python, SQL, Pandas, Machine Learning', created: '2026-07-15T10:00:00Z' },
    { pid: studentProfileIds[2], email: 'liam.oconnor@university.edu', name: "Liam O'Connor", phone: '+1 (415) 555-0203', code: 'INT-2026-003', college: 'Pacific Technical University', reg: 'REG-2026-8843', dept: 'Software Engineering', grad: 2027, skills: 'Java, Spring Boot, Docker, React', created: '2026-08-05T10:00:00Z' },
    { pid: studentProfileIds[3], email: 'sofia.garcia@university.edu', name: 'Sofia Garcia', phone: '+1 (415) 555-0204', code: 'INT-2026-004', college: 'State Institute of Technology', reg: 'REG-2026-8844', dept: 'Information Technology', grad: 2026, skills: 'Figma, UI/UX Design, Tailwind CSS, React', created: '2026-08-20T10:00:00Z' },
    { pid: studentProfileIds[4], email: 'noah.brooks@university.edu', name: 'Noah Brooks', phone: '+1 (415) 555-0205', code: 'INT-2026-005', college: 'Northern Polytechnic', reg: 'REG-2026-8845', dept: 'Computer Science', grad: 2026, skills: 'AWS, Terraform, Kubernetes, Go', created: '2026-09-02T10:00:00Z' },
    { pid: studentProfileIds[5], email: 'aisha.khan@university.edu', name: 'Aisha Khan', phone: '+1 (415) 555-0206', code: 'INT-2026-006', college: 'Metro Engineering College', reg: 'REG-2026-8846', dept: 'Data Science', grad: 2027, skills: 'Python, PyTorch, SQL, Tableau', created: '2026-09-12T10:00:00Z' },
    { pid: studentProfileIds[6], email: 'ethan.wu@university.edu', name: 'Ethan Wu', phone: '+1 (415) 555-0207', code: 'INT-2026-007', college: 'Pacific Technical University', reg: 'REG-2026-8847', dept: 'Computer Science', grad: 2026, skills: 'C++, Python, Security Auditing', created: '2026-10-03T10:00:00Z' },
    { pid: studentProfileIds[7], email: 'claire.bennett@university.edu', name: 'Claire Bennett', phone: '+1 (415) 555-0208', code: 'INT-2026-008', college: 'State Institute of Technology', reg: 'REG-2026-8848', dept: 'Software Engineering', grad: 2027, skills: 'React, Next.js, GraphQL, Node.js', created: '2026-11-01T10:00:00Z' }
  ];

  for (const s of studentsSeed) {
    await execute(insertProfileSql, [s.pid, s.email, passwordHash, s.name, 'student', s.phone, s.created]);
  }

  const mentorIds = [
    '22222222-2222-2222-2222-222222222201',
    '22222222-2222-2222-2222-222222222202',
    '22222222-2222-2222-2222-222222222203'
  ];

  const insertMentorSql = `
    INSERT INTO mentor_profiles (id, profile_id, employee_id, department, designation, expertise, max_interns, bio)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `;
  await execute(insertMentorSql, [mentorIds[0], mentorProfileIds[0], 'EMP-1042', 'Platform Engineering', 'Staff Software Engineer', 'Full-Stack React, Node.js, Distributed Systems', 8, '10+ years building enterprise SaaS architectures.']);
  await execute(insertMentorSql, [mentorIds[1], mentorProfileIds[1], 'EMP-1089', 'Data & AI', 'Lead Data Scientist', 'Python, Machine Learning, Analytics', 6, 'Specializes in production ML pipelines and BI.']);
  await execute(insertMentorSql, [mentorIds[2], mentorProfileIds[2], 'EMP-1120', 'Cloud & Product Design', 'Principal Architect', 'Cloud Infrastructure, UI Systems, Security', 6, 'Guides cloud-native and product engineering interns.']);

  const studentIds = studentsSeed.map((_, i) => `33333333-3333-3333-3333-33333333330${i + 1}`);
  const insertStudentSql = `
    INSERT INTO student_profiles (id, profile_id, student_code, college, registration_number, department, graduation_year, skills)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `;
  for (let i = 0; i < studentsSeed.length; i++) {
    const s = studentsSeed[i];
    await execute(insertStudentSql, [studentIds[i], s.pid, s.code, s.college, s.reg, s.dept, s.grad, s.skills]);
  }

  const programIds = [
    '44444444-4444-4444-4444-444444444401',
    '44444444-4444-4444-4444-444444444402',
    '44444444-4444-4444-4444-444444444403'
  ];
  const insertProgramSql = `
    INSERT INTO internship_programs (id, title, domain, description, duration_weeks, working_days, min_attendance_pct, start_date, end_date, status, created_by)
    VALUES (?, ?, ?, ?, ?, 'Mon,Tue,Wed,Thu,Fri', 75.0, ?, ?, ?, ?)
  `;
  await execute(insertProgramSql, [programIds[0], 'Enterprise Full-Stack Engineering', 'Software Engineering', 'End-to-end product engineering with React, Node.js, REST APIs, and PostgreSQL.', 14, '2026-09-01', '2026-12-18', 'active', adminId]);
  await execute(insertProgramSql, [programIds[1], 'Applied Data Science & Analytics', 'Data Science', 'Data engineering, predictive analytics, and executive reporting dashboards.', 12, '2026-08-15', '2026-11-30', 'active', adminId]);
  await execute(insertProgramSql, [programIds[2], 'Cloud Infrastructure & Product UX', 'Cloud & DevOps', 'Cloud automation, CI/CD, and enterprise design systems.', 12, '2026-09-15', '2026-12-20', 'active', adminId]);

  const batchIds = [
    '55555555-5555-5555-5555-555555555501',
    '55555555-5555-5555-5555-555555555502',
    '55555555-5555-5555-5555-555555555503'
  ];
  const insertBatchSql = `
    INSERT INTO internship_batches (id, program_id, name, batch_code, start_date, end_date, capacity, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `;
  await execute(insertBatchSql, [batchIds[0], programIds[0], 'Fall 2026 Engineering Cohort', 'FALL-2026-SWE', '2026-09-01', '2026-12-18', 25, 'active']);
  await execute(insertBatchSql, [batchIds[1], programIds[1], 'Fall 2026 Data Cohort', 'FALL-2026-DS', '2026-08-15', '2026-11-30', 15, 'completed']);
  await execute(insertBatchSql, [batchIds[2], programIds[2], 'Fall 2026 Cloud Cohort', 'FALL-2026-CLD', '2026-09-15', '2026-12-20', 20, 'active']);

  const siIds = studentsSeed.map((_, i) => `66666666-6666-6666-6666-66666666660${i + 1}`);
  const siConfig = [
    { id: siIds[0], s: studentIds[0], p: programIds[0], b: batchIds[0], m: mentorIds[0], join: '2026-09-01', end: '2026-12-18', status: 'active' },
    { id: siIds[1], s: studentIds[1], p: programIds[1], b: batchIds[1], m: mentorIds[1], join: '2026-08-15', end: '2026-11-30', status: 'completed' },
    { id: siIds[2], s: studentIds[2], p: programIds[0], b: batchIds[0], m: mentorIds[0], join: '2026-09-01', end: '2026-12-18', status: 'pending_completion' },
    { id: siIds[3], s: studentIds[3], p: programIds[2], b: batchIds[2], m: mentorIds[2], join: '2026-09-15', end: '2026-12-20', status: 'active' },
    { id: siIds[4], s: studentIds[4], p: programIds[2], b: batchIds[2], m: mentorIds[2], join: '2026-09-15', end: '2026-12-20', status: 'completed' },
    { id: siIds[5], s: studentIds[5], p: programIds[1], b: batchIds[1], m: mentorIds[1], join: '2026-08-15', end: '2026-11-30', status: 'active' },
    { id: siIds[6], s: studentIds[6], p: programIds[0], b: batchIds[0], m: mentorIds[0], join: '2026-10-01', end: '2026-12-18', status: 'active' },
    { id: siIds[7], s: studentIds[7], p: programIds[0], b: batchIds[0], m: mentorIds[0], join: '2026-11-01', end: '2026-12-18', status: 'onboarding' }
  ];
  const insertSISql = `
    INSERT INTO student_internships (id, student_id, program_id, batch_id, mentor_id, joining_date, completion_date, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `;
  for (const c of siConfig) {
    await execute(insertSISql, [c.id, c.s, c.p, c.b, c.m, c.join, c.end, c.status]);
  }

  const insertAttendanceSql = `
    INSERT INTO attendance (id, student_internship_id, attendance_date, status, remarks, marked_by)
    VALUES (?, ?, ?, ?, ?, ?)
  `;
  const dates = [
    '2026-11-11', '2026-11-12', '2026-11-13', '2026-11-16', '2026-11-17',
    '2026-11-18', '2026-11-19', '2026-11-20', '2026-11-23', '2026-11-24',
    '2026-11-25', '2026-11-26', '2026-11-27', '2026-11-30', '2026-12-01',
    '2026-12-02', '2026-12-03', '2026-12-04'
  ];

  for (let idx = 0; idx < siConfig.length; idx++) {
    const si = siConfig[idx];
    for (let dIdx = 0; dIdx < dates.length; dIdx++) {
      const d = dates[dIdx];
      if (d === '2026-11-26') {
        await execute(insertAttendanceSql, [uuidv4(), si.id, d, 'holiday', 'Company Thanksgiving Holiday', adminId]);
        continue;
      }
      let status = 'present';
      if (idx === 6 && dIdx % 3 === 0) status = 'absent';
      else if (idx === 0 && dIdx === 4) status = 'leave';
      else if (idx === 3 && dIdx === 7) status = 'absent';
      else if (idx === 5 && dIdx === 10) status = 'leave';
      await execute(insertAttendanceSql, [uuidv4(), si.id, d, status, status === 'leave' ? 'Approved academic exam leave' : null, mentorProfileIds[0]]);
    }
  }

  await execute(
    `INSERT INTO leave_requests (id, student_internship_id, start_date, end_date, reason, status, reviewed_by, review_notes)
     VALUES (?, ?, '2026-12-10', '2026-12-11', 'Final semester university project defense', 'pending', NULL, NULL)`,
    [uuidv4(), siIds[0]]
  );

  const taskIds = [uuidv4(), uuidv4(), uuidv4(), uuidv4(), uuidv4(), uuidv4()];
  const insertTaskSql = `
    INSERT INTO tasks (id, student_internship_id, assigned_by, title, description, priority, status, due_date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `;
  await execute(insertTaskSql, [taskIds[0], siIds[0], mentorProfileIds[0], 'Build Role-Based Auth Middleware', 'Implement JWT verification, role guards, and Zod request validation for Express routes.', 'high', 'completed', '2026-11-22']);
  await execute(insertTaskSql, [taskIds[1], siIds[0], mentorProfileIds[0], 'Design Attendance Calendar Component', 'Create an accessible monthly attendance grid with color-coded status indicators.', 'high', 'submitted', '2026-12-06']);
  await execute(insertTaskSql, [taskIds[2], siIds[0], mentorProfileIds[0], 'Write API Integration Tests', 'Add unit and integration tests for student and certificate endpoints.', 'medium', 'in_progress', '2026-12-10']);
  await execute(insertTaskSql, [taskIds[3], siIds[2], mentorProfileIds[0], 'Optimize PostgreSQL Reporting Queries', 'Add composite indexes and reduce dashboard query latency under 50ms.', 'high', 'under_review', '2026-12-05']);
  await execute(insertTaskSql, [taskIds[4], siIds[1], mentorProfileIds[1], 'Churn Prediction Feature Pipeline', 'Build reproducible feature engineering pipeline using Pandas and Scikit-learn.', 'high', 'completed', '2026-11-20']);
  await execute(insertTaskSql, [taskIds[5], siIds[3], mentorProfileIds[2], 'Design System Token Audit', 'Audit color contrast and spacing tokens across all form components.', 'medium', 'assigned', '2026-12-12']);

  await execute(
    `INSERT INTO task_submissions (id, task_id, submitted_by, submission_notes, submission_url, mentor_feedback, rating, reviewed_by, reviewed_at)
     VALUES (?, ?, ?, ?, ?, ?, 5, ?, '2026-11-23T14:30:00Z')`,
    [uuidv4(), taskIds[0], studentProfileIds[0], 'Implemented JWT + RBAC middleware with full Zod schema validation.', 'https://github.com/acme-interns/auth-middleware', 'Clean architecture and thorough error handling.', mentorProfileIds[0]]
  );
  await execute(
    `INSERT INTO task_submissions (id, task_id, submitted_by, submission_notes, submission_url) VALUES (?, ?, ?, ?, ?)`,
    [uuidv4(), taskIds[1], studentProfileIds[0], 'Completed responsive monthly calendar with keyboard navigation and legend.', 'https://github.com/acme-interns/attendance-calendar']
  );
  await execute(
    `INSERT INTO task_submissions (id, task_id, submitted_by, submission_notes, submission_url) VALUES (?, ?, ?, ?, ?)`,
    [uuidv4(), taskIds[3], studentProfileIds[2], 'Added B-tree indexes and query plan benchmarks.', 'https://github.com/acme-interns/query-perf']
  );

  const insertEvalSql = `
    INSERT INTO performance_evaluations (id, student_internship_id, evaluator_id, evaluation_period, technical_skills, communication, problem_solving, task_completion, professionalism, attendance_score, overall_score, feedback, is_published)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `;
  await execute(insertEvalSql, [uuidv4(), siIds[0], mentorProfileIds[0], 'Mid-Term Review (Nov 2026)', 9.0, 8.5, 9.0, 8.5, 9.5, 9.0, 8.92, 'Alex demonstrates strong full-stack ownership and consistently delivers clean, well-tested code.']);
  await execute(insertEvalSql, [uuidv4(), siIds[1], mentorProfileIds[1], 'Final Evaluation (Nov 2026)', 9.5, 9.0, 9.5, 9.5, 9.5, 9.5, 9.42, 'Outstanding analytical rigor and clear executive communication throughout the cohort.']);
  await execute(insertEvalSql, [uuidv4(), siIds[2], mentorProfileIds[0], 'Final Evaluation (Dec 2026)', 8.8, 8.5, 8.7, 9.0, 9.0, 9.2, 8.87, 'Ready for internship completion approval. Strong database optimization skills.']);

  const insertCertSql = `
    INSERT INTO certificates (id, certificate_number, student_internship_id, student_name, company_name, internship_domain, internship_duration, start_date, end_date, issue_date, signatory_name, signatory_title, verification_code, status, issued_by)
    VALUES (?, ?, ?, ?, 'Acme Technologies Inc.', ?, ?, ?, ?, ?, 'Dr. Elena Vance', 'VP of Engineering & Talent Development', ?, 'issued', ?)
  `;
  await execute(insertCertSql, ['77777777-7777-7777-7777-777777777701', 'CERT-2026-0001', siIds[1], 'Maya Lin', 'Data Science', '12 Weeks', '2026-08-15', '2026-11-30', '2026-12-01', 'VER-MAYA-2026-8842', adminId]);
  await execute(insertCertSql, ['77777777-7777-7777-7777-777777777702', 'CERT-2026-0002', siIds[4], 'Noah Brooks', 'Cloud & DevOps', '12 Weeks', '2026-09-15', '2026-12-20', '2026-12-02', 'VER-NOAH-2026-8845', adminId]);

  const insertNotifSql = `
    INSERT INTO notifications (id, user_id, title, message, category, is_read, link)
    VALUES (?, ?, ?, ?, ?, 0, ?)
  `;
  await execute(insertNotifSql, [uuidv4(), adminId, 'Completion Approval Pending', "Liam O'Connor has been recommended for internship completion by Marcus Chen.", 'certificate', '/admin/completion']);
  await execute(insertNotifSql, [uuidv4(), adminId, 'Leave Request Submitted', 'Alex Rivera requested leave for Dec 10–11, 2026.', 'attendance', '/admin/attendance']);
  await execute(insertNotifSql, [uuidv4(), mentorProfileIds[0], 'New Task Submission', 'Alex Rivera submitted "Design Attendance Calendar Component" for review.', 'task', '/mentor/submissions']);
  await execute(insertNotifSql, [uuidv4(), studentProfileIds[0], 'Evaluation Published', 'Your Mid-Term Review has been published by Marcus Chen.', 'evaluation', '/student/progress']);
  await execute(insertNotifSql, [uuidv4(), studentProfileIds[1], 'Certificate Issued', 'Your official Internship Completion Certificate (CERT-2026-0001) is ready for download.', 'certificate', '/student/certificates']);

  const insertAuditSql = `
    INSERT INTO audit_logs (id, actor_id, actor_name, actor_role, action, entity_type, entity_id, details, ip_address)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, '127.0.0.1')
  `;
  await execute(insertAuditSql, [uuidv4(), adminId, 'Sarah Jenkins', 'admin', 'CERTIFICATE_ISSUED', 'certificate', 'CERT-2026-0001', JSON.stringify({ student: 'Maya Lin', domain: 'Data Science' })]);
  await execute(insertAuditSql, [uuidv4(), adminId, 'Sarah Jenkins', 'admin', 'CERTIFICATE_ISSUED', 'certificate', 'CERT-2026-0002', JSON.stringify({ student: 'Noah Brooks', domain: 'Cloud & DevOps' })]);
  await execute(insertAuditSql, [uuidv4(), mentorProfileIds[0], 'Marcus Chen', 'mentor', 'EVALUATION_PUBLISHED', 'performance_evaluation', siIds[0], JSON.stringify({ score: 8.92 })]);
}

module.exports = { seedDatabase };
