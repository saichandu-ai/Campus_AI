import { useState } from 'react';
import { CheckCircle2, Minus, Plus, Target, Trash2 } from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { EmptyState } from '../components/EmptyState';
import { FloatingAsset } from '../components/FloatingAsset';

export function GoalsPage() {
  const {
    goals,
    goalStats,
    addGoal,
    updateGoalProgress,
    toggleGoalComplete,
    deleteGoal,
    notify,
  } = useCampus();

  const [title, setTitle] = useState('');
  const [target, setTarget] = useState(3);
  const [unit, setUnit] = useState('sessions');

  const handleAddGoal = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    addGoal({ title, target, unit });
    setTitle('');
    setTarget(3);
    notify('Daily goal added.');
  };

  return (
    <div className="space-y-6 animate-campus-enter">
      {/* Summary + Add Goal Form */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="campus-card rounded-2xl p-6 lg:col-span-2">
          <h2 className="text-base font-semibold text-[#1F2A24]">Add Personal Daily Goal</h2>
          <p className="mt-0.5 text-xs text-[#66756B]">
            Set measurable daily targets and track your steady progress.
          </p>

          <form onSubmit={handleAddGoal} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Solve LeetCode problems"
              className="sm:col-span-2 rounded-xl border border-[#344E41]/15 bg-[#F7F5EF]/60 px-3.5 py-2.5 text-sm outline-none focus:border-[#344E41] focus:bg-white"
              required
            />
            <div className="flex gap-2">
              <input
                type="number"
                min={1}
                max={500}
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                aria-label="Daily target"
                className="w-20 rounded-xl border border-[#344E41]/15 bg-[#F7F5EF]/60 px-3 py-2.5 text-sm outline-none focus:border-[#344E41] focus:bg-white"
              />
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="unit"
                aria-label="Target unit"
                className="flex-1 min-w-0 rounded-xl border border-[#344E41]/15 bg-[#F7F5EF]/60 px-3 py-2.5 text-sm outline-none focus:border-[#344E41] focus:bg-white"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#344E41] px-4 py-2.5 text-sm font-semibold text-[#F7F5EF] hover:bg-[#2a3f34]"
            >
              <Plus className="h-4 w-4" />
              Add Goal
            </button>
          </form>
        </div>

        <div className="campus-card flex flex-col justify-center rounded-2xl p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#66756B]">
                Overall Goal Completion
              </p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-bold text-[#344E41]">
                  {goalStats.averageCompletion}%
                </span>
                <span className="text-xs text-[#66756B]">
                  ({goalStats.completed} / {goalStats.total} done)
                </span>
              </div>
            </div>
            <FloatingAsset
              src="/assets/3d/trophy-achievement.webp"
              alt="3D Achievement Trophy"
              className="h-16 w-14 shrink-0"
              floatSlow
            />
          </div>
          <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[#EEE9DD]">
            <div
              className="h-full rounded-full bg-[#344E41] transition-all duration-300"
              style={{ width: `${goalStats.averageCompletion}%` }}
            />
          </div>
        </div>
      </div>

      {/* Goals Grid */}
      {goals.length === 0 ? (
        <EmptyState
          icon={Target}
          title="No daily goals yet"
          description="Add a personal study target above—such as reading 20 pages or completing 3 focus blocks."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {goals.map((goal) => {
            const pct =
              goal.target > 0
                ? Math.min(100, Math.round((goal.current / goal.target) * 100))
                : 0;
            const isDone = goal.completed || pct >= 100;

            return (
              <div key={goal.id} className="campus-card campus-card-hover rounded-2xl p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-semibold text-[#1F2A24]">{goal.title}</h3>
                      {isDone && (
                        <span className="rounded-full bg-[#A3B18A]/30 px-2.5 py-0.5 text-[11px] font-semibold text-[#344E41]">
                          Completed
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[#66756B]">
                      {goal.current} of {goal.target} {goal.unit} ({pct}%)
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      deleteGoal(goal.id);
                      notify('Goal deleted.', 'info');
                    }}
                    className="rounded-lg p-1.5 text-[#8A978E] hover:bg-red-50 hover:text-red-600"
                    aria-label="Delete goal"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-[#EEE9DD]">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isDone ? 'bg-[#344E41]' : 'bg-[#A3B18A]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="mt-4 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateGoalProgress(goal.id, -1)}
                      disabled={goal.current <= 0}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#344E41]/15 text-[#344E41] hover:bg-[#EEE9DD] disabled:opacity-40"
                      aria-label="Decrease progress"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => updateGoalProgress(goal.id, 1)}
                      disabled={goal.current >= goal.target}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#344E41]/15 text-[#344E41] hover:bg-[#EEE9DD] disabled:opacity-40"
                      aria-label="Increase progress"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleGoalComplete(goal.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      isDone
                        ? 'bg-[#EEE9DD] text-[#344E41]'
                        : 'bg-[#344E41] text-[#F7F5EF] hover:bg-[#2a3f34]'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {isDone ? 'Reopen' : 'Mark Complete'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
