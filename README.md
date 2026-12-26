# CampusAI

**Your Learning. Your Goals. Your Growth.**

CampusAI is a full-stack AI student productivity platform built with React, Vite, Tailwind CSS, FastAPI, and the official Google GenAI SDK (`google-genai`). It is the first project in a three-project AI portfolio designed for future integration with **StudyBot** (AI chatbot) and **TaskPilot** (AI agent).

---

## Architecture

```
campusAi/
├── backend/
│   ├── app/
│   │   ├── configuration/   # Environment & Gemini settings
│   │   ├── models/          # Pydantic request & response schemas
│   │   ├── routes/          # FastAPI endpoints (/api/health, /api/ai/*)
│   │   ├── services/        # Google GenAI integration & Demo Mode
│   │   └── main.py          # FastAPI app & CORS setup
│   ├── .env.example
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── components/      # Reusable UI components
    │   ├── context/         # CampusContext (tasks, goals, focus, health)
    │   ├── hooks/           # useLocalStorage hook
    │   ├── layouts/         # Responsive DashboardLayout
    │   ├── pages/           # 8 functional pages
    │   ├── services/        # FastAPI client & LocalStorage helpers
    │   └── utils/           # Date & analytics computation helpers
    └── .env.example
```

---

## Features

- **Dashboard**: Real-time task metrics, daily progress %, today's schedule, upcoming tasks, weekly productivity chart, focus summary, and quick-add task.
- **My Tasks**: Full CRUD (create, edit, delete, complete), priority levels (Low/Medium/High), due dates, category labels, search, filter, sort, and All/Pending/Completed views persisted in `localStorage`.
- **AI Study Planner**: Generates day-wise study plans (objectives, activities, practice suggestions, duration, revision recommendations) via FastAPI + Gemini, with one-click addition of individual activities or the entire plan to My Tasks.
- **Daily Goals**: Create personal targets, increment/decrement progress, mark complete, and track completion percentages.
- **Focus Room**: Functional Pomodoro timer (25m focus, 5m short break, 15m long break) with start/pause/resume/reset, completion alerts, and persisted session history.
- **Analytics**: Computed strictly from actual stored tasks, goals, and focus sessions, with clean empty states.
- **AI Assistant**: Conversational study companion connected to `POST /api/ai/chat` for programming explanations, academic Q&A, and study strategies.
- **Settings**: Profile customization, sound alert toggle, backend health check, sample data loader, and data reset.

---

## Setup & Running Locally

### 1. Backend (FastAPI + Gemini)

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
# Optional: Add your GEMINI_API_KEY in backend/.env (without it, Demo Mode is active)
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend (React + Vite)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. Vite proxies `/api/*` requests to `http://127.0.0.1:8000`.

---

## API Endpoints

- `GET /api/health` — Returns backend status, active mode (`live` or `demo`), and configured Gemini model (`gemini-2.5-flash`).
- `POST /api/ai/chat` — Conversational AI assistant endpoint (`ChatRequest` -> `ChatResponse`).
- `POST /api/ai/plan` — Structured day-wise study plan generator (`StudyPlanRequest` -> `StudyPlanResponse`).

---

## Testing

```powershell
# Backend API smoke & validation tests
cd backend
.\.venv\Scripts\python.exe -m pytest  # or run the FastAPI TestClient check

# Frontend production build verification
cd frontend
npm run build
```
