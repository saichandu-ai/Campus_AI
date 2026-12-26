import { Component, Suspense, lazy, useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { use3DCapability } from '../../hooks/use3DCapability';
import { usePopup } from '../../context/PopupContext';

const Companion3DCanvas = lazy(() => import('./Companion3DCanvas'));

class WebGLErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function StaticBuddyFallback() {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <img
        src="/assets/3d/mascot-companion.webp"
        alt="Buddy — CampusAI 3D Companion"
        className="h-44 w-auto object-contain drop-shadow-md animate-campus-float select-none"
        loading="eager"
      />
    </div>
  );
}

export function HeroCompanion({
  studentName = 'Student',
  pendingCount = 0,
  focusMinutes = 0,
  className = '',
}) {
  const canRender3D = use3DCapability();
  const { openPopup } = usePopup();
  const [tipIndex, setTipIndex] = useState(0);

  const messages = useMemo(() => {
    const first =
      pendingCount > 0
        ? `Hey ${studentName}! Let's tackle ${pendingCount} task${pendingCount > 1 ? 's' : ''} step by step.`
        : `Hi ${studentName}! Your schedule is clear—ready to plan?`;
    const second =
      focusMinutes > 0
        ? `${focusMinutes}m of deep focus today! Keep the momentum.`
        : 'Try a 25m Focus Room sprint with me!';
    const third = 'Click me anytime for a fresh study nudge.';
    return [first, second, third];
  }, [studentName, pendingCount, focusMinutes]);

  const fallback = <StaticBuddyFallback />;

  return (
    <div className={`relative flex flex-col items-center ${className}`}>
      {/* Buddy Speech Bubble */}
      <button
        type="button"
        onClick={() => setTipIndex((i) => (i + 1) % messages.length)}
        title="Click Buddy for another tip"
        className="campus-glass-card group relative z-20 mb-1 max-w-[230px] rounded-2xl px-3.5 py-2 text-left transition hover:scale-[1.02]"
      >
        <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#344E41]">
          <Sparkles className="h-3 w-3 text-[#2DD4BF]" />
          <span>Buddy • AI Companion</span>
        </div>
        <p className="mt-0.5 text-xs font-medium leading-snug text-[#1F2A24]">
          {messages[tipIndex]}
        </p>
        <span className="absolute -bottom-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-b border-r border-[#344E41]/10 bg-white/85" />
      </button>

      {/* Interactive 3D Canvas or Static WebP Fallback (Click to chat with Buddy) */}
      <button
        type="button"
        onClick={() => openPopup('buddy')}
        title="Click Buddy to open AI Chat"
        className="relative flex h-52 w-52 sm:h-56 sm:w-56 cursor-pointer items-center justify-center rounded-full transition-transform duration-300 hover:scale-[1.03]"
        aria-label="Buddy — Click to open AI Chat Popup"
      >
        <div className="pointer-events-none absolute inset-4 rounded-full bg-gradient-to-br from-[#5EEAD4]/20 via-[#E8E3F5]/55 to-[#A3B18A]/25 blur-2xl" />

        {canRender3D ? (
          <WebGLErrorBoundary fallback={fallback}>
            <Suspense fallback={fallback}>
              <div className="relative z-10 h-full w-full">
                <Companion3DCanvas />
              </div>
            </Suspense>
          </WebGLErrorBoundary>
        ) : (
          <div className="relative z-10 h-full w-full">{fallback}</div>
        )}
      </button>
    </div>
  );
}
