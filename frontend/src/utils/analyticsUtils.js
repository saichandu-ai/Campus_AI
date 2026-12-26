import { getLast7Days, getTodayISO } from './dateUtils';

export function computeTaskStats(tasks) {
  const today = getTodayISO();
  const total = tasks.length;
  const completed = tasks.filter((t) => t.completed).length;
  const pending = total - completed;

  const todayTasks = tasks.filter((t) => t.dueDate === today);
  const todayCompleted = todayTasks.filter((t) => t.completed).length;

  // Daily progress: if tasks are due today, use today's completion; otherwise overall completion
  const dailyProgress =
    todayTasks.length > 0
      ? Math.round((todayCompleted / todayTasks.length) * 100)
      : total > 0
        ? Math.round((completed / total) * 100)
        : 0;

  const upcomingTasks = tasks
    .filter((t) => !t.completed && t.dueDate && t.dueDate > today)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const overdueTasks = tasks.filter((t) => !t.completed && t.dueDate && t.dueDate < today);

  return {
    total,
    completed,
    pending,
    dailyProgress,
    todayTasks,
    upcomingTasks,
    overdueTasks,
  };
}

export function computeWeeklyProductivity(tasks, focusSessions) {
  const days = getLast7Days();

  return days.map((day) => {
    const tasksCompleted = tasks.filter((t) => {
      if (!t.completed) return false;
      const completedDay = t.completedAt ? t.completedAt.slice(0, 10) : t.dueDate;
      return completedDay === day.iso;
    }).length;

    const focusMinutes = focusSessions
      .filter((s) => s.mode === 'focus' && s.completedAt && s.completedAt.slice(0, 10) === day.iso)
      .reduce((sum, s) => sum + (s.durationMinutes || 0), 0);

    return {
      ...day,
      tasksCompleted,
      focusMinutes,
    };
  });
}

export function computeGoalStats(goals) {
  if (!goals.length) {
    return { total: 0, completed: 0, averageCompletion: 0 };
  }
  const completed = goals.filter((g) => g.completed || g.current >= g.target).length;
  const totalPct = goals.reduce((sum, g) => {
    const pct = g.target > 0 ? Math.min(100, Math.round((g.current / g.target) * 100)) : 0;
    return sum + pct;
  }, 0);
  return {
    total: goals.length,
    completed,
    averageCompletion: Math.round(totalPct / goals.length),
  };
}

export function computeFocusStats(focusSessions) {
  const today = getTodayISO();
  const focusOnly = focusSessions.filter((s) => s.mode === 'focus');
  const totalMinutes = focusOnly.reduce((sum, s) => sum + (s.durationMinutes || 0), 0);
  const todayMinutes = focusOnly
    .filter((s) => s.completedAt && s.completedAt.slice(0, 10) === today)
    .reduce((sum, s) => sum + (s.durationMinutes || 0), 0);

  return {
    totalSessions: focusOnly.length,
    totalMinutes,
    todayMinutes,
    todaySessions: focusOnly.filter((s) => s.completedAt && s.completedAt.slice(0, 10) === today).length,
  };
}
