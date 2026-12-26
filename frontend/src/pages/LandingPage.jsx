import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Bot,
  CheckCircle2,
  Compass,
  Layers,
  Presentation,
  Sparkles,
  Users,
} from 'lucide-react';
import { Logo } from '../components/Logo';
import { HeroCompanion } from '../components/three/HeroCompanion';
import { UniverseBackground } from '../components/three/UniverseBackground';

const FEATURES = [
  {
    icon: Bot,
    title: 'Buddy AI Tutor',
    description:
      'Four dedicated learning modes—Learn, Practice, Exam Prep, and Coding Mentor—plus document-grounded Q&A and AI Quiz Generation.',
    to: '/assistant',
    accent: 'text-[#7966A9] bg-[#E8E3F5]',
  },
  {
    icon: Layers,
    title: 'Smart Study Studio',
    description:
      'Rich Notes Studio, 3D-flip Flashcards with spaced repetition, interactive Mind Maps, Study Scheduler, and Revision Center.',
    to: '/study',
    accent: 'text-[#294635] bg-[#DCE9DC]',
  },
  {
    icon: Users,
    title: '3D Collaborative Universe',
    description:
      'Authenticated public/private Study Rooms, WebSocket real-time chat, shared notes, topic communities, and Knowledge Library.',
    to: '/collab',
    accent: 'text-[#547D5C] bg-[#EEE9DD]',
  },
];

const BENEFITS = [
  'Eliminates fragmented apps by uniting tasks, notes, flashcards, focus sprints, and AI tutoring.',
  'Grounded in real stored data—every chart, achievement, and revision prompt reflects genuine progress.',
  'Calm warm-ivory, sage, and lavender 3D atmosphere with reduced-motion and mobile fallbacks.',
];

export function LandingPage({ onStartDemo }) {
  return (
    <div className="campus-ambient-bg relative min-h-screen text-[#1F2A24]">
      <UniverseBackground />

      {/* Top Bar */}
      <header className="relative z-20 border-b border-[#294635]/10 bg-[#F7F5EF]/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <nav className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={onStartDemo}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#7966A9]/25 bg-[#E8E3F5]/75 px-3.5 py-2 text-xs font-semibold text-[#4A3B73] hover:bg-[#E8E3F5]"
            >
              <Presentation className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Presentation Mode</span>
              <span className="sm:hidden">Demo</span>
            </button>
            <Link
              to="/collab"
              className="rounded-xl border border-[#294635]/15 bg-white/90 px-3.5 py-2 text-xs font-semibold text-[#294635] hover:bg-[#EEE9DD]"
            >
              Sign In
            </Link>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#294635] px-4 py-2 text-xs font-semibold text-[#F7F5EF] shadow-sm hover:bg-[#1f3628]"
            >
              Open App <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <main className="relative z-10 mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 space-y-16">
        <section className="campus-card rounded-3xl p-8 sm:p-12">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8E3F5] px-3.5 py-1 text-xs font-semibold text-[#4A3B73]">
                <Sparkles className="h-3.5 w-3.5" />
                Your Learning. Your Goals. Your Growth.
              </span>
              <h1 className="mt-4 font-display text-3xl sm:text-5xl font-bold leading-tight text-[#294635]">
                An Interactive 3D AI Universe Built for Modern Students.
              </h1>
              <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#5C6B61]">
                CampusAI brings together Gemini-powered tutoring, smart study tools, Pomodoro focus,
                real-time study rooms, and a calm mouse-responsive 3D workspace—so learning feels
                inspiring instead of overwhelming.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  to="/"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#294635] px-6 py-3 text-sm font-semibold text-[#F7F5EF] shadow-sm hover:bg-[#1f3628]"
                >
                  <Compass className="h-4 w-4" />
                  Launch Workspace
                </Link>
                <Link
                  to="/collab"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#294635]/15 bg-white px-5 py-3 text-sm font-semibold text-[#294635] hover:bg-[#EEE9DD]"
                >
                  Create Student Account
                </Link>
                <button
                  type="button"
                  onClick={onStartDemo}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#E8E3F5] px-5 py-3 text-sm font-semibold text-[#4A3B73] hover:bg-[#ddd6f0]"
                >
                  <Presentation className="h-4 w-4" />
                  Guided Demo
                </button>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center">
              <HeroCompanion studentName="Explorer" pendingCount={0} focusMinutes={0} />
            </div>
          </div>
        </section>

        {/* Feature Showcase */}
        <section className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <Link
                key={feat.title}
                to={feat.to}
                className="campus-card campus-card-hover flex flex-col justify-between rounded-3xl p-6"
              >
                <div>
                  <div className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl ${feat.accent}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 text-lg font-bold text-[#1F2A24]">{feat.title}</h2>
                  <p className="mt-2 text-xs leading-relaxed text-[#5C6B61]">
                    {feat.description}
                  </p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-[#294635]">
                  Explore workspace <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            );
          })}
        </section>

        {/* Benefits */}
        <section className="campus-card rounded-3xl p-8">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#547D5C]">
            <BookOpen className="h-4 w-4" />
            Why Students Choose CampusAI
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            {BENEFITS.map((b, i) => (
              <div key={i} className="flex items-start gap-2.5 rounded-2xl bg-[#F7F5EF]/80 p-4 text-xs text-[#1F2A24]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#294635]" />
                <span>{b}</span>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-[#294635]/10 bg-[#FBF9F4]/80 py-6 text-center text-xs text-[#5C6B61]">
        CampusAI — Built with React, Three.js, Tailwind CSS, FastAPI & Google Gemini.
      </footer>
    </div>
  );
}
