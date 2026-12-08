# InternTrack — Internship Management & Digital Certification Platform

InternTrack is an enterprise-grade internal corporate platform for managing student internships, mentor assignments, daily attendance, task deliverables, performance evaluations, and verifiable digital completion certificates with QR verification and PDF generation.

## Key Capabilities
- **Role-Based Portals**: Dedicated dashboards and navigation for **Administrators / HR**, **Mentors / Supervisors**, and **Student Interns**.
- **Student & Cohort Management**: Multi-section intern registration, search, filtering, sorting, pagination, program/batch management, and tabbed student profiles.
- **Attendance & Leave Tracking**: Daily attendance marking, color-coded monthly calendar, leave request workflow, and automated attendance percentage calculation `(Present Days / Applicable Working Days) × 100`.
- **Tasks & Performance Evaluations**: Task assignment with file attachments, student work submissions, mentor feedback, and 6-category competency evaluations.
- **Digital Certification & QR Verification**: Landscape A4 corporate PDF certificate generation (`pdfkit`) with embedded QR codes (`qrcode`) and a public credential verification portal (`/verify/:code`).
- **Reports & Audit Logs**: Filterable analytics, CSV export, print-ready reports, and immutable administrative audit trails.

## Tech Stack
- **Frontend**: React 18, Vite, Tailwind CSS, React Router DOM, Axios, Recharts, Lucide React
- **Backend**: Node.js, Express.js, Helmet, CORS, Express Rate Limit, Zod, Multer, PDFKit, QRCode, JWT + bcryptjs
- **Database**: Supabase PostgreSQL (14 normalized tables + RLS policies in `database/`) with automatic zero-config local SQLite (`node:sqlite`) fallback for instant local execution.

## Quick Start (Local Development)

### 1. Backend
```bash
cd backend
npm install
npm start
```
The API server starts on `http://localhost:5000` and automatically initializes & seeds the local database with demo users, programs, attendance, tasks, evaluations, and certificates.

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

## Demo Credentials
| Role | Email | Password |
| :--- | :--- | :--- |
| **Administrator / HR** | `admin@interntrack.io` | `Password123!` |
| **Mentor / Supervisor** | `vishnuvarthan@interntrack.io` | `Password123!` |
| **Student Intern** | `gayathri@interntrack.io` | `Password123!` |

## Documentation
- [API Documentation](docs/API_DOCUMENTATION.md)
- [Database Schema](docs/DATABASE_SCHEMA.md)
- [Setup & Deployment Guide](docs/SETUP_GUIDE.md)
- [Testing Guide](docs/TESTING.md)
