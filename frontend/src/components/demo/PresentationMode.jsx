import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ExternalLink, Presentation, X } from 'lucide-react';
import { useCampus } from '../../context/CampusContext';

const SLIDES = [
  {
    title: '1. CampusAI & The 3D Learning Universe',
    badge: 'Vision & 3D Architecture',
    summary:
      'CampusAI replaces cluttered static dashboards with an interactive Three.js / React Three Fiber 3D universe featuring mouse-responsive parallax, depth layers, floating study portals, and reduced-motion fallbacks.',
    note: 'Try moving your cursor across the screen or clicking any floating 3D object.',
    route: '/',
    actionLabel: 'View Live 3D Dashboard',
  },
  {
    title: '2. Buddy AI — Intelligent Student Tutor',
    badge: 'Gemini 2.5 Flash • FastAPI',
    summary:
      'Buddy adapts across Learn, Practice, Exam Prep, and Coding Mentor modes, supports PDF/TXT/DOCX document-grounded Q&A, and generates interactive quizzes with real score tracking.',
    note: 'Requires GEMINI_API_KEY in backend/.env for live Gemini responses (otherwise clearly runs in Demo Mode).',
    route: '/assistant',
    actionLabel: 'Open Buddy AI Tutor',
  },
  {
    title: '3. Smart Study Studio',
    badge: 'Notes • Flashcards • Mind Maps • Revision',
    summary:
      'Students can write rich-text notes, flip 3D flashcards with SM-2 spaced repetition, pan/zoom AI mind maps, schedule sessions, and revise weak quiz topics in one unified studio.',
    note: 'All personal study materials persist automatically in browser LocalStorage.',
    route: '/study',
    actionLabel: 'Open Study Studio',
  },
  {
    title: '4. Productivity, Focus & Real Analytics',
    badge: 'Zero Fake Statistics',
    summary:
      'Tasks, Daily Goals, and the Pomodoro Focus Room feed directly into 7-day productivity charts and real-activity achievements.',
    note: 'Every metric is computed strictly from actual stored user activity.',
    route: '/analytics',
    actionLabel: 'View Analytics',
  },
  {
    title: '5. Collaborative Learning Universe',
    badge: 'SQLite • PBKDF2 Auth • WebSockets',
    summary:
      'Authenticated students can create public/private Study Rooms, chat in real time over WebSockets, edit shared notes, join topic communities, and share resources.',
    note: 'Requires signing in with a student account inside Collaborate.',
    route: '/collab',
    actionLabel: 'Open Collaboration Hub',
  },
  {
    title: '6. Portfolio & Future Roadmap',
    badge: 'StudyBot & TaskPilot Ready',
    summary:
      'CampusAI is Project 1 in a three-project AI portfolio, architected with clean REST/WebSocket APIs to connect seamlessly with StudyBot and TaskPilot.',
    note: 'Thank you for exploring CampusAI!',
    route: '/welcome',
    actionLabel: 'Back to Landing Page',
  },
];

export function PresentationMode({ isOpen, onClose }) {
  const navigate = useNavigate();
  const { backendHealth } = useCampus();
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setIdx((i) => Math.min(SLIDES.length - 1, i + 1));
      if (e.key === 'ArrowLeft') setIdx((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const slide = SLIDES[idx];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F2A24]/35 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="CampusAI Presentation Mode"
    >
      <div className="w-full max-w-2xl rounded-3xl border border-white/85 bg-[#FBF9F4]/95 p-6 sm:p-8 shadow-2xl backdrop-blur-2xl animate-campus-enter">
        <div className="flex items-start justify-between gap-3 border-b border-[#294635]/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#294635] text-[#F7F5EF]">
              <Presentation className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#7966A9]">
                Slide {idx + 1} of {SLIDES.length} • {slide.badge}
              </span>
              <h2 className="text-lg font-bold text-[#1F2A24]">{slide.title}</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-[#5C6B61] hover:bg-[#EEE9DD]"
            aria-label="Close presentation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <p className="text-sm leading-relaxed text-[#1F2A24]">{slide.summary}</p>
          <div className="rounded-2xl border border-[#547D5C]/25 bg-[#F7F5EF] px-4 py-3 text-xs text-[#294635]">
            <strong>Presenter Note:</strong> {slide.note} (AI Backend:{' '}
            {backendHealth.loading
              ? 'Connecting...'
              : !backendHealth.online
                ? 'Offline'
                : backendHealth.mode === 'live'
                  ? 'Live Gemini'
                  : 'Demo Mode'}
            )
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#294635]/10">
          <button
            type="button"
            onClick={() => {
              onClose();
              navigate(slide.route);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#294635]/15 bg-white px-3.5 py-2 text-xs font-semibold text-[#294635] hover:bg-[#EEE9DD]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            {slide.actionLabel}
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={idx === 0}
              onClick={() => setIdx((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-[#294635]/15 bg-white px-3.5 py-2 text-xs font-semibold text-[#294635] disabled:opacity-40"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Prev
            </button>
            {idx < SLIDES.length - 1 ? (
              <button
                type="button"
                onClick={() => setIdx((i) => Math.min(SLIDES.length - 1, i + 1))}
                className="inline-flex items-center gap-1 rounded-xl bg-[#294635] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1f3628]"
              >
                Next <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-[#547D5C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#46694d]"
              >
                Finish Demo
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
