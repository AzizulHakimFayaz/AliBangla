# AliBangla — Verified Bangladesh-to-USA B2B Wholesale Marketplace

Separated, server-agnostic **`frontend/`** (Next.js App Router, deployable to Vercel) + **`backend/`** (Node.js + Express + TypeScript + Drizzle ORM + MySQL/MariaDB, runs on a Windows PC now and deploys to cPanel or any VPS later).

## Quick Start (Windows PowerShell 5.1)

### 1. Start the Frontend
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:3000`. When the local MySQL backend is offline, the frontend automatically shows the built-in verified catalog preview so you can inspect all responsive layouts immediately.

### 2. Start the Backend (Requires MySQL 8+ or MariaDB 10.6+ / XAMPP)
1. Create a MySQL database named `alibangla` (`utf8mb4`).
2. Copy `backend/.env.example` to `backend/.env` and set `DATABASE_URL` and secrets.
3. Run migrations, seed categories & initial admin, and start the API:
```powershell
cd backend
npm install
npm run db:migrate
npm run db:seed
npm run dev
```
The API runs at `http://localhost:4000` (`/api/health`).

## Full Architecture & cPanel Migration Guide
See [idetailed_idea.md](./idetailed_idea.md) for the complete database schema, security rules, ticket-based upload flow, and Stage 1 (PC + Cloudflare Tunnel + Vercel) → Stage 2 (cPanel Node.js App) deployment checklist.
