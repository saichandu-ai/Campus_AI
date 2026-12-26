import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Minus, Plus, Target } from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { usePopup } from '../../context/PopupContext';
import { EmptyState } from '../EmptyState';

export function DashboardGoalsWidget() {
  const { goals, goalStats, updateGoalProgress, toggleGoalComplete } = useCampus();
  const { openPopup } = usePopup();

  return (
    <div className="campus-card flex flex-col justify-between rounded-2xl p-6">
      <div>
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-[#1F2A24]">Daily Goals</h3>
            <p className="text-xs text-[#66756B]">
              {goals.length > 0
                ? `${goalStats.completed}/${goalStats.total} completed • ${goalStats.averageCompletion}% avg`
                : 'Track measurable daily targets'}
            </p>
          </div>
          <Link
            to="/goals"
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-[#294635] transition hover:bg-[#EEE9DD]"
          >
            All goals <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {goals.length === 0 ? (
          <EmptyState
            icon={Target}
            title="No daily goals yet"
            description="Create a personal study target in Daily Goals to track progress here."
            action={
              <Link
                to="/goals"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#294635] px-3.5 py-2 text-xs font-semibold text-[#F7F5EF] hover:bg-[#1f3628]"
              >
                <Plus className="h-3.5 w-3.5" /> Add Goal
              </Link>
            }
          />
        ) : (
          <div className="space-y-3">
            {goals.slice(0, 4).map((goal) => {
              const pct =
                goal.target > 0
                  ? Math.min(100, Math.round((goal.current / goal.target) * 100))
                  : 0;
              const isDone = goal.completed || pct >= 100;

              return (
                <div
                  key={goal.id}
                  className="rounded-xl border border-[#294635]/10 bg-[#F7F5EF]/75 p-3.5 transition hover:border-[#547D5C]/40 hover:bg-white"
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => openPopup('goal', goal)}
                      className="min-w-0 text-left hover:opacity-80"
                      title="Open goal progress details"
                    >
                      <p className="truncate text-sm font-semibold text-[#1F2A24]">{goal.title}</p>
                      <p className="text-[11px] text-[#66756B]">
                        {goal.current} / {goal.target} {goal.unit} ({pct}%)
                      </p>
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateGoalProgress(goal.id, -1)}
                        disabled={goal.current <= 0}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#294635]/15 bg-white text-[#294635] hover:bg-[#EEE9DD] disabled:opacity-40"
                        aria-label={`Decrease ${goal.title}`}
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateGoalProgress(goal.id, 1)}
                        disabled={goal.current >= goal.target}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#294635]/15 bg-white text-[#294635] hover:bg-[#EEE9DD] disabled:opacity-40"
                        aria-label={`Increase ${goal.title}`}
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleGoalComplete(goal.id)}
                        className={`flex h-7 w-7 items-center justify-center rounded-lg transition ${
                          isDone
                            ? 'bg-[#294635] text-[#F7F5EF]'
                            : 'border border-[#294635]/15 bg-white text-[#547D5C] hover:bg-[#EEE9DD]'
                        }`}
                        aria-label={`Toggle ${goal.title} complete`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EEE9DD]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isDone ? 'bg-[#294635]' : 'bg-[#547D5C]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
