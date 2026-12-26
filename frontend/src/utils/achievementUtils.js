export function computeAchievements(tasks, goals, focusSessions) {
  const completedTasks = tasks.filter((t) => t.completed).length;
  const completedFocus = focusSessions.filter((s) => s.mode === 'focus');
  const totalFocusMinutes = completedFocus.reduce(
    (sum, s) => sum + (s.durationMinutes || 0),
    0
  );
  const completedGoals = goals.filter((g) => g.completed || g.current >= g.target).length;

  const activeDaysSet = new Set();
  tasks.forEach((t) => {
    if (t.completed && t.completedAt) activeDaysSet.add(t.completedAt.slice(0, 10));
  });
  completedFocus.forEach((s) => {
    if (s.completedAt) activeDaysSet.add(s.completedAt.slice(0, 10));
  });
  const activeDays = activeDaysSet.size;

  const definitions = [
    {
      id: 'first_task',
      title: 'First Step',
      description: 'Complete your first task in CampusAI',
      current: Math.min(1, completedTasks),
      target: 1,
      unlocked: completedTasks >= 1,
    },
    {
      id: 'first_focus',
      title: 'Deep Focus Initiate',
      description: 'Finish your first Focus Room session',
      current: Math.min(1, completedFocus.length),
      target: 1,
      unlocked: completedFocus.length >= 1,
    },
    {
      id: 'five_tasks',
      title: 'Momentum Builder',
      description: 'Complete 5 tasks across your study workspace',
      current: Math.min(5, completedTasks),
      target: 5,
      unlocked: completedTasks >= 5,
    },
    {
      id: 'focus_hour',
      title: 'Flow State Scholar',
      description: 'Accumulate 60 minutes of focused study time',
      current: Math.min(60, totalFocusMinutes),
      target: 60,
      unlocked: totalFocusMinutes >= 60,
    },
    {
      id: 'goal_crusher',
      title: 'Goal Crusher',
      description: 'Complete a personal daily goal target',
      current: Math.min(1, completedGoals),
      target: 1,
      unlocked: completedGoals >= 1,
    },
    {
      id: 'consistent_learner',
      title: 'Consistent Learner',
      description: 'Log completed tasks or focus sessions on 3 separate days',
      current: Math.min(3, activeDays),
      target: 3,
      unlocked: activeDays >= 3,
    },
  ];

  return definitions.map((item) => ({
    ...item,
    progressPct: item.target > 0 ? Math.min(100, Math.round((item.current / item.target) * 100)) : 0,
  }));
}
