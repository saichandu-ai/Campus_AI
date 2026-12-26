import { BarChart3 } from 'lucide-react';
import { EmptyState } from './EmptyState';

export function WeeklyChart({ data, metric = 'tasksCompleted', title = 'Weekly Productivity' }) {
  const hasAnyData = data.some((d) => d.tasksCompleted > 0 || d.focusMinutes > 0);
  const maxValue = Math.max(
    1,
    ...data.map((d) => (metric === 'focusMinutes' ? d.focusMinutes : d.tasksCompleted))
  );
  const totalValue = data.reduce(
    (sum, d) => sum + (metric === 'focusMinutes' ? d.focusMinutes : d.tasksCompleted),
    0
  );

  if (!hasAnyData) {
    return (
      <div className="campus-card rounded-2xl p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-[#1F2A24]">{title}</h3>
            <p className="text-xs text-[#66756B]">Last 7 days from your stored activity</p>
          </div>
        </div>
        <EmptyState
          icon={BarChart3}
          title="No weekly activity recorded yet"
          description="Complete tasks or finish a Focus Room session to see your 7-day productivity trend."
        />
      </div>
    );
  }

  return (
    <div className="campus-card rounded-2xl p-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-[#1F2A24]">{title}</h3>
          <p className="text-xs text-[#66756B]">
            {metric === 'focusMinutes'
              ? `${totalValue} focus minutes logged over the last 7 days`
              : `${totalValue} tasks completed over the last 7 days`}
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full bg-[#F7F5EF] px-3 py-1 text-xs font-semibold text-[#294635]">
          <span
            className={`h-2 w-2 rounded-full ${
              metric === 'focusMinutes' ? 'bg-[#7966A9]' : 'bg-[#294635]'
            }`}
          />
          {metric === 'focusMinutes' ? 'Focus (min)' : 'Tasks Done'}
        </div>
      </div>

      <div className="grid grid-cols-7 items-end gap-2 sm:gap-4 h-48 pt-6">
        {data.map((day) => {
          const val = metric === 'focusMinutes' ? day.focusMinutes : day.tasksCompleted;
          const heightPct = val === 0 ? 7 : Math.max(16, Math.round((val / maxValue) * 100));

          return (
            <div key={day.iso} className="group flex h-full flex-col items-center justify-end gap-2">
              <div className="relative flex w-full flex-1 items-end justify-center">
                <div className="pointer-events-none absolute -top-7 rounded-lg bg-[#344E41] px-2 py-0.5 text-[10px] font-semibold text-[#F7F5EF] opacity-0 shadow-sm transition-all duration-150 group-hover:-translate-y-0.5 group-hover:opacity-100 whitespace-nowrap">
                  {val} {metric === 'focusMinutes' ? 'min' : 'done'}
                </div>
                <div
                  style={{ height: `${heightPct}%` }}
                  className={`w-full max-w-[36px] rounded-t-xl transition-all duration-500 ease-out ${
                    val > 0
                      ? metric === 'focusMinutes'
                        ? 'bg-gradient-to-t from-[#7966A9] to-[#B8AED8] group-hover:brightness-105'
                        : 'bg-gradient-to-t from-[#294635] to-[#547D5C] group-hover:brightness-110'
                      : 'bg-[#EEE9DD]/85'
                  }`}
                  title={`${day.fullLabel}: ${val} ${metric === 'focusMinutes' ? 'min' : 'tasks'}`}
                />
              </div>
              <div className="text-center">
                <div className="text-xs font-semibold text-[#344E41]">{day.label}</div>
                <div className="text-[10px] font-medium text-[#66756B] tabular-nums">{val}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
