# Setup & Deployment Guide

## Production Deployment

### 1. Supabase (PostgreSQL + Storage)
1. Create a new Supabase project.
2. Open the **SQL Editor** and run `database/migrations/001_initial_schema.sql`.
3. Run `database/migrations/002_rls_policies.sql` to enable Row Level Security.
4. Optionally run `database/seed.sql` for sample data.
5. Create a private storage bucket named `interntrack-files`.

### 2. Backend (Render)
1. Create a Web Service pointing to `backend/`.
2. Build Command: `npm install`
3. Start Command: `npm start`
4. Set environment variables from `backend/.env.example`, including `FRONTEND_URL`, `JWT_SECRET`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.

### 3. Frontend (Vercel)
1. Import the repository and set Root Directory to `frontend/`.
2. Framework Preset: **Vite**.
3. Set `VITE_API_URL` to your Render backend URL (e.g. `https://interntrack-api.onrender.com/api`).
4. Deploy.
