# Testing Guide

## Backend Integration Tests
Run the automated Node.js test suite (using `node:test`):
```bash
cd backend
npm test
```

The suite verifies:
- Server health endpoint
- JWT authentication for Admin, Mentor, and Student roles
- Role-based access control (RBAC) enforcement
- Real database aggregation on Admin, Mentor, and Student dashboards
- Landscape A4 PDF certificate generation (`application/pdf`)
- Public QR certificate verification without exposing private student data

## Frontend Build Verification
```bash
cd frontend
npm run build
```
