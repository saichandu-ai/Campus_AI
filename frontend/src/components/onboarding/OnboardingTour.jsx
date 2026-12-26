import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Sparkles, X } from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { usePopup } from '../../context/PopupContext';
import { UNIVERSE_LOCATIONS } from '../three/universeLocations';

const TOUR_STEPS = [
  {
    id: 'welcome',
    title: 'Welcome to CampusAI',
    description:
      'Your calm, futuristic 3D learning universe. Move your cursor to explore depth layers, and click any 3D object to open its workspace.',
    locationId: null,
  },
  {
    id: 'buddy',
    title: 'Meet Buddy — Your AI Companion',
    description:
      'Buddy greets you by name, tracks your momentum, and answers academic or coding questions powered by Gemini.',
    locationId: null,
  },
  {
    id: 'ai-assistant',
    title: 'AI Assistant Workspace',
    description:
      'The glowing lavender & mint core opens Buddy’s conversational AI workspace for explanations, examples, and study strategies.',
    locationId: 'ai-assistant',
  },
  {
    id: 'study-planner',
    title: 'Study Planner Constellation',
    description:
      'Generate structured multi-day study plans tailored to your skill level and daily hours, then add them straight to My Tasks.',
    locationId: 'study-planner',
  },
  {
    id: 'task-manager',
    title: 'Task Manager Bastion',
    description:
      'Organize coursework with priorities, due dates, categories, and instant completion tracking stored in your browser.',
    locationId: 'task-manager',
  },
  {
    id: 'focus-workspace',
    title: 'Focus Sanctuary',
    description:
      'Run 25-minute Pomodoro sprints and restorative breaks with real session logging and gentle completion chimes.',
    locationId: 'focus-workspace',
  },
  {
    id: 'analytics',
    title: 'Productivity Analytics Observatory',
    description:
      'Every chart, achievement, and progress ring reflects your real stored tasks, goals, and focus minutes—never fabricated stats.',
    locationId: 'analytics',
  },
];

export function OnboardingTour() {
  const { showOnboarding, completeOnboarding, preferences } = useCampus();
  const { setFocusedLocation } = usePopup();
  const [stepIdx, setStepIdx] = useState(0);

  const currentStep = TOUR_STEPS[stepIdx];

  useEffect(() => {
    if (!showOnboarding) return undefined;
    const loc = currentStep.locationId
      ? UNIVERSE_LOCATIONS.find((l) => l.id === currentStep.locationId) || null
      : null;
    setFocusedLocation(loc);
  }, [showOnboarding, currentStep.locationId, setFocusedLocation]);

  useEffect(() => {
    if (!showOnboarding) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setFocusedLocation(null);
        completeOnboarding();
      } else if (e.key === 'ArrowRight') {
        setStepIdx((i) => Math.min(TOUR_STEPS.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        setStepIdx((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showOnboarding, completeOnboarding, setFocusedLocation]);

  if (!showOnboarding) return null;

  const isFirst = stepIdx === 0;
  const isLast = stepIdx === TOUR_STEPS.length - 1;

  const handleFinish = () => {
    setFocusedLocation(null);
    setStepIdx(0);
    completeOnboarding();
  };

  return (
    <div
      className="pointer-events-auto fixed inset-x-0 bottom-6 z-50 mx-auto w-full max-w-lg px-4"
      role="dialog"
      aria-label="CampusAI Onboarding Tour"
    >
      <div className="rounded-3xl border border-white/85 bg-[#FBF9F4]/92 p-5 shadow-2xl backdrop-blur-2xl animate-campus-enter">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#294635] text-[#F7F5EF]">
              <Sparkles className="h-4 w-4 text-[#DCE9DC]" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#7966A9]">
                Step {stepIdx + 1} of {TOUR_STEPS.length} •{' '}
                {preferences.studentName || 'Student'}
              </p>
              <h3 className="text-sm font-bold text-[#1F2A24]">{currentStep.title}</h3>
            </div>
          </div>

          <button
            type="button"
            onClick={handleFinish}
            className="rounded-xl p-1 text-[#5C6B61] hover:bg-[#EEE9DD] hover:text-[#1F2A24]"
            aria-label="Skip onboarding"
            title="Skip tour"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-[#4B5A51]">
          {currentStep.description}
        </p>

        {/* Progress Dots */}
        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            {TOUR_STEPS.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStepIdx(idx)}
                aria-label={`Go to step ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all ${
                  idx === stepIdx ? 'w-5 bg-[#294635]' : 'w-1.5 bg-[#294635]/20'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleFinish}
              className="rounded-xl px-3 py-1.5 text-xs font-medium text-[#5C6B61] hover:bg-[#EEE9DD]"
            >
              Skip
            </button>
            {!isFirst && (
              <button
                type="button"
                onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-[#294635]/15 bg-white px-3 py-1.5 text-xs font-semibold text-[#294635] hover:bg-[#EEE9DD]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Previous
              </button>
            )}
            {!isLast ? (
              <button
                type="button"
                onClick={() => setStepIdx((i) => Math.min(TOUR_STEPS.length - 1, i + 1))}
                className="inline-flex items-center gap-1 rounded-xl bg-[#294635] px-4 py-1.5 text-xs font-semibold text-[#F7F5EF] hover:bg-[#1f3628]"
              >
                Next <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinish}
                className="inline-flex items-center gap-1 rounded-xl bg-[#547D5C] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#46694d]"
              >
                <Check className="h-3.5 w-3.5" />
                Finish
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
