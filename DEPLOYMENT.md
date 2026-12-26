# CampusAI Production & Deployment Guide

## 1. Environment Configuration

### Backend (`backend/.env`)
Copy `backend/.env.example` to `backend/.env` and configure:
- `ENVIRONMENT=production`
- `GEMINI_API_KEY=<your-google-gemini-key>` (without this, AI endpoints run in clearly labeled Demo Mode)
- `GEMINI_MODEL=gemini-2.5-flash`
- `GEMINI_TIMEOUT_SECONDS=30`
- `AUTH_SECRET=<64-char-random-hex>`
- `CORS_ORIGINS=https://your-campusai-domain.com`

### Frontend (`frontend/.env`)
- `VITE_API_BASE_URL=https://api.your-campusai-domain.com` (leave empty in local dev to use Vite's `/api` proxy)

---

## 2. Production Build & Startup

### Backend
```powershell
cd d:\campusAi\backend
.\.venv\Scripts\uvicorn.exe app.main:app --host 0.0.0.0 --port 8000 --workers 1
```
*(Note: Keep `--workers 1` when using the in-memory WebSocket `ConnectionManager` and in-memory rate limiter, or front with Redis if scaling horizontally.)*

### Frontend
```powershell
cd d:\campusAi\frontend
npm run build
# Serve frontend/dist via Nginx, Caddy, Vercel, or Cloudflare Pages
```

---

## 3. Health-Check Monitoring & Security Headers

- Poll `GET /api/health` for uptime checks. Response includes:
  - `status`: `"ok"` or `"degraded"`
  - `database`: `"ok"` or `"error"`
  - `gemini_configured`: `true` or `false`
  - `mode`: `"live"` or `"demo"`
- Security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`) and sliding-window rate limits on `/api/auth/*` and `/api/ai/*` are enabled by default.

---

## 4. Database Backup & Recovery (`backend/campusai.db`)

CampusAI stores collaborative accounts, rooms, messages, groups, shared resources, and notifications in SQLite (`WAL` mode).

### Safe Hot Backup
```powershell
cd d:\campusAi\backend
.\.venv\Scripts\python.exe -c "import sqlite3; src=sqlite3.connect('campusai.db'); dst=sqlite3.connect('campusai_backup.db'); src.backup(dst); dst.close(); src.close()"
```

### Restore
Stop the backend server, replace `campusai.db` with `campusai_backup.db`, remove stale `.db-wal`/`.db-shm` files if present, and restart Uvicorn.
