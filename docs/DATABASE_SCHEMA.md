# Database Schema & Security Architecture

InternTrack uses 14 normalized tables defined in [schema.sql](../database/schema.sql) and [002_rls_policies.sql](../database/migrations/002_rls_policies.sql):

1. `profiles` — Core user identity, role (`admin`, `mentor`, `student`), and account status.
2. `mentor_profiles` — Employee ID, department, designation, expertise, max intern capacity.
3. `student_profiles` — Student code, college, registration number, department, graduation year.
4. `internship_programs` — Program title, domain, duration, working days, minimum attendance policy.
5. `internship_batches` — Cohort batches linked to programs.
6. `student_internships` — Enrollment linking student, program, batch, mentor, dates, and completion status.
7. `attendance` — Daily status (`present`, `absent`, `leave`, `holiday`) with unique `(student_internship_id, attendance_date)`.
8. `leave_requests` — Student leave applications and mentor/admin review status.
9. `tasks` — Deliverables assigned to interns with priority, status, and due dates.
10. `task_submissions` — Student work submissions, file URLs, mentor feedback, and ratings.
11. `performance_evaluations` — 6-category competency scores (`technical_skills`, `communication`, `problem_solving`, `task_completion`, `professionalism`, `attendance_score`) and publish flag.
12. `certificates` — Issued digital certificates with unique `certificate_number` and `verification_code`.
13. `notifications` — In-app notification records per user.
14. `audit_logs` — Immutable trail of security and administrative events.

## Row Level Security (RLS)
- **Students** can only read their own profile, attendance, tasks, published evaluations, and issued certificates. They cannot modify attendance, evaluation scores, or certificate issuance.
- **Mentors** can only access and manage interns assigned to them.
- **Administrators** have full operational access across the organization.
