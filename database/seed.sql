-- InternTrack - PostgreSQL Development Seed Data
-- Note: Local SQLite mode automatically seeds rich interactive data via backend/config/seed.js.
-- Run this script in Supabase SQL Editor after running 001_initial_schema.sql and 002_rls_policies.sql.

INSERT INTO profiles (id, email, full_name, role, phone, account_status) VALUES
  ('11111111-1111-1111-1111-111111111101', 'admin@interntrack.io', 'Sarah Jenkins', 'admin', '+1-555-0100', 'active'),
  ('11111111-1111-1111-1111-111111111102', 'marcus.chen@interntrack.io', 'Marcus Chen', 'mentor', '+1-555-0102', 'active'),
  ('11111111-1111-1111-1111-111111111103', 'priya.patel@interntrack.io', 'Priya Patel', 'mentor', '+1-555-0103', 'active'),
  ('11111111-1111-1111-1111-111111111104', 'alex.rivera@university.edu', 'Alex Rivera', 'student', '+1-555-0201', 'active'),
  ('11111111-1111-1111-1111-111111111105', 'maya.lin@university.edu', 'Maya Lin', 'student', '+1-555-0202', 'active')
ON CONFLICT (email) DO NOTHING;

INSERT INTO mentor_profiles (id, profile_id, employee_id, department, designation, expertise, max_interns) VALUES
  ('22222222-2222-2222-2222-222222222201', '11111111-1111-1111-1111-111111111102', 'EMP-1042', 'Platform Engineering', 'Staff Software Engineer', 'Full-Stack React, Node.js, Distributed Systems', 8),
  ('22222222-2222-2222-2222-222222222202', '11111111-1111-1111-1111-111111111103', 'EMP-1089', 'Data & AI', 'Lead Data Scientist', 'Python, Machine Learning, Analytics', 6)
ON CONFLICT (employee_id) DO NOTHING;

INSERT INTO student_profiles (id, profile_id, student_code, college, registration_number, department, graduation_year, skills) VALUES
  ('33333333-3333-3333-3333-333333333301', '11111111-1111-1111-1111-111111111104', 'INT-2026-001', 'State Institute of Technology', 'REG-2026-8841', 'Computer Science', 2026, 'React, TypeScript, Node.js, PostgreSQL'),
  ('33333333-3333-3333-3333-333333333302', '11111111-1111-1111-1111-111111111105', 'INT-2026-002', 'Metro Engineering College', 'REG-2026-8842', 'Data Science', 2026, 'Python, SQL, Pandas, Scikit-learn')
ON CONFLICT (student_code) DO NOTHING;

INSERT INTO internship_programs (id, title, domain, description, duration_weeks, start_date, end_date, status, created_by) VALUES
  ('44444444-4444-4444-4444-444444444401', 'Enterprise Full-Stack Engineering', 'Software Engineering', 'Production web development with React, Node.js, and PostgreSQL.', 12, '2026-09-01', '2026-12-15', 'active', '11111111-1111-1111-1111-111111111101'),
  ('44444444-4444-4444-4444-444444444402', 'Applied Data & Analytics', 'Data Science', 'Data pipelines, predictive modeling, and executive BI dashboards.', 12, '2026-09-01', '2026-12-15', 'active', '11111111-1111-1111-1111-111111111101')
ON CONFLICT DO NOTHING;

INSERT INTO internship_batches (id, program_id, name, batch_code, start_date, end_date, capacity, status) VALUES
  ('55555555-5555-5555-5555-555555555501', '44444444-4444-4444-4444-444444444401', 'Fall 2026 Cohort A', 'FALL-2026-SWE', '2026-09-01', '2026-12-15', 25, 'active'),
  ('55555555-5555-5555-5555-555555555502', '44444444-4444-4444-4444-444444444402', 'Fall 2026 Data Cohort', 'FALL-2026-DS', '2026-09-01', '2026-12-15', 15, 'active')
ON CONFLICT (batch_code) DO NOTHING;

INSERT INTO student_internships (id, student_id, program_id, batch_id, mentor_id, joining_date, completion_date, status) VALUES
  ('66666666-6666-6666-6666-666666666601', '33333333-3333-3333-3333-333333333301', '44444444-4444-4444-4444-444444444401', '55555555-5555-5555-5555-555555555501', '22222222-2222-2222-2222-222222222201', '2026-09-01', '2026-12-15', 'active'),
  ('66666666-6666-6666-6666-666666666602', '33333333-3333-3333-3333-333333333302', '44444444-4444-4444-4444-444444444402', '55555555-5555-5555-5555-555555555502', '22222222-2222-2222-2222-222222222202', '2026-09-01', '2026-12-15', 'completed')
ON CONFLICT DO NOTHING;
