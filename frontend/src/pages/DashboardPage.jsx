import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Calendar,
  CheckCircle2,
  Circle,
  ListTodo,
  Plus,
  Sparkles,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { usePopup } from '../context/PopupContext';
import { formatDisplayDate, getTodayISO } from '../utils/dateUtils';
import { buildPersonalizedWelcome } from '../utils/greetingUtils';
import { StatCard } from '../components/StatCard';
import { WeeklyChart } from '../components/WeeklyChart';
import { EmptyState } from '../components/EmptyState';
import { HeroCompanion } from '../components/three/HeroCompanion';
import { DashboardGoalsWidget } from '../components/dashboard/DashboardGoalsWidget';
import { DashboardFocusWidget } from '../components/dashboard/DashboardFocusWidget';
import { DashboardAssistantWidget } from '../components/dashboard/DashboardAssistantWidget';

export function DashboardPage() {
  const {
    tasks,
    goals,
    focusSessions,
    preferences,
    taskStats,
    focusStats,
    goalStats,
    weeklyProductivity,
    achievements,
    addTask,
    toggleTask,
    deleteTask,
    loadSampleData,
    notify,
  } = useCampus();
  const { openPopup } = usePopup();

  const [quickTitle, setQuickTitle] = useState('');
  const [quickPriority, setQuickPriority] = useState('Medium');
  const [welcomeSeed] = useState(() => new Date().getMinutes() + tasks.length);

  const welcome = useMemo(
    () =>
      buildPersonalizedWelcome({
        studentName: preferences.studentName || 'Student',
        greetingStyle: preferences.greetingStyle || 'encouraging',
        pendingTasks: taskStats.pending,
        completedTasks: taskStats.completed,
        todayMinutes: focusStats.todayMinutes,
        variantSeed: welcomeSeed,
      }),
    [
      preferences.studentName,
      preferences.greetingStyle,
      taskStats.pending,
      taskStats.completed,
      focusStats.todayMinutes,
      welcomeSeed,
    ]
  );

  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  const handleQuickAdd = (e) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    addTask({
      title: quickTitle,
      priority: quickPriority,
      dueDate: getTodayISO(),
      category: 'Study',
    });
    setQuickTitle('');
    notify('Task added to today’s schedule.');
  };

  const isFreshWorkspace =
    tasks.length === 0 && goals.length === 0 && focusSessions.length === 0;

  return (
    <div className="space-y-6 animate-campus-enter">
      {/* Hero Welcome + Buddy 3D Companion */}
      <section className="campus-card relative overflow-hidden rounded-3xl bg-gradient-to-br from-white/78 via-[#FBF9F4]/72 to-[#EEE9DD]/65 p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-[#7966A9]/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 h-52 w-52 rounded-full bg-[#547D5C]/15 blur-3xl" />

        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex-1 min-w-0">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#7966A9]/20 bg-[#E8E3F5]/75 px-3.5 py-1 text-xs font-semibold text-[#7966A9]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{formatDisplayDate()}</span>
            </div>

            <h2 className="mt-3.5 font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#294635]">
              {welcome.headline}
            </h2>

            <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#5C6B61]">
              {welcome.statusLine}
            </p>
            <p className="mt-1 max-w-xl text-xs italic text-[#7966A9]">
              “{welcome.motivation}”
            </p>

            {/* Quick-Add Task */}
            <form
              onSubmit={handleQuickAdd}
              className="mt-6 flex w-full max-w-xl flex-col gap-2.5 sm:flex-row sm:items-center"
            >
              <input
                type="text"
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                placeholder="Add a task for today..."
                className="flex-1 rounded-xl border border-[#294635]/15 bg-white/95 px-4 py-3 text-sm text-[#1F2A24] placeholder:text-[#8A978E] shadow-xs outline-none transition focus:border-[#547D5C] focus:ring-2 focus:ring-[#547D5C]/20"
              />
              <select
                value={quickPriority}
                onChange={(e) => setQuickPriority(e.target.value)}
                aria-label="Quick task priority"
                className="rounded-xl border border-[#294635]/15 bg-white/95 px-3 py-3 text-sm font-medium text-[#1F2A24] outline-none focus:border-[#547D5C]"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#294635] px-5 py-3 text-sm font-semibold text-[#F7F5EF] shadow-sm transition hover:bg-[#1f3628] active:scale-[0.98]"
              >
                <Plus className="h-4 w-4" />
                Add Task
              </button>
            </form>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => openPopup('planner')}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#547D5C]/25 bg-white/80 px-3 py-1 text-xs font-semibold text-[#294635] transition hover:bg-[#EEE9DD]"
              >
                <Sparkles className="h-3 w-3 text-[#7966A9]" />
                Quick AI Study Plan
              </button>
              <button
                type="button"
                onClick={() => openPopup('analytics')}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#294635]/15 bg-white/80 px-3 py-1 text-xs font-semibold text-[#547D5C] transition hover:bg-[#EEE9DD]"
              >
                Stats Overview
              </button>
              <button
                type="button"
                onClick={() => openPopup('profile')}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#7966A9]/20 bg-[#E8E3F5]/70 px-3 py-1 text-xs font-semibold text-[#4A3B73] transition hover:bg-[#E8E3F5]"
              >
                <Award className="h-3 w-3" />
                Achievements ({unlockedCount}/{achievements.length})
              </button>
            </div>
          </div>

          {/* Dedicated Buddy AI Companion Section */}
          <div className="relative flex shrink-0 items-center justify-center lg:pr-4">
            <HeroCompanion
              studentName={preferences.studentName || 'Student'}
              pendingCount={taskStats.pending}
              focusMinutes={focusStats.todayMinutes}
            />

            <div className="campus-glass-card hidden sm:block absolute -left-8 bottom-10 rounded-2xl px-3.5 py-2.5 animate-campus-float-slow">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#547D5C]">
                Daily Progress
              </p>
              <p className="text-base font-bold text-[#294635] tabular-nums">
                {taskStats.dailyProgress}%
              </p>
            </div>

            <div className="campus-glass-card hidden sm:block absolute -right-3 bottom-3 rounded-2xl px-3.5 py-2.5 animate-campus-float">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#7966A9]">
                Focus Today
              </p>
              <p className="text-base font-bold text-[#1F2A24] tabular-nums">
                {focusStats.todayMinutes} min
              </p>
            </div>
          </div>
        </div>

        {isFreshWorkspace && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#547D5C]/30 bg-[#F7F5EF]/90 px-4 py-3 text-xs">
            <span className="text-[#4B5A51]">
              Starting fresh? All statistics come directly from your stored tasks, goals, and focus sessions.
            </span>
            <button
              type="button"
              onClick={loadSampleData}
              className="rounded-xl bg-[#294635] px-3.5 py-1.5 font-semibold text-[#F7F5EF] transition hover:bg-[#1f3628]"
            >
              Load Sample Student Data
            </button>
          </div>
        )}
      </section>

      {/* Animated Stat Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Tasks"
          value={taskStats.total}
          subtitle={`${taskStats.todayTasks.length} scheduled for today`}
          icon={ListTodo}
          accent="cream"
        />
        <StatCard
          title="Completed Tasks"
          value={taskStats.completed}
          subtitle="Persisted in your workspace"
          icon={CheckCircle2}
          accent="sage"
        />
        <StatCard
          title="Pending Tasks"
          value={taskStats.pending}
          subtitle={
            taskStats.overdueTasks.length > 0
              ? `${taskStats.overdueTasks.length} overdue`
              : 'On track'
          }
          icon={Calendar}
          accent="lavender"
        />
        <StatCard
          title="Daily Progress"
          value={taskStats.dailyProgress}
          suffix="%"
          subtitle={`Goals avg: ${goalStats.averageCompletion}%`}
          icon={TrendingUp}
          accent="forest"
          progress={taskStats.dailyProgress}
        />
      </section>

      {/* Core Productivity Row: Today's Tasks + Daily Goals + Pomodoro Focus Timer */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Today's Tasks (Add, Complete, Delete) */}
        <div className="campus-card flex flex-col justify-between rounded-2xl p-6">
          <div>
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-[#1F2A24]">Today’s Tasks</h3>
                <p className="text-xs text-[#66756B]">Due today ({getTodayISO()})</p>
              </div>
              <Link
                to="/tasks"
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-[#294635] transition hover:bg-[#EEE9DD]"
              >
                All tasks <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {taskStats.todayTasks.length === 0 ? (
              <EmptyState
                icon={Calendar}
                title="No tasks scheduled for today"
                description="Use the quick-add bar above or open My Tasks to plan today."
              />
            ) : (
              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {taskStats.todayTasks.map((task) => (
                  <div
                    key={task.id}
                    className="group flex items-center justify-between gap-2.5 rounded-xl border border-[#294635]/10 bg-[#F7F5EF]/75 px-3.5 py-2.5 transition hover:border-[#547D5C]/45 hover:bg-white"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => toggleTask(task.id)}
                        className="shrink-0"
                        aria-label={task.completed ? 'Mark pending' : 'Mark complete'}
                      >
                        {task.completed ? (
                          <CheckCircle2 className="h-4 w-4 text-[#294635]" />
                        ) : (
                          <Circle className="h-4 w-4 text-[#8A978E] transition group-hover:text-[#547D5C]" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => openPopup('task', task)}
                        className="min-w-0 flex-1 text-left"
                        title="Open task details"
                      >
                        <p
                          className={`truncate text-sm font-medium ${
                            task.completed ? 'line-through text-[#8A978E]' : 'text-[#1F2A24]'
                          }`}
                        >
                          {task.title}
                        </p>
                        <p className="text-[11px] text-[#66756B]">
                          {task.category} • {task.priority}
                        </p>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        deleteTask(task.id);
                        notify('Task deleted.', 'info');
                      }}
                      className="rounded-lg p-1.5 text-[#8A978E] opacity-75 transition hover:bg-red-50 hover:text-red-600 hover:opacity-100"
                      aria-label={`Delete ${task.title}`}
                      title="Delete task"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Daily Goals Interactive Widget */}
        <DashboardGoalsWidget />

        {/* Pomodoro Focus Timer Widget */}
        <DashboardFocusWidget />
      </section>

      {/* Bottom Row: Weekly Analytics Chart + AI Assistant Quick-Access Panel */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <WeeklyChart
            data={weeklyProductivity}
            metric="tasksCompleted"
            title="Weekly Productivity"
          />
        </div>

        <DashboardAssistantWidget />
      </section>
    </div>
  );
}
