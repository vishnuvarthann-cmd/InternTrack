# InternTrack API Documentation

Base URL: `http://localhost:5000/api` (or your deployed Render API URL).
All protected routes require `Authorization: Bearer <token>`.

## Authentication
- `POST /auth/login` — Authenticate with `{ email, password }`, returns `{ token, user }`.
- `GET /auth/me` — Get current authenticated user profile and active role details.
- `PATCH /auth/profile` — Update own name and phone number.
- `PATCH /auth/password` — Update password.

## Dashboards
- `GET /dashboard/admin` *(Admin)* — 6 KPI metrics, 4 chart datasets, recent students, low attendance alerts, pending evaluations, completion approvals, and audit feed.
- `GET /dashboard/mentor` *(Mentor)* — Assigned interns, pending submissions, recent evaluations.
- `GET /dashboard/student` *(Student)* — Active internship, attendance/task stats, evaluations, and issued certificate.

## Students & Mentors
- `GET /students` *(Admin, Mentor)* — Paginated, filterable, sortable student list.
- `POST /students` *(Admin)* — Register student (multipart form with optional `avatar` image).
- `GET /students/:id` *(Admin, Assigned Mentor, Self)* — Detailed profile with attendance, tasks, evaluations, certificate, and timeline.
- `PATCH /students/:id` *(Admin)* — Update student details or internship status.
- `GET /mentors` *(Admin, Mentor)* — List mentors with capacity and active intern counts.
- `POST /mentors` *(Admin)* — Create mentor account.

## Programs & Batches
- `GET /programs` — List internship programs.
- `GET /programs/:id` — Program details, batches, and enrolled interns.
- `POST /programs` *(Admin)* — Create program.
- `PATCH /programs/:id` *(Admin)* — Update or close/activate program.
- `GET /programs/batches/all` — List all batches.
- `POST /programs/batches` *(Admin)* — Create batch.

## Attendance & Leave
- `GET /attendance` — Role-scoped attendance records and per-student summaries.
- `POST /attendance/mark` *(Admin, Mentor)* — Bulk mark/correct attendance for a date.
- `GET /attendance/leaves` — List leave requests.
- `POST /attendance/leaves` — Submit leave request.
- `PATCH /attendance/leaves/:id` *(Admin, Mentor)* — Approve or reject leave request.

## Tasks & Evaluations
- `GET /tasks` — Role-scoped tasks with latest submissions.
- `POST /tasks` *(Admin, Mentor)* — Assign task (multipart with optional `attachment`).
- `PATCH /tasks/:id/status` — Update task status.
- `POST /tasks/:id/submit` *(Student)* — Submit deliverable notes, URL, and optional `file`.
- `POST /tasks/:id/review` *(Admin, Mentor)* — Review submission and provide rating/feedback.
- `GET /evaluations` — List evaluations (students only see published evaluations).
- `POST /evaluations` *(Admin, Mentor)* — Create/publish 6-category performance evaluation.

## Certificates & Public Verification
- `GET /certificates/verify/:code` *(Public)* — Verify certificate authenticity by `certificate_number` or `verification_code`.
- `GET /certificates` *(Admin, Student)* — List certificates (and pending approvals for Admin).
- `POST /certificates/issue` *(Admin)* — Approve completion and issue digital certificate.
- `PATCH /certificates/:id/revoke` *(Admin)* — Revoke certificate with reason.
- `PATCH /certificates/:id/reissue` *(Admin)* — Reissue revoked certificate.
- `GET /certificates/:id/qr` — Get base64 QR code data URL.
- `GET /certificates/:id/pdf` *(Admin, Owner Student)* — Download Landscape A4 PDF certificate.

## Notifications & Reports
- `GET /notifications` — List user notifications and unread count.
- `PATCH /notifications/:id/read` — Mark single notification read.
- `PATCH /notifications/read-all` — Mark all read.
- `GET /reports/summary` *(Admin)* — Filterable analytics summary.
- `GET /reports/export/csv` *(Admin)* — Download CSV report.
- `GET /reports/audit-logs` *(Admin)* — Retrieve recent audit logs.
