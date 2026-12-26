# CampusAI — Product & Technical Presentation

## 1. What CampusAI Is
**CampusAI** (*"Your Learning. Your Goals. Your Growth."*) is an AI-powered, interactive 3D student productivity, study, and collaboration platform built with React, Three.js, FastAPI, SQLite, and Google Gemini.

## 2. The Problem It Solves for Students
Students typically juggle 5–7 disconnected apps for tasks, Pomodoro timers, notes, flashcards, AI Q&A, and group chat. CampusAI unifies all of them inside one calm, cohesive digital learning universe where every statistic, revision cue, and recommendation is grounded in real activity.

## 3. Main Features
- **Interactive 3D Universe**: Mouse-responsive parallax, depth layers, floating study portals, and Buddy 3D mascot.
- **Productivity Core**: Tasks CRUD, Daily Goals, Pomodoro Focus Room, and real-data 7-day Analytics.
- **Buddy AI Tutor**: 4 Smart Learning Modes (Learn, Practice, Exam Prep, Coding Mentor), Document Learning (PDF/TXT/DOCX), and AI Quiz Generator.
- **Smart Study Studio**: Rich Notes Studio, 3D-flip Flashcards with spaced repetition, Interactive Mind Map Generator (SVG export), Study Scheduler, Revision Center, and Resource Library.
- **Collaborative Learning Universe**: Authenticated public/private Study Rooms, WebSocket real-time group & 1-to-1 chat, shared notes, topic communities, and Knowledge Sharing.

## 4. How Buddy AI Works
Buddy connects React to a FastAPI backend (`/api/ai/*`) powered by the official `google-genai` SDK (`gemini-2.5-flash`). It maintains conversation context, injects mode-specific pedagogical instructions, grounds document answers strictly in extracted text, and returns structured JSON for study plans, quizzes, flashcards, and mind maps—falling back to a clearly labeled Demo Mode when `GEMINI_API_KEY` is not configured.

## 5. How the 3D Universe Works
Built with **Three.js** and **React Three Fiber** (`@react-three/fiber` + `@react-three/drei`), `UniverseCanvas` tracks normalized global pointer coordinates (`-1..1`), smoothly interpolates camera and multi-layer object parallax, calculates cursor proximity for hover/click reactions, and automatically falls back to lightweight WebP/glass UI on mobile or reduced-motion devices.

## 6. AI-Powered Study Tools
- **Notes Studio**: AI note generation, rich formatting, auto-save, and Buddy summarization.
- **Flashcard Lab**: SM-2-inspired spaced repetition (`Easy`, `Medium`, `Difficult`).
- **Mind Map Space**: Hierarchical AI mind maps with pan, zoom, branch collapse, editing, and SVG export.
- **Revision Center**: Surfaces difficult flashcards, missed quiz topics, and revision-marked notes.

## 7. Collaboration Capabilities
Students register/login via PBKDF2-HMAC-SHA256 + signed HMAC tokens, join public/private study rooms, approve join requests, chat in real time over WebSockets (`/api/ws`) with typing indicators and online presence, co-edit shared notes, and publish resources to the community library.

## 8. Technical Architecture
- **Frontend**: React 19, Vite, Tailwind CSS v4, React Router (lazy-loaded routes + vendor chunking), Context API + `localStorage`.
- **Backend**: FastAPI, Pydantic v2, SQLite (`WAL` mode), WebSocket `ConnectionManager`, sliding-window rate limiting, and `google-genai`.

## 9. Technologies Used
React • Vite • Tailwind CSS • Three.js • React Three Fiber • Drei • Lucide React • Python • FastAPI • Pydantic • SQLite • WebSockets • Google Gemini (`google-genai`)

## 10. Future Possibilities
CampusAI is the first project in a three-project AI portfolio, designed with clean REST and WebSocket contracts to integrate next with **StudyBot** (dedicated autonomous study chatbot) and **TaskPilot** (agentic task execution).
