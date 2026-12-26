import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Pause, Play, RotateCcw } from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { ProgressRing } from '../ProgressRing';

const TIMER_MODES = {
  focus: { label: 'Focus', minutes: 25, color: '#294635' },
  short: { label: 'Short', minutes: 5, color: '#547D5C' },
  long: { label: 'Long', minutes: 15, color: '#7966A9' },
};

export function DashboardFocusWidget() {
  const { focusStats, recordFocusSession, notify } = useCampus();

  const [mode, setMode] = useState('focus');
  const [secondsLeft, setSecondsLeft] = useState(TIMER_MODES.focus.minutes * 60);
  const [isRunning, setIsRunning] = useState(false);
  const completedRef = useRef(false);

  const totalSeconds = TIMER_MODES[mode].minutes * 60;
  const elapsedPct = Math.round(((totalSeconds - secondsLeft) / totalSeconds) * 100);

  const handleComplete = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    setIsRunning(false);
    recordFocusSession({
      mode,
      durationMinutes: TIMER_MODES[mode].minutes,
      label: mode === 'focus' ? 'Dashboard Focus Sprint' : `${TIMER_MODES[mode].label} Break`,
    });
    notify(`${TIMER_MODES[mode].label} session (${TIMER_MODES[mode].minutes}m) completed!`);
  }, [mode, recordFocusSession, notify]);

  useEffect(() => {
    if (!isRunning) return undefined;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          handleComplete();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [isRunning, handleComplete]);

  const switchMode = (next) => {
    completedRef.current = false;
    setIsRunning(false);
    setMode(next);
    setSecondsLeft(TIMER_MODES[next].minutes * 60);
  };

  const handleStartPause = () => {
    if (isRunning) {
      setIsRunning(false);
      return;
    }
    completedRef.current = false;
    if (secondsLeft === 0) {
      setSecondsLeft(TIMER_MODES[mode].minutes * 60);
    }
    setIsRunning(true);
  };

  const handleReset = () => {
    completedRef.current = false;
    setIsRunning(false);
    setSecondsLeft(TIMER_MODES[mode].minutes * 60);
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="campus-card flex flex-col justify-between rounded-2xl p-6">
      <div>
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-[#1F2A24]">Pomodoro Focus</h3>
            <p className="text-xs text-[#66756B]">
              Today: {focusStats.todayMinutes}m ({focusStats.todaySessions} sessions)
            </p>
          </div>
          <Link
            to="/focus"
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-[#294635] transition hover:bg-[#EEE9DD]"
          >
            Focus Room <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Mode Pills */}
        <div className="mt-4 grid grid-cols-3 gap-1 rounded-xl bg-[#EEE9DD]/75 p-1">
          {Object.entries(TIMER_MODES).map(([key, cfg]) => (
            <button
              key={key}
              type="button"
              onClick={() => switchMode(key)}
              className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                mode === key
                  ? 'bg-[#294635] text-[#F7F5EF] shadow-xs'
                  : 'text-[#4B5A51] hover:text-[#294635]'
              }`}
            >
              {cfg.label} ({cfg.minutes}m)
            </button>
          ))}
        </div>

        {/* Ring + Countdown */}
        <div className="my-5 flex items-center justify-center">
          <ProgressRing
            percentage={elapsedPct}
            size={122}
            strokeWidth={9}
            color={TIMER_MODES[mode].color}
            label={`${mins}:${secs}`}
            sublabel={TIMER_MODES[mode].label}
          />
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleStartPause}
          className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
            isRunning
              ? 'bg-[#547D5C] text-white hover:bg-[#476b4e]'
              : 'bg-[#294635] text-[#F7F5EF] hover:bg-[#1f3628]'
          }`}
        >
          {isRunning ? (
            <>
              <Pause className="h-4 w-4" /> Pause
            </>
          ) : (
            <>
              <Play className="h-4 w-4" /> Start
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleReset}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-[#294635]/15 bg-white px-4 py-2.5 text-sm font-semibold text-[#294635] transition hover:bg-[#EEE9DD]"
          aria-label="Reset timer"
        >
          <RotateCcw className="h-4 w-4" />
          Reset
        </button>
      </div>
    </div>
  );
}
