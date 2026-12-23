# AI Smart City Problem Solving Agent

Full-stack role-based Smart City civic problem reporting, AI triage, and municipal operations platform.

## Tech Stack
- **Frontend:** React 18, Vite, Tailwind CSS, React Router, Recharts, Lucide Icons
- **Backend:** Node.js, Express, JWT Authentication, bcryptjs, Helmet, CORS, Rate Limiting, Multer
- **Database:** MongoDB Atlas via Mongoose (`MONGODB_URI` in `server/.env`) with automatic zero-config persistent local JSON fallback (`server/data/db.json`) so the app runs immediately in VS Code even without a MongoDB server.

## Quick Start (VS Code)
```bash
# 1. Install all dependencies (root, server, client)
npm run install:all

# 2. Run both backend (port 5000) and frontend (port 5174)
npm run dev
```

Open **http://localhost:5174** in your browser. The Vite proxy forwards `/api` and `/uploads` to the backend on port 5000.

## Connecting MongoDB Atlas
Edit `server/.env` and set your MongoDB Atlas connection string:
```env
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/smartcity?retryWrites=true&w=majority
```
Restart the server — it automatically switches to MongoDB Atlas and seeds the initial roles and complaints.

## Seeded Demo Accounts (Password for all: `Password@123`)

| Role | Email | Dashboard Route |
|---|---|---|
| Citizen | `citizen@smartcity.gov` | `/dashboard/citizen` |
| Government Admin | `admin@smartcity.gov` | `/dashboard/admin` |
| Municipal Commissioner | `commissioner@smartcity.gov` | `/dashboard/commissioner` |
| Municipal Officer | `officer@smartcity.gov` | `/dashboard/officer` |
| Traffic Department | `traffic@smartcity.gov` | `/dashboard/traffic` |
| Sanitation Department | `sanitation@smartcity.gov` | `/dashboard/sanitation` |
| Water Department | `water@smartcity.gov` | `/dashboard/water` |
| Electricity Department | `electricity@smartcity.gov` | `/dashboard/electricity` |
| Public Works Dept (PWD) | `pwd@smartcity.gov` | `/dashboard/pwd` |

*Pending Verification Request (cannot log in until approved by Admin):* `nikhil.joshi@municipal.gov`

## Security Highlights
- Public registration strictly enforces `role = 'CITIZEN'` and rejects attempts to register government roles (`403 Forbidden`).
- Government verification requests enter a locked `PENDING` queue (`isActive: false`) until approved by the Government Admin.
- Login verifies credentials with `bcryptjs` and validates the selected role dropdown against the authoritative database role.
- All protected APIs re-fetch the user from the database on every request and enforce strict role & department scoping.
