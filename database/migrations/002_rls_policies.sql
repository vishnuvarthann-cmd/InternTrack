-- Migration 002: Supabase Row Level Security (RLS) Policies
-- Ensures strict role-based access at the PostgreSQL database layer.

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE mentor_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE internship_programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE internship_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_internships ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE leave_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE performance_evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Helper function to check current user's role
CREATE OR REPLACE FUNCTION current_user_role()
RETURNS TEXT AS $$
  SELECT role FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- PROFILES: Admins see all; users see their own profile
CREATE POLICY "Admins full access on profiles" ON profiles
  FOR ALL USING (current_user_role() = 'admin');
CREATE POLICY "Users read own profile" ON profiles
  FOR SELECT USING (id = auth.uid());
CREATE POLICY "Users update own non-role profile fields" ON profiles
  FOR UPDATE USING (id = auth.uid())
  WITH CHECK (id = auth.uid() AND role = (SELECT role FROM profiles WHERE id = auth.uid()));

-- STUDENT PROFILES
CREATE POLICY "Admins full access on student_profiles" ON student_profiles
  FOR ALL USING (current_user_role() = 'admin');
CREATE POLICY "Students read own student_profile" ON student_profiles
  FOR SELECT USING (profile_id = auth.uid());
CREATE POLICY "Mentors read assigned students" ON student_profiles
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM student_internships si
      JOIN mentor_profiles mp ON mp.id = si.mentor_id
      WHERE si.student_id = student_profiles.id AND mp.profile_id = auth.uid()
    )
  );

-- MENTOR PROFILES
CREATE POLICY "Admins full access on mentor_profiles" ON mentor_profiles
  FOR ALL USING (current_user_role() = 'admin');
CREATE POLICY "Authenticated users read mentors" ON mentor_profiles
  FOR SELECT USING (auth.uid() IS NOT NULL);

-- INTERNSHIP PROGRAMS & BATCHES
CREATE POLICY "Admins full access on programs" ON internship_programs
  FOR ALL USING (current_user_role() = 'admin');
CREATE POLICY "Authenticated users read programs" ON internship_programs
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admins full access on batches" ON internship_batches
  FOR ALL USING (current_user_role() = 'admin');
CREATE POLICY "Authenticated users read batches" ON internship_batches
  FOR SELECT USING (auth.uid() IS NOT NULL);

-- STUDENT INTERNSHIPS
CREATE POLICY "Admins full access on student_internships" ON student_internships
  FOR ALL USING (current_user_role() = 'admin');
CREATE POLICY "Students read own internships" ON student_internships
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM student_profiles sp WHERE sp.id = student_internships.student_id AND sp.profile_id = auth.uid())
  );
CREATE POLICY "Mentors read assigned internships" ON student_internships
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM mentor_profiles mp WHERE mp.id = student_internships.mentor_id AND mp.profile_id = auth.uid())
  );

-- ATTENDANCE: Students can ONLY read their own attendance; cannot insert/update/delete
CREATE POLICY "Admins full access on attendance" ON attendance
  FOR ALL USING (current_user_role() = 'admin');
CREATE POLICY "Mentors manage assigned interns attendance" ON attendance
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM student_internships si
      JOIN mentor_profiles mp ON mp.id = si.mentor_id
      WHERE si.id = attendance.student_internship_id AND mp.profile_id = auth.uid()
    )
  );
CREATE POLICY "Students read own attendance" ON attendance
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM student_internships si
      JOIN student_profiles sp ON sp.id = si.student_id
      WHERE si.id = attendance.student_internship_id AND sp.profile_id = auth.uid()
    )
  );

-- TASKS & SUBMISSIONS
CREATE POLICY "Admins full access on tasks" ON tasks
  FOR ALL USING (current_user_role() = 'admin');
CREATE POLICY "Mentors manage assigned tasks" ON tasks
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM student_internships si
      JOIN mentor_profiles mp ON mp.id = si.mentor_id
      WHERE si.id = tasks.student_internship_id AND mp.profile_id = auth.uid()
    )
  );
CREATE POLICY "Students read own tasks" ON tasks
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM student_internships si
      JOIN student_profiles sp ON sp.id = si.student_id
      WHERE si.id = tasks.student_internship_id AND sp.profile_id = auth.uid()
    )
  );

-- PERFORMANCE EVALUATIONS: Students can only read published evaluations
CREATE POLICY "Admins full access on evaluations" ON performance_evaluations
  FOR ALL USING (current_user_role() = 'admin');
CREATE POLICY "Mentors manage assigned evaluations" ON performance_evaluations
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM student_internships si
      JOIN mentor_profiles mp ON mp.id = si.mentor_id
      WHERE si.id = performance_evaluations.student_internship_id AND mp.profile_id = auth.uid()
    )
  );
CREATE POLICY "Students read published own evaluations" ON performance_evaluations
  FOR SELECT USING (
    is_published = TRUE AND EXISTS (
      SELECT 1 FROM student_internships si
      JOIN student_profiles sp ON sp.id = si.student_id
      WHERE si.id = performance_evaluations.student_internship_id AND sp.profile_id = auth.uid()
    )
  );

-- CERTIFICATES: Only admins can issue/revoke; students read own issued; public verification via RPC/API
CREATE POLICY "Admins full access on certificates" ON certificates
  FOR ALL USING (current_user_role() = 'admin');
CREATE POLICY "Students read own issued certificates" ON certificates
  FOR SELECT USING (
    status = 'issued' AND EXISTS (
      SELECT 1 FROM student_internships si
      JOIN student_profiles sp ON sp.id = si.student_id
      WHERE si.id = certificates.student_internship_id AND sp.profile_id = auth.uid()
    )
  );

-- NOTIFICATIONS: Users read/update their own notifications
CREATE POLICY "Users manage own notifications" ON notifications
  FOR ALL USING (user_id = auth.uid());

-- AUDIT LOGS: Admins only
CREATE POLICY "Admins read audit logs" ON audit_logs
  FOR SELECT USING (current_user_role() = 'admin');
