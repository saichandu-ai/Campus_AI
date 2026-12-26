import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, Clock, Pause, Play, RotateCcw } from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { EmptyState } from '../components/EmptyState';

const MODES = {
  focus: { label: 'Focus Session', minutes: 25, accent: '#344E41' },
  short: { label: 'Short Break', minutes: 5, accent: '#A3B18A' },
  long: { label: 'Long Break', minutes: 15, accent: '#7A68A6' },
};

function playChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(528, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);
  } catch {
    // Ignore audio context restrictions
  }
}

export function FocusRoomPage() {
  const { focusSessions, focusStats, preferences, recordFocusSession, notify } = useCampus();

  const [mode, setMode] = useState('focus');
  const [secondsLeft, setSecondsLeft] = useState(MODES.focus.minutes * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [sessionLabel, setSessionLabel] = useState('Deep Study Block');

  const completedRef = useRef(false);

  const totalSeconds = MODES[mode].minutes * 60;
  const progressPct = Math.round(((totalSeconds - secondsLeft) / totalSeconds) * 100);

  const handleSessionComplete = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    setIsRunning(false);
    setHasStarted(false);

    recordFocusSession({
      mode,
      durationMinutes: MODES[mode].minutes,
      label: mode === 'focus' ? sessionLabel || 'Focus Session' : MODES[mode].label,
    });

    if (preferences.soundAlerts) {
      playChime();
    }

    const msg = `${MODES[mode].label} (${MODES[mode].minutes} min) completed!`;
    notify(msg, 'success');

    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      new Notification('CampusAI Focus Room', { body: msg });
    }
  }, [mode, sessionLabel, preferences.soundAlerts, recordFocusSession, notify]);

  useEffect(() => {
    if (!isRunning) return undefined;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSessionComplete();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isRunning, handleSessionComplete]);

  const switchMode = (nextMode) => {
    completedRef.current = false;
    setIsRunning(false);
    setHasStarted(false);
    setMode(nextMode);
    setSecondsLeft(MODES[nextMode].minutes * 60);
  };

  const handleStartOrResume = () => {
    completedRef.current = false;
    if (secondsLeft === 0) {
      setSecondsLeft(MODES[mode].minutes * 60);
    }
    setHasStarted(true);
    setIsRunning(true);
  };

  const handlePause = () => {
    setIsRunning(false);
  };

  const handleReset = () => {
    completedRef.current = false;
    setIsRunning(false);
    setHasStarted(false);
    setSecondsLeft(MODES[mode].minutes * 60);
  };

  const minutes = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const seconds = String(secondsLeft % 60).padStart(2, '0');

  const radius = 98;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progressPct / 100) * circumference;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 animate-campus-enter">
      {/* Timer Card */}
      <div className="campus-card flex flex-col items-center rounded-3xl p-6 sm:p-8 lg:col-span-2">
        {/* Mode Switcher */}
        <div className="inline-flex flex-wrap justify-center gap-1.5 rounded-2xl bg-[#EEE9DD]/80 p-1.5">
          {Object.entries(MODES).map(([key, cfg]) => (
            <button
              key={key}
              type="button"
              onClick={() => switchMode(key)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                mode === key
                  ? 'bg-[#344E41] text-[#F7F5EF] shadow-sm'
                  : 'text-[#4B5A51] hover:text-[#1F2A24]'
              }`}
            >
              {cfg.label} ({cfg.minutes}m)
            </button>
          ))}
        </div>

        {/* Circular Timer with ambient focus aura */}
        <div className="relative my-8 flex h-64 w-64 items-center justify-center">
          <div
            className={`pointer-events-none absolute inset-4 rounded-full blur-2xl transition-all duration-700 ${
              isRunning
                ? 'bg-[#5EEAD4]/25 scale-105'
                : 'bg-[#E8E3F5]/45 scale-95'
            }`}
          />
          <svg className="relative z-10 h-full w-full -rotate-90" viewBox="0 0 220 220">
            <circle
              cx="110"
              cy="110"
              r={radius}
              fill="none"
              stroke="#EEE9DD"
              strokeWidth="12"
            />
            <circle
              cx="110"
              cy="110"
              r={radius}
              fill="none"
              stroke={MODES[mode].accent}
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-500"
            />
          </svg>
          <div className="absolute text-center">
            <div className="font-mono text-5xl font-bold tracking-tight text-[#1F2A24] tabular-nums">
              {minutes}:{seconds}
            </div>
            <p className="mt-1.5 text-xs font-semibold uppercase tracking-wider text-[#66756B]">
              {MODES[mode].label}
            </p>
          </div>
        </div>

        {/* Session Label */}
        {mode === 'focus' && (
          <div className="mb-6 w-full max-w-sm">
            <input
              type="text"
              value={sessionLabel}
              onChange={(e) => setSessionLabel(e.target.value)}
              placeholder="What are you focusing on?"
              className="w-full rounded-xl border border-[#344E41]/15 bg-[#F7F5EF]/70 px-4 py-2.5 text-center text-sm text-[#1F2A24] outline-none focus:border-[#344E41] focus:bg-white"
            />
          </div>
        )}

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          {!isRunning ? (
            <button
              type="button"
              onClick={handleStartOrResume}
              className="inline-flex items-center gap-2 rounded-xl bg-[#344E41] px-6 py-3 text-sm font-semibold text-[#F7F5EF] shadow-sm hover:bg-[#2a3f34]"
            >
              <Play className="h-4 w-4" />
              {hasStarted ? 'Resume' : 'Start'}
            </button>
          ) : (
            <button
              type="button"
              onClick={handlePause}
              className="inline-flex items-center gap-2 rounded-xl bg-[#A3B18A] px-6 py-3 text-sm font-semibold text-[#1F2A24] shadow-sm hover:bg-[#93a279]"
            >
              <Pause className="h-4 w-4" />
              Pause
            </button>
          )}

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-2 rounded-xl border border-[#344E41]/15 bg-white px-5 py-3 text-sm font-semibold text-[#4B5A51] hover:bg-[#EEE9DD]"
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </button>

          {typeof Notification !== 'undefined' && Notification.permission === 'default' && (
            <button
              type="button"
              onClick={() => Notification.requestPermission()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#7A68A6]/25 bg-[#E8E3F5]/60 px-4 py-3 text-xs font-semibold text-[#5B4B8A] hover:bg-[#E8E3F5]"
            >
              <Bell className="h-3.5 w-3.5" />
              Enable Desktop Alerts
            </button>
          )}
        </div>
      </div>

      {/* Session History */}
      <div className="campus-card flex flex-col rounded-3xl p-6">
        <div className="border-b border-[#344E41]/10 pb-4">
          <h3 className="text-base font-semibold text-[#1F2A24]">Focus History</h3>
          <p className="mt-0.5 text-xs text-[#66756B]">
            Today: {focusStats.todayMinutes}m • Total: {focusStats.totalMinutes}m
          </p>
        </div>

        <div className="mt-4 flex-1 space-y-2.5 overflow-y-auto max-h-[420px]">
          {focusSessions.length === 0 ? (
            <EmptyState
              icon={Clock}
              title="No sessions completed yet"
              description="Finish a focus timer or break to log your session history."
            />
          ) : (
            focusSessions.map((session) => (
              <div
                key={session.id}
                className="flex items-center justify-between gap-3 rounded-xl bg-[#F7F5EF] px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[#1F2A24]">{session.label}</p>
                  <p className="text-[11px] text-[#66756B]">
                    {new Date(session.completedAt).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    session.mode === 'focus'
                      ? 'bg-[#344E41] text-[#F7F5EF]'
                      : 'bg-[#E8E3F5] text-[#5B4B8A]'
                  }`}
                >
                  {session.durationMinutes}m
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
