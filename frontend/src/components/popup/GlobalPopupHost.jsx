import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Award,
  BarChart2,
  Bot,
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock,
  ListTodo,
  Loader2,
  Minus,
  Plus,
  RotateCcw,
  Send,
  Settings,
  Sparkles,
  Target,
  Trash2,
  User,
} from 'lucide-react';
import { usePopup } from '../../context/PopupContext';
import { useCampus } from '../../context/CampusContext';
import { generateStudyPlan, sendChatMessage } from '../../services/api';
import { getOffsetDateISO, getTodayISO } from '../../utils/dateUtils';
import { GlassModal } from './GlassModal';
import { ProgressRing } from '../ProgressRing';
import { DashboardFocusWidget } from '../dashboard/DashboardFocusWidget';
import { UNIVERSE_LOCATIONS } from '../three/universeLocations';

function Object3DPanel({ meta }) {
  const navigate = useNavigate();
  const { closePopup, openPopup } = usePopup();

  return (
    <GlassModal
      title={meta.title}
      subtitle={meta.subtitle}
      icon={Sparkles}
      maxWidth="max-w-md"
    >
      <div className="space-y-4">
        <span className="inline-block rounded-full bg-[#E8E3F5] px-3 py-1 text-[11px] font-semibold text-[#7966A9]">
          {meta.category}
        </span>
        <p className="text-sm leading-relaxed text-[#1F2A24]">{meta.description}</p>
        <div className="rounded-2xl border border-[#547D5C]/25 bg-[#F7F5EF] p-3.5 text-xs text-[#294635]">
          <span className="font-semibold">Study Tip: </span>
          {meta.tip}
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => openPopup('buddy')}
            className="rounded-xl border border-[#7966A9]/25 bg-[#E8E3F5]/60 px-4 py-2 text-xs font-semibold text-[#4A3B73] hover:bg-[#E8E3F5]"
          >
            Ask Buddy
          </button>
          <button
            type="button"
            onClick={() => {
              closePopup();
              navigate(meta.route);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#294635] px-4 py-2 text-xs font-semibold text-[#F7F5EF] hover:bg-[#1f3628]"
          >
            {meta.actionLabel} <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </GlassModal>
  );
}

function BuddyChatPanel() {
  const navigate = useNavigate();
  const { preferences, backendHealth, taskStats, focusStats } = useCampus();
  const { closePopup, focusLocation } = usePopup();

  const smartPrompts = useMemo(() => {
    const prompts = [];
    if (taskStats.pending > 0) {
      prompts.push(`Help me prioritize my ${taskStats.pending} pending tasks`);
    } else {
      prompts.push('Help me plan my next 2 hours of study');
    }
    prompts.push('Explain recursion in simple English');
    if (focusStats.todayMinutes === 0) {
      prompts.push('How do I start a strong 25-min focus sprint?');
    } else {
      prompts.push('Give me a quick spaced-repetition technique');
    }
    return prompts;
  }, [taskStats.pending, focusStats.todayMinutes]);

  const [mode, setMode] = useState('learn');
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: `Hi ${preferences.studentName || 'Student'}! I'm Buddy, your CampusAI tutor. You have ${taskStats.pending} pending task${taskStats.pending === 1 ? '' : 's'} and ${focusStats.todayMinutes}m of focus logged today. Pick a learning mode below or ask me anything!`,
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSend = async (promptText) => {
    const text = (promptText ?? input).trim();
    if (!text || loading) return;

    const next = [...messages, { role: 'user', content: text }];
    setMessages(next);
    if (!promptText) setInput('');
    setError('');
    setLoading(true);

    try {
      const res = await sendChatMessage({
        message: text,
        history: messages.map((m) => ({ role: m.role, content: m.content })),
        context: `Student: ${preferences.studentName || 'Student'}, Pending tasks: ${taskStats.pending}, Focus today: ${focusStats.todayMinutes}m`,
        mode,
        level: 'Beginner',
      });
      setMessages((prev) => [...prev, { role: 'assistant', content: res.reply }]);
    } catch (err) {
      setError(err.message || 'Could not reach Buddy AI backend.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <GlassModal
      title="Buddy • AI Student Companion"
      subtitle={
        backendHealth.loading
          ? 'Connecting to CampusAI backend...'
          : !backendHealth.online
            ? 'Backend offline — retrying connection'
            : backendHealth.mode === 'live'
              ? `Connected to Gemini (${backendHealth.model})`
              : 'Demo Mode active — Real FastAPI endpoint'
      }
      icon={Bot}
      maxWidth="max-w-xl"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            ['learn', 'Learn'],
            ['practice', 'Practice'],
            ['exam', 'Exam Prep'],
            ['coding', 'Coding Mentor'],
          ].map(([mId, label]) => (
            <button
              key={mId}
              type="button"
              onClick={() => setMode(mId)}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                mode === mId
                  ? 'bg-[#294635] text-[#F7F5EF]'
                  : 'bg-[#EEE9DD]/80 text-[#4B5A51] hover:bg-[#EEE9DD]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 rounded-2xl bg-[#EEE9DD]/65 p-3">
          <img
            src="/assets/3d/mascot-companion.webp"
            alt="Buddy"
            className="h-12 w-auto object-contain animate-campus-float"
          />
          <div className="flex flex-wrap gap-1.5">
            {smartPrompts.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => handleSend(p)}
                disabled={loading}
                className="rounded-full border border-[#7966A9]/25 bg-white/90 px-3 py-1 text-[11px] font-medium text-[#4A3B73] transition hover:bg-[#E8E3F5]"
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div className="max-h-56 space-y-2.5 overflow-y-auto rounded-2xl border border-[#294635]/10 bg-white/80 p-3.5">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'bg-[#294635] text-[#F7F5EF]'
                    : 'bg-[#F7F5EF] text-[#1F2A24]'
                }`}
              >
                {m.content}
              </div>
            </div>
          ))}
          {loading && (
            <div className="inline-flex items-center gap-2 rounded-xl bg-[#F7F5EF] px-3 py-2 text-xs text-[#547D5C]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Buddy is thinking...
            </div>
          )}
          {error && (
            <div className="flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Buddy a question..."
            className="flex-1 rounded-xl border border-[#294635]/15 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#7966A9]"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#7966A9] text-white hover:bg-[#675596] disabled:opacity-50"
            aria-label="Send message to Buddy"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {UNIVERSE_LOCATIONS.filter((l) => l.id !== 'ai-assistant')
              .slice(0, 3)
              .map((loc) => (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => focusLocation(loc)}
                  className="rounded-lg border border-[#294635]/12 bg-white px-2.5 py-1 text-[11px] font-medium text-[#294635] hover:bg-[#EEE9DD]"
                >
                  Open {loc.title}
                </button>
              ))}
          </div>
          <button
            type="button"
            onClick={() => {
              closePopup();
              navigate('/assistant');
            }}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#294635] hover:underline"
          >
            Full AI Assistant <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </GlassModal>
  );
}

function TaskDetailPanel({ task }) {
  const { tasks, updateTask, toggleTask, deleteTask, notify } = useCampus();
  const { closePopup } = usePopup();

  const liveTask = tasks.find((t) => t.id === task?.id) || task;
  const [title, setTitle] = useState(liveTask?.title || '');
  const [description, setDescription] = useState(liveTask?.description || '');
  const [priority, setPriority] = useState(liveTask?.priority || 'Medium');
  const [category, setCategory] = useState(liveTask?.category || 'Study');
  const [dueDate, setDueDate] = useState(liveTask?.dueDate || '');

  if (!liveTask) return null;

  const handleSave = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    updateTask(liveTask.id, {
      title: title.trim(),
      description: description.trim(),
      priority,
      category: category.trim() || 'Study',
      dueDate,
    });
    notify('Task updated.');
    closePopup();
  };

  return (
    <GlassModal
      title="Task Details"
      subtitle={`Status: ${liveTask.completed ? 'Completed' : 'Pending'}`}
      icon={CheckCircle2}
    >
      <form onSubmit={handleSave} className="space-y-4">
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C6B61]">
            Title
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[#294635]/15 bg-white px-3.5 py-2 text-sm outline-none focus:border-[#294635]"
            required
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C6B61]">
            Description
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add study notes or deliverables..."
            className="mt-1 w-full rounded-xl border border-[#294635]/15 bg-white px-3.5 py-2 text-sm outline-none focus:border-[#294635]"
          />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C6B61]">
              Priority
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#294635]/15 bg-white px-2.5 py-2 text-xs outline-none"
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C6B61]">
              Due Date
            </label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#294635]/15 bg-white px-2.5 py-2 text-xs outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C6B61]">
              Category
            </label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#294635]/15 bg-white px-2.5 py-2 text-xs outline-none"
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
          <button
            type="button"
            onClick={() => {
              deleteTask(liveTask.id);
              notify('Task deleted.', 'info');
              closePopup();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
          >
            <Trash2 className="h-3.5 w-3.5" /> Delete
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => toggleTask(liveTask.id)}
              className="rounded-xl border border-[#294635]/15 bg-white px-3.5 py-2 text-xs font-semibold text-[#294635] hover:bg-[#EEE9DD]"
            >
              {liveTask.completed ? 'Mark Pending' : 'Mark Complete'}
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#294635] px-4 py-2 text-xs font-semibold text-[#F7F5EF] hover:bg-[#1f3628]"
            >
              Save Changes
            </button>
          </div>
        </div>
      </form>
    </GlassModal>
  );
}

function GoalDetailPanel({ goal }) {
  const { goals, updateGoalProgress, toggleGoalComplete, deleteGoal, notify } = useCampus();
  const { closePopup } = usePopup();

  const liveGoal = goals.find((g) => g.id === goal?.id) || goal;
  if (!liveGoal) return null;

  const pct =
    liveGoal.target > 0
      ? Math.min(100, Math.round((liveGoal.current / liveGoal.target) * 100))
      : 0;

  return (
    <GlassModal
      title={liveGoal.title}
      subtitle={`${liveGoal.current} of ${liveGoal.target} ${liveGoal.unit}`}
      icon={Target}
      maxWidth="max-w-md"
    >
      <div className="flex flex-col items-center space-y-5">
        <ProgressRing
          percentage={pct}
          size={120}
          strokeWidth={10}
          color="#294635"
          label={`${pct}%`}
          sublabel={`${liveGoal.current}/${liveGoal.target}`}
        />

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => updateGoalProgress(liveGoal.id, -1)}
            disabled={liveGoal.current <= 0}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#294635]/15 bg-white text-[#294635] hover:bg-[#EEE9DD] disabled:opacity-40"
            aria-label="Decrease goal progress"
          >
            <Minus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => updateGoalProgress(liveGoal.id, 1)}
            disabled={liveGoal.current >= liveGoal.target}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#294635]/15 bg-white text-[#294635] hover:bg-[#EEE9DD] disabled:opacity-40"
            aria-label="Increase goal progress"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => toggleGoalComplete(liveGoal.id)}
            className="rounded-xl bg-[#294635] px-4 py-2.5 text-xs font-semibold text-[#F7F5EF] hover:bg-[#1f3628]"
          >
            {liveGoal.completed ? 'Reopen Goal' : 'Mark Complete'}
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            deleteGoal(liveGoal.id);
            notify('Goal deleted.', 'info');
            closePopup();
          }}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:underline"
        >
          <Trash2 className="h-3.5 w-3.5" /> Delete Goal
        </button>
      </div>
    </GlassModal>
  );
}

function FocusTimerPanel() {
  const { focusSessions } = useCampus();

  return (
    <GlassModal
      title="Focus Room Workspace"
      subtitle="Stay in flow with structured Pomodoro sprints"
      icon={Clock}
      maxWidth="max-w-md"
    >
      <div className="space-y-4">
        <DashboardFocusWidget />
        {focusSessions.length > 0 && (
          <div className="rounded-2xl border border-[#294635]/10 bg-white/80 p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#5C6B61]">
              Recent Sessions
            </p>
            <div className="mt-2 space-y-1.5 max-h-28 overflow-y-auto">
              {focusSessions.slice(0, 4).map((s) => (
                <div key={s.id} className="flex items-center justify-between text-xs">
                  <span className="truncate text-[#1F2A24]">{s.label}</span>
                  <span className="shrink-0 font-semibold text-[#294635]">
                    {s.durationMinutes}m
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </GlassModal>
  );
}

function AnalyticsPanel() {
  const navigate = useNavigate();
  const { taskStats, focusStats, goalStats, weeklyProductivity } = useCampus();
  const { closePopup } = usePopup();

  const completionRate =
    taskStats.total > 0 ? Math.round((taskStats.completed / taskStats.total) * 100) : 0;

  return (
    <GlassModal
      title="Productivity Statistics"
      subtitle="Computed from your real stored tasks, goals, and focus sessions"
      icon={BarChart2}
      maxWidth="max-w-lg"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-2xl bg-white p-3.5 text-center border border-[#294635]/10">
            <p className="text-[11px] font-semibold text-[#66756B]">Task Rate</p>
            <p className="mt-1 text-xl font-bold text-[#294635]">{completionRate}%</p>
          </div>
          <div className="rounded-2xl bg-white p-3.5 text-center border border-[#294635]/10">
            <p className="text-[11px] font-semibold text-[#66756B]">Focus Time</p>
            <p className="mt-1 text-xl font-bold text-[#7966A9]">{focusStats.totalMinutes}m</p>
          </div>
          <div className="rounded-2xl bg-white p-3.5 text-center border border-[#294635]/10">
            <p className="text-[11px] font-semibold text-[#66756B]">Goals Avg</p>
            <p className="mt-1 text-xl font-bold text-[#547D5C]">{goalStats.averageCompletion}%</p>
          </div>
        </div>

        <div className="space-y-2 rounded-2xl bg-white/80 p-4 border border-[#294635]/10">
          <p className="text-xs font-semibold text-[#294635]">Last 7 Days Summary</p>
          {weeklyProductivity.map((d) => (
            <div key={d.iso} className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#4B5A51]">
                {d.label} ({d.fullLabel})
              </span>
              <span className="font-semibold text-[#1F2A24] tabular-nums">
                {d.tasksCompleted} tasks • {d.focusMinutes}m focus
              </span>
            </div>
          ))}
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => {
              closePopup();
              navigate('/analytics');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#294635] px-4 py-2 text-xs font-semibold text-[#F7F5EF]"
          >
            Open Full Analytics <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </GlassModal>
  );
}

function StudyPlannerPanel() {
  const { addMultipleTasks, notify } = useCampus();
  const { closePopup } = usePopup();

  const [goal, setGoal] = useState('');
  const [days, setDays] = useState(3);
  const [hours, setHours] = useState(2);
  const [level, setLevel] = useState('Beginner');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [plan, setPlan] = useState(null);

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!goal.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await generateStudyPlan({
        learning_goal: goal.trim(),
        days: Number(days),
        daily_hours: Number(hours),
        skill_level: level,
      });
      setPlan(res);
    } catch (err) {
      setError(err.message || 'Failed to generate study plan.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddToTasks = () => {
    if (!plan?.days?.length) return;
    const list = [];
    plan.days.forEach((d) => {
      d.activities.forEach((act) => {
        list.push({
          title: act,
          description: `${plan.goal} — ${d.title}`,
          priority: 'Medium',
          dueDate: getOffsetDateISO(d.day - 1),
          category: 'Study Plan',
        });
      });
    });
    addMultipleTasks(list);
    notify(`Added ${list.length} study activities to My Tasks.`);
    closePopup();
  };

  return (
    <GlassModal
      title="AI Study Planner Workspace"
      subtitle="Generate a day-by-day plan and sync to My Tasks"
      icon={CalendarDays}
      maxWidth="max-w-xl"
    >
      <div className="space-y-4">
        <form onSubmit={handleGenerate} className="space-y-3">
          <input
            type="text"
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            placeholder="Learning goal (e.g., Master React Hooks)"
            className="w-full rounded-xl border border-[#294635]/15 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#294635]"
            required
          />
          <div className="grid grid-cols-3 gap-2.5">
            <input
              type="number"
              min={1}
              max={30}
              value={days}
              onChange={(e) => setDays(e.target.value)}
              aria-label="Days"
              className="rounded-xl border border-[#294635]/15 bg-white px-3 py-2 text-xs outline-none"
            />
            <input
              type="number"
              min={0.5}
              max={12}
              step={0.5}
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              aria-label="Daily hours"
              className="rounded-xl border border-[#294635]/15 bg-white px-3 py-2 text-xs outline-none"
            />
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="rounded-xl border border-[#294635]/15 bg-white px-2.5 py-2 text-xs outline-none"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>
          {error && (
            <div className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>
          )}
          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#294635] px-4 py-2.5 text-xs font-semibold text-[#F7F5EF] hover:bg-[#1f3628] disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {loading ? 'Generating Plan...' : 'Generate Plan'}
          </button>
        </form>

        {plan && (
          <div className="space-y-3 rounded-2xl border border-[#294635]/10 bg-white/85 p-4">
            <p className="text-xs text-[#5C6B61]">{plan.summary}</p>
            <div className="max-h-48 space-y-2 overflow-y-auto">
              {plan.days.map((d) => (
                <div key={d.day} className="rounded-xl bg-[#F7F5EF] p-3 text-xs">
                  <p className="font-semibold text-[#294635]">{d.title}</p>
                  <p className="mt-1 text-[#5C6B61]">{d.activities.join(' • ')}</p>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={handleAddToTasks}
              className="w-full rounded-xl bg-[#547D5C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#46694d]"
            >
              Add Entire Plan to My Tasks
            </button>
          </div>
        )}
      </div>
    </GlassModal>
  );
}

function TasksWorkspacePanel() {
  const navigate = useNavigate();
  const { tasks, addTask, toggleTask, deleteTask, notify } = useCampus();
  const { closePopup, openPopup } = usePopup();
  const [quickTitle, setQuickTitle] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [filter, setFilter] = useState('all');

  const handleAdd = (e) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    addTask({
      title: quickTitle,
      priority,
      dueDate: getTodayISO(),
      category: 'Study',
    });
    setQuickTitle('');
    notify('Task added.');
  };

  const visibleTasks = tasks.filter((t) => {
    if (filter === 'pending') return !t.completed;
    if (filter === 'completed') return t.completed;
    return true;
  });

  return (
    <GlassModal
      title="Task Manager Workspace"
      subtitle={`${tasks.filter((t) => !t.completed).length} pending • ${tasks.length} total`}
      icon={ListTodo}
      maxWidth="max-w-lg"
    >
      <div className="space-y-4">
        <form onSubmit={handleAdd} className="flex gap-2">
          <input
            type="text"
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
            placeholder="Quick-add a task..."
            className="flex-1 rounded-xl border border-[#294635]/15 bg-white px-3.5 py-2 text-sm outline-none focus:border-[#294635]"
          />
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            aria-label="Priority"
            className="rounded-xl border border-[#294635]/15 bg-white px-2.5 py-2 text-xs outline-none"
          >
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
          </select>
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-xl bg-[#294635] px-4 py-2 text-xs font-semibold text-[#F7F5EF] hover:bg-[#1f3628]"
          >
            <Plus className="h-3.5 w-3.5" /> Add
          </button>
        </form>

        <div className="inline-flex rounded-xl bg-[#EEE9DD]/75 p-1">
          {['all', 'pending', 'completed'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-lg px-3 py-1 text-[11px] font-semibold capitalize transition ${
                filter === tab ? 'bg-[#294635] text-[#F7F5EF]' : 'text-[#4B5A51]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="max-h-56 space-y-2 overflow-y-auto">
          {visibleTasks.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#66756B]">
              No matching tasks yet.
            </p>
          ) : (
            visibleTasks.slice(0, 10).map((task) => (
              <div
                key={task.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-[#294635]/10 bg-white/85 px-3.5 py-2.5"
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
                      <Circle className="h-4 w-4 text-[#8A978E]" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => openPopup('task', task)}
                    className="truncate text-left text-xs font-medium text-[#1F2A24] hover:underline"
                  >
                    <span className={task.completed ? 'line-through text-[#8A978E]' : ''}>
                      {task.title}
                    </span>
                  </button>
                </div>
                <span className="shrink-0 rounded-full bg-[#EEE9DD] px-2 py-0.5 text-[10px] font-semibold text-[#294635]">
                  {task.priority}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    deleteTask(task.id);
                    notify('Task deleted.', 'info');
                  }}
                  className="rounded-lg p-1 text-[#8A978E] hover:bg-red-50 hover:text-red-600"
                  aria-label={`Delete ${task.title}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => {
              closePopup();
              navigate('/tasks');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#294635] px-4 py-2 text-xs font-semibold text-[#F7F5EF]"
          >
            Open Full Task Manager <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </GlassModal>
  );
}

function ProfileAchievementsPanel() {
  const navigate = useNavigate();
  const {
    preferences,
    taskStats,
    focusStats,
    achievements,
    startOnboarding,
  } = useCampus();
  const { closePopup } = usePopup();

  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const initials = (preferences.studentName || 'S')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <GlassModal
      title="Student Profile & Milestones"
      subtitle={`${unlockedCount} of ${achievements.length} achievements unlocked`}
      icon={User}
      maxWidth="max-w-xl"
    >
      <div className="space-y-5">
        {/* Profile Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#294635]/10 bg-white/85 p-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-[#294635] to-[#547D5C] text-base font-bold text-[#F7F5EF] shadow-sm">
              {preferences.avatarDataUrl ? (
                <img
                  src={preferences.avatarDataUrl}
                  alt={preferences.studentName}
                  className="h-full w-full object-cover"
                />
              ) : (
                initials
              )}
            </div>
            <div>
              <h3 className="text-base font-bold text-[#1F2A24]">
                {preferences.studentName || 'Student'}
              </h3>
              <p className="text-xs text-[#5C6B61]">
                {preferences.university || 'CampusAI Learner'}
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-[#7966A9] capitalize">
                Greeting style: {preferences.greetingStyle || 'encouraging'}
              </p>
            </div>
          </div>

          <img
            src="/assets/3d/trophy-achievement.webp"
            alt="3D Achievement Trophy"
            className="h-14 w-auto object-contain animate-campus-float-slow"
          />
        </div>

        {/* Real Activity Summary */}
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-2xl bg-white/85 p-3 text-center border border-[#294635]/10">
            <p className="text-[11px] font-semibold text-[#66756B]">Completed</p>
            <p className="mt-1 text-xl font-bold text-[#294635]">{taskStats.completed}</p>
          </div>
          <div className="rounded-2xl bg-white/85 p-3 text-center border border-[#294635]/10">
            <p className="text-[11px] font-semibold text-[#66756B]">Focus Time</p>
            <p className="mt-1 text-xl font-bold text-[#7966A9]">{focusStats.totalMinutes}m</p>
          </div>
          <div className="rounded-2xl bg-white/85 p-3 text-center border border-[#294635]/10">
            <p className="text-[11px] font-semibold text-[#66756B]">Daily Progress</p>
            <p className="mt-1 text-xl font-bold text-[#547D5C]">{taskStats.dailyProgress}%</p>
          </div>
        </div>

        {/* Achievements List */}
        <div className="space-y-2.5">
          <p className="text-xs font-bold uppercase tracking-wider text-[#294635]">
            Achievements (Real Activity)
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 max-h-56 overflow-y-auto pr-1">
            {achievements.map((ach) => (
              <div
                key={ach.id}
                className={`rounded-2xl border p-3 transition ${
                  ach.unlocked
                    ? 'border-[#547D5C]/40 bg-gradient-to-br from-white to-[#DCE9DC]/45 shadow-xs'
                    : 'border-[#294635]/10 bg-white/65 opacity-85'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Award
                      className={`h-4 w-4 shrink-0 ${
                        ach.unlocked ? 'text-[#294635]' : 'text-[#8A978E]'
                      }`}
                    />
                    <span className="text-xs font-bold text-[#1F2A24]">{ach.title}</span>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      ach.unlocked
                        ? 'bg-[#294635] text-[#F7F5EF]'
                        : 'bg-[#EEE9DD] text-[#5C6B61]'
                    }`}
                  >
                    {ach.unlocked ? 'Unlocked' : `${ach.current}/${ach.target}`}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#5C6B61]">{ach.description}</p>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#EEE9DD]">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      ach.unlocked ? 'bg-[#294635]' : 'bg-[#7966A9]'
                    }`}
                    style={{ width: `${ach.progressPct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              closePopup();
              startOnboarding();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#7966A9]/25 bg-[#E8E3F5]/65 px-3.5 py-2 text-xs font-semibold text-[#4A3B73] hover:bg-[#E8E3F5]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Replay Onboarding
          </button>
          <button
            type="button"
            onClick={() => {
              closePopup();
              navigate('/settings');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#294635] px-4 py-2 text-xs font-semibold text-[#F7F5EF] hover:bg-[#1f3628]"
          >
            <Settings className="h-3.5 w-3.5" />
            Edit Preferences
          </button>
        </div>
      </div>
    </GlassModal>
  );
}

export function GlobalPopupHost() {
  const { activePopup } = usePopup();
  if (!activePopup) return null;

  switch (activePopup.type) {
    case 'object3d':
      return <Object3DPanel meta={activePopup.payload} />;
    case 'buddy':
      return <BuddyChatPanel />;
    case 'task':
      return <TaskDetailPanel task={activePopup.payload} />;
    case 'tasks':
      return <TasksWorkspacePanel />;
    case 'goal':
      return <GoalDetailPanel goal={activePopup.payload} />;
    case 'focus':
      return <FocusTimerPanel />;
    case 'analytics':
      return <AnalyticsPanel />;
    case 'planner':
      return <StudyPlannerPanel />;
    case 'profile':
      return <ProfileAchievementsPanel />;
    default:
      return null;
  }
}
