import { getGreeting } from './dateUtils';

const MOTIVATIONAL_BY_STYLE = {
  encouraging: [
    'Small, calm steps today build remarkable momentum by the end of the week.',
    'Progress over perfection—pick one priority and let Buddy guide your flow.',
    'Your focus compounds every time you show up for a single 25-minute sprint.',
  ],
  concise: [
    'Prioritize one high-impact task, then lock in a 25-minute focus block.',
    'Clear your top deadline first to keep the rest of your day effortless.',
    'Stay steady: short focus sprints beat long unfocused hours.',
  ],
  academic: [
    'Active recall and spaced repetition turn today’s effort into lasting mastery.',
    'Structure your study session around clear learning objectives and review.',
    'Deep cognitive focus thrives on single-tasking and deliberate rest intervals.',
  ],
};

export function buildPersonalizedWelcome({
  studentName = 'Student',
  greetingStyle = 'encouraging',
  pendingTasks = 0,
  completedTasks = 0,
  todayMinutes = 0,
  variantSeed = 0,
}) {
  const timeGreeting = getGreeting();
  const pool = MOTIVATIONAL_BY_STYLE[greetingStyle] || MOTIVATIONAL_BY_STYLE.encouraging;
  const motivation = pool[Math.abs(variantSeed) % pool.length];

  let statusLine = '';
  if (pendingTasks > 0 && todayMinutes > 0) {
    statusLine = `You have ${pendingTasks} pending task${pendingTasks === 1 ? '' : 's'} and ${todayMinutes} focus minutes logged today.`;
  } else if (pendingTasks > 0) {
    statusLine = `You have ${pendingTasks} pending task${pendingTasks === 1 ? '' : 's'} waiting—let’s tackle the most important one first.`;
  } else if (completedTasks > 0) {
    statusLine = `All current tasks are complete (${completedTasks} done)! Ready for a new study goal?`;
  } else {
    statusLine = 'Your study universe is calm and ready. Add a task or explore a 3D workspace.';
  }

  return {
    headline: `${timeGreeting}, ${studentName}`,
    statusLine,
    motivation,
  };
}
