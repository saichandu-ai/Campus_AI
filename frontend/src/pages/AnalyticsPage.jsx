import { BarChart3, CheckCircle2, Clock, Target, TrendingUp } from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { StatCard } from '../components/StatCard';
import { WeeklyChart } from '../components/WeeklyChart';
import { EmptyState } from '../components/EmptyState';

export function AnalyticsPage() {
  const {
    tasks,
    goals,
    focusSessions,
    taskStats,
    goalStats,
    focusStats,
    weeklyProductivity,
  } = useCampus();

  const hasAnyData =
    tasks.length > 0 || goals.length > 0 || focusSessions.length > 0;

  const categoryCounts = tasks.reduce((acc, task) => {
    const key = task.category || 'General';
    if (!acc[key]) acc[key] = { total: 0, completed: 0 };
    acc[key].total += 1;
    if (task.completed) acc[key].completed += 1;
    return acc;
  }, {});

  const categories = Object.entries(categoryCounts).sort((a, b) => b[1].total - a[1].total);

  const completionRate =
    taskStats.total > 0 ? Math.round((taskStats.completed / taskStats.total) * 100) : 0;

  if (!hasAnyData) {
    return (
      <EmptyState
        icon={BarChart3}
        title="No productivity analytics yet"
        description="Your charts and trends are computed strictly from real stored data. Add tasks, track daily goals, or complete a Focus Room session to unlock analytics."
      />
    );
  }

  return (
    <div className="space-y-6 animate-campus-enter">
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Task Completion Rate"
          value={`${completionRate}%`}
          subtitle={`${taskStats.completed} of ${taskStats.total} tasks done`}
          icon={CheckCircle2}
          accent="sage"
        />
        <StatCard
          title="Daily Progress"
          value={`${taskStats.dailyProgress}%`}
          subtitle={`${taskStats.todayTasks.length} due today`}
          icon={TrendingUp}
          accent="forest"
        />
        <StatCard
          title="Total Focus Time"
          value={`${focusStats.totalMinutes} min`}
          subtitle={`${focusStats.totalSessions} completed sessions`}
          icon={Clock}
          accent="lavender"
        />
        <StatCard
          title="Goal Completion"
          value={`${goalStats.averageCompletion}%`}
          subtitle={`${goalStats.completed} of ${goalStats.total} goals met`}
          icon={Target}
          accent="cream"
        />
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <WeeklyChart
          data={weeklyProductivity}
          metric="tasksCompleted"
          title="Daily Task Completion (7 Days)"
        />
        <WeeklyChart
          data={weeklyProductivity}
          metric="focusMinutes"
          title="Focus Time Trend (7 Days)"
        />
      </section>

      {/* Category Breakdown */}
      <section className="campus-card rounded-2xl p-6">
        <h3 className="text-base font-semibold text-[#1F2A24]">Tasks by Category</h3>
        <p className="mt-0.5 text-xs text-[#66756B]">
          Distribution and completion rate across your subjects
        </p>

        {categories.length === 0 ? (
          <p className="mt-4 text-xs text-[#66756B]">No tasks categorized yet.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {categories.map(([name, info]) => {
              const pct = Math.round((info.completed / info.total) * 100);
              return (
                <div key={name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#1F2A24]">{name}</span>
                    <span className="text-[#66756B]">
                      {info.completed}/{info.total} completed ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#EEE9DD]">
                    <div
                      className="h-full rounded-full bg-[#344E41] transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
