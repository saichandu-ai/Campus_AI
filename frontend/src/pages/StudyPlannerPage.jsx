import { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  Plus,
  Sparkles,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { generateStudyPlan } from '../services/api';
import { getOffsetDateISO } from '../utils/dateUtils';
import { EmptyState } from '../components/EmptyState';
import { FloatingAsset } from '../components/FloatingAsset';

export function StudyPlannerPage() {
  const { addTask, addMultipleTasks, backendHealth, notify } = useCampus();

  const [form, setForm] = useState({
    learning_goal: '',
    days: 5,
    daily_hours: 2,
    skill_level: 'Beginner',
    additional_instructions: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [plan, setPlan] = useState(null);
  const [addedKeys, setAddedKeys] = useState(new Set());

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.learning_goal.trim()) {
      setError('Please enter a learning goal.');
      return;
    }

    setLoading(true);
    setError('');
    setAddedKeys(new Set());

    try {
      const result = await generateStudyPlan({
        learning_goal: form.learning_goal.trim(),
        days: Number(form.days),
        daily_hours: Number(form.daily_hours),
        skill_level: form.skill_level,
        additional_instructions: form.additional_instructions.trim(),
      });
      setPlan(result);
    } catch (err) {
      setError(err.message || 'Failed to generate study plan.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddActivity = (dayItem, activityText, idx) => {
    const key = `${dayItem.day}_${idx}`;
    if (addedKeys.has(key)) return;

    addTask({
      title: activityText,
      description: `${plan.goal} — ${dayItem.title}`,
      priority: 'Medium',
      dueDate: getOffsetDateISO(dayItem.day - 1),
      category: 'Study Plan',
    });

    setAddedKeys((prev) => new Set(prev).add(key));
    notify('Activity added to My Tasks.');
  };

  const handleAddEntirePlan = () => {
    if (!plan?.days?.length) return;

    const tasksToCreate = [];
    const nextAdded = new Set(addedKeys);

    plan.days.forEach((dayItem) => {
      dayItem.activities.forEach((activityText, idx) => {
        const key = `${dayItem.day}_${idx}`;
        if (!nextAdded.has(key)) {
          tasksToCreate.push({
            title: activityText,
            description: `${plan.goal} — ${dayItem.title}`,
            priority: 'Medium',
            dueDate: getOffsetDateISO(dayItem.day - 1),
            category: 'Study Plan',
          });
          nextAdded.add(key);
        }
      });
    });

    if (tasksToCreate.length === 0) {
      notify('All activities from this plan are already in My Tasks.', 'info');
      return;
    }

    addMultipleTasks(tasksToCreate);
    setAddedKeys(nextAdded);
    notify(`Added ${tasksToCreate.length} study activities to My Tasks.`);
  };

  return (
    <div className="space-y-6 animate-campus-enter">
      {/* Input Form */}
      <div className="campus-card rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#344E41]/10 pb-4">
          <div className="flex items-center gap-4">
            <FloatingAsset
              src="/assets/3d/study-objects.webp"
              alt="3D Study Objects"
              className="hidden sm:inline-flex h-14 w-20 shrink-0"
              floatSlow
            />
            <div>
              <h2 className="text-lg font-semibold text-[#1F2A24]">AI Study Planner</h2>
              <p className="text-xs text-[#66756B]">
                Generate a personalized day-by-day study roadmap powered by FastAPI & Gemini.
              </p>
            </div>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              backendHealth.loading
                ? 'bg-[#EEE9DD] text-[#5C6B61]'
                : !backendHealth.online
                  ? 'bg-red-100 text-red-800'
                  : backendHealth.mode === 'live'
                    ? 'bg-[#A3B18A]/30 text-[#344E41]'
                    : 'bg-[#E8E3F5] text-[#5B4B8A]'
            }`}
          >
            {backendHealth.loading
              ? 'Connecting...'
              : !backendHealth.online
                ? 'Backend Offline'
                : backendHealth.mode === 'live'
                  ? 'Gemini Live Connected'
                  : 'Demo Mode Ready'}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C6B61]">
                Learning Goal *
              </label>
              <input
                type="text"
                value={form.learning_goal}
                onChange={(e) => setForm((f) => ({ ...f, learning_goal: e.target.value }))}
                placeholder="e.g., Master Python FastAPI & REST APIs"
                className="mt-1.5 w-full rounded-xl border border-[#344E41]/15 bg-[#F7F5EF]/60 px-3.5 py-2.5 text-sm outline-none focus:border-[#344E41] focus:bg-white"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C6B61]">
                Available Days (1–30)
              </label>
              <input
                type="number"
                min={1}
                max={30}
                value={form.days}
                onChange={(e) => setForm((f) => ({ ...f, days: e.target.value }))}
                className="mt-1.5 w-full rounded-xl border border-[#344E41]/15 bg-[#F7F5EF]/60 px-3.5 py-2.5 text-sm outline-none focus:border-[#344E41] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C6B61]">
                Daily Study Hours
              </label>
              <input
                type="number"
                min={0.5}
                max={16}
                step={0.5}
                value={form.daily_hours}
                onChange={(e) => setForm((f) => ({ ...f, daily_hours: e.target.value }))}
                className="mt-1.5 w-full rounded-xl border border-[#344E41]/15 bg-[#F7F5EF]/60 px-3.5 py-2.5 text-sm outline-none focus:border-[#344E41] focus:bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C6B61]">
                Current Skill Level
              </label>
              <select
                value={form.skill_level}
                onChange={(e) => setForm((f) => ({ ...f, skill_level: e.target.value }))}
                className="mt-1.5 w-full rounded-xl border border-[#344E41]/15 bg-[#F7F5EF]/60 px-3.5 py-2.5 text-sm outline-none focus:border-[#344E41] focus:bg-white"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C6B61]">
                Additional Instructions (Optional)
              </label>
              <input
                type="text"
                value={form.additional_instructions}
                onChange={(e) =>
                  setForm((f) => ({ ...f, additional_instructions: e.target.value }))
                }
                placeholder="e.g., Focus on hands-on mini projects and spaced repetition"
                className="mt-1.5 w-full rounded-xl border border-[#344E41]/15 bg-[#F7F5EF]/60 px-3.5 py-2.5 text-sm outline-none focus:border-[#344E41] focus:bg-white"
              />
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-[#344E41] px-6 py-2.5 text-sm font-semibold text-[#F7F5EF] shadow-sm hover:bg-[#2a3f34] disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Generating Plan...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Generate Study Plan
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Results */}
      {loading && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {[1, 2].map((n) => (
            <div key={n} className="campus-card rounded-2xl p-6 space-y-4">
              <div className="campus-skeleton h-5 w-24 rounded-lg" />
              <div className="campus-skeleton h-6 w-3/4 rounded-lg" />
              <div className="campus-skeleton h-20 w-full rounded-xl" />
              <div className="campus-skeleton h-12 w-full rounded-xl" />
            </div>
          ))}
        </div>
      )}

      {!plan && !loading && (
        <EmptyState
          icon={BookOpen}
          title="Ready to map out your learning"
          description="Enter your goal, available days, and daily study time above to receive a structured day-by-day study plan."
        />
      )}

      {plan && (
        <div className="space-y-4">
          {plan.notice && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-[#7A68A6]/30 bg-[#E8E3F5]/75 px-4 py-3 text-xs text-[#3E3163]">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{plan.notice}</span>
            </div>
          )}

          <div className="campus-card flex flex-col gap-4 rounded-2xl p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-base font-semibold text-[#1F2A24]">{plan.goal}</h3>
              <p className="mt-1 text-xs text-[#5C6B61]">{plan.summary}</p>
            </div>
            <button
              type="button"
              onClick={handleAddEntirePlan}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#344E41] px-4 py-2.5 text-xs font-semibold text-[#F7F5EF] hover:bg-[#2a3f34]"
            >
              <CalendarPlus className="h-4 w-4" />
              Add Entire Plan to My Tasks
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {plan.days.map((dayItem) => (
              <div key={dayItem.day} className="campus-card rounded-2xl p-5 flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3 border-b border-[#344E41]/10 pb-3">
                    <div>
                      <span className="inline-block rounded-lg bg-[#EEE9DD] px-2.5 py-0.5 text-[11px] font-bold text-[#344E41]">
                        Day {dayItem.day}
                      </span>
                      <h4 className="mt-1.5 text-base font-semibold text-[#1F2A24]">
                        {dayItem.title}
                      </h4>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#F7F5EF] px-2.5 py-1 text-xs font-medium text-[#5C6B61]">
                      <Clock className="h-3.5 w-3.5" />
                      {dayItem.estimated_duration}
                    </span>
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#66756B]">
                      Learning Objectives
                    </p>
                    <ul className="mt-1.5 space-y-1 text-xs text-[#344E41]">
                      {dayItem.objectives.map((obj, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#A3B18A]" />
                          <span>{obj}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#66756B]">
                      Activities
                    </p>
                    <div className="mt-1.5 space-y-2">
                      {dayItem.activities.map((act, idx) => {
                        const isAdded = addedKeys.has(`${dayItem.day}_${idx}`);
                        return (
                          <div
                            key={idx}
                            className="flex items-center justify-between gap-2 rounded-xl bg-[#F7F5EF]/80 px-3 py-2 text-xs"
                          >
                            <span className="text-[#1F2A24]">{act}</span>
                            <button
                              type="button"
                              onClick={() => handleAddActivity(dayItem, act, idx)}
                              disabled={isAdded}
                              className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                                isAdded
                                  ? 'bg-[#A3B18A]/30 text-[#344E41]'
                                  : 'bg-white border border-[#344E41]/15 text-[#344E41] hover:bg-[#EEE9DD]'
                              }`}
                            >
                              {isAdded ? (
                                <>
                                  <CheckCircle2 className="h-3 w-3" /> Added
                                </>
                              ) : (
                                <>
                                  <Plus className="h-3 w-3" /> Add Task
                                </>
                              )}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#66756B]">
                      Practice Suggestions
                    </p>
                    <ul className="mt-1.5 space-y-1 text-xs text-[#4B5A51]">
                      {dayItem.practice_suggestions.map((item, i) => (
                        <li key={i}>• {item}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-4 rounded-xl bg-[#E8E3F5]/55 px-3.5 py-2.5 text-xs text-[#3E3163]">
                  <span className="font-semibold">Revision: </span>
                  {dayItem.revision_recommendations}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
