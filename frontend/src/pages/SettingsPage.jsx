import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Compass,
  Database,
  RefreshCw,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';

export function SettingsPage() {
  const navigate = useNavigate();
  const {
    preferences,
    updatePreferences,
    backendHealth,
    refreshHealth,
    loadSampleData,
    clearAllData,
    startOnboarding,
    notify,
  } = useCampus();

  const [form, setForm] = useState({
    studentName: preferences.studentName || '',
    university: preferences.university || '',
    avatarDataUrl: preferences.avatarDataUrl || '',
    greetingStyle: preferences.greetingStyle || 'encouraging',
    startingWorkspace: preferences.startingWorkspace || '/',
    accentTheme: preferences.accentTheme || 'forest',
    animationIntensity: preferences.animationIntensity || 'medium',
    reducedMotion: Boolean(preferences.reducedMotion),
    dailyStudyTargetHours: preferences.dailyStudyTargetHours || 3,
    soundAlerts: preferences.soundAlerts ?? true,
    notificationCategories: {
      pendingTasks: preferences.notificationCategories?.pendingTasks ?? true,
      upcomingDeadlines: preferences.notificationCategories?.upcomingDeadlines ?? true,
      focusReminders: preferences.notificationCategories?.focusReminders ?? true,
      goalReminders: preferences.notificationCategories?.goalReminders ?? true,
      completions: preferences.notificationCategories?.completions ?? true,
    },
  });

  const handleAvatarUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 350 * 1024) {
      notify('Please choose an image under 350 KB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setForm((f) => ({ ...f, avatarDataUrl: String(reader.result || '') }));
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e) => {
    e.preventDefault();
    updatePreferences({
      studentName: form.studentName.trim() || 'Student',
      university: form.university.trim(),
      avatarDataUrl: form.avatarDataUrl,
      greetingStyle: form.greetingStyle,
      startingWorkspace: form.startingWorkspace,
      accentTheme: form.accentTheme,
      animationIntensity: form.animationIntensity,
      reducedMotion: form.reducedMotion,
      dailyStudyTargetHours: Number(form.dailyStudyTargetHours) || 3,
      soundAlerts: Boolean(form.soundAlerts),
      notificationCategories: form.notificationCategories,
    });
    notify('Personalization & accessibility preferences saved.');
  };

  const toggleNotifCat = (key) => {
    setForm((f) => ({
      ...f,
      notificationCategories: {
        ...f.notificationCategories,
        [key]: !f.notificationCategories[key],
      },
    }));
  };

  return (
    <div className="max-w-4xl space-y-6 animate-campus-enter">
      {/* Profile & Personalization */}
      <form onSubmit={handleSave} className="campus-card rounded-3xl p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#294635]/10 pb-4">
          <div>
            <h2 className="text-base font-semibold text-[#1F2A24]">
              Student Profile & Personalization
            </h2>
            <p className="text-xs text-[#66756B]">
              Persisted locally in your browser via LocalStorage.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              navigate('/');
              startOnboarding();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#7966A9]/25 bg-[#E8E3F5]/65 px-3.5 py-2 text-xs font-semibold text-[#4A3B73] hover:bg-[#E8E3F5]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Replay Onboarding Tour
          </button>
        </div>

        {/* Avatar + Name + Program */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="flex items-center gap-3">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#294635] text-sm font-bold text-[#F7F5EF]">
              {form.avatarDataUrl ? (
                <img
                  src={form.avatarDataUrl}
                  alt="Profile preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                (form.studentName || 'A').slice(0, 2).toUpperCase()
              )}
            </div>
            <div className="space-y-1">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#294635]/15 bg-white px-3 py-1.5 text-xs font-semibold text-[#294635] hover:bg-[#EEE9DD]">
                <Upload className="h-3.5 w-3.5" />
                Upload Photo
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="sr-only"
                />
              </label>
              {form.avatarDataUrl && (
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, avatarDataUrl: '' }))}
                  className="block text-[11px] text-red-600 hover:underline"
                >
                  Remove photo
                </button>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C6B61]">
              Display Name
            </label>
            <input
              type="text"
              value={form.studentName}
              onChange={(e) => setForm((f) => ({ ...f, studentName: e.target.value }))}
              className="mt-1.5 w-full rounded-xl border border-[#294635]/15 bg-white/90 px-3.5 py-2.5 text-sm outline-none focus:border-[#294635]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C6B61]">
              Program / Major
            </label>
            <input
              type="text"
              value={form.university}
              onChange={(e) => setForm((f) => ({ ...f, university: e.target.value }))}
              className="mt-1.5 w-full rounded-xl border border-[#294635]/15 bg-white/90 px-3.5 py-2.5 text-sm outline-none focus:border-[#294635]"
            />
          </div>
        </div>

        {/* Greeting Style, Starting Workspace, Theme */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C6B61]">
              Preferred Greeting Style
            </label>
            <select
              value={form.greetingStyle}
              onChange={(e) => setForm((f) => ({ ...f, greetingStyle: e.target.value }))}
              className="mt-1.5 w-full rounded-xl border border-[#294635]/15 bg-white/90 px-3 py-2.5 text-sm outline-none focus:border-[#294635]"
            >
              <option value="encouraging">Encouraging & Warm</option>
              <option value="concise">Concise & Action-First</option>
              <option value="academic">Academic & Reflective</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C6B61]">
              <span className="inline-flex items-center gap-1">
                <Compass className="h-3.5 w-3.5" /> Starting Workspace
              </span>
            </label>
            <select
              value={form.startingWorkspace}
              onChange={(e) => setForm((f) => ({ ...f, startingWorkspace: e.target.value }))}
              className="mt-1.5 w-full rounded-xl border border-[#294635]/15 bg-white/90 px-3 py-2.5 text-sm outline-none focus:border-[#294635]"
            >
              <option value="/">Dashboard</option>
              <option value="/tasks">My Tasks</option>
              <option value="/planner">AI Study Planner</option>
              <option value="/goals">Daily Goals</option>
              <option value="/focus">Focus Room</option>
              <option value="/analytics">Analytics</option>
              <option value="/assistant">AI Assistant</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C6B61]">
              CampusAI Accent Theme
            </label>
            <select
              value={form.accentTheme}
              onChange={(e) => setForm((f) => ({ ...f, accentTheme: e.target.value }))}
              className="mt-1.5 w-full rounded-xl border border-[#294635]/15 bg-white/90 px-3 py-2.5 text-sm outline-none focus:border-[#294635]"
            >
              <option value="forest">Deep Forest (#294635)</option>
              <option value="sage">Calm Sage (#547D5C)</option>
              <option value="lavender">Soft Lavender (#7966A9)</option>
            </select>
          </div>
        </div>

        {/* Accessibility & Motion */}
        <div className="rounded-2xl border border-[#294635]/10 bg-[#F7F5EF]/80 p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#294635]">
            <Sparkles className="h-3.5 w-3.5 text-[#7966A9]" />
            Accessibility & Animation Intensity
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 items-center">
            <div>
              <label className="block text-xs font-medium text-[#5C6B61]">
                Animation Intensity
              </label>
              <div className="mt-1.5 inline-flex rounded-xl bg-[#EEE9DD] p-1">
                {['low', 'medium', 'high'].map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, animationIntensity: level }))}
                    className={`rounded-lg px-3.5 py-1 text-xs font-semibold capitalize transition ${
                      form.animationIntensity === level
                        ? 'bg-[#294635] text-[#F7F5EF]'
                        : 'text-[#4B5A51]'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2.5 text-xs font-medium text-[#1F2A24] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.reducedMotion}
                  onChange={(e) => setForm((f) => ({ ...f, reducedMotion: e.target.checked }))}
                  className="h-4 w-4 accent-[#294635]"
                />
                Reduced-motion mode (disables 3D canvas & floating motion)
              </label>

              <label className="flex items-center gap-2.5 text-xs font-medium text-[#1F2A24] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.soundAlerts}
                  onChange={(e) => setForm((f) => ({ ...f, soundAlerts: e.target.checked }))}
                  className="h-4 w-4 accent-[#294635]"
                />
                Play gentle chime when Focus Room timer completes
              </label>
            </div>
          </div>
        </div>

        {/* Smart Notification Categories */}
        <div className="rounded-2xl border border-[#294635]/10 bg-[#F7F5EF]/80 p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#294635]">
            <Bell className="h-3.5 w-3.5 text-[#547D5C]" />
            Smart Notification Categories
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ['pendingTasks', 'Pending & Overdue Tasks'],
              ['upcomingDeadlines', 'Upcoming Deadlines'],
              ['focusReminders', 'Focus Session Reminders'],
              ['goalReminders', 'Study Goal Reminders'],
              ['completions', 'Completion Milestones'],
            ].map(([key, label]) => (
              <label
                key={key}
                className="flex items-center gap-2 rounded-xl bg-white/85 px-3 py-2 text-xs font-medium text-[#1F2A24] cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={form.notificationCategories[key]}
                  onChange={() => toggleNotifCat(key)}
                  className="h-4 w-4 accent-[#294635]"
                />
                {label}
              </label>
            ))}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-[#294635] px-5 py-2.5 text-sm font-semibold text-[#F7F5EF] shadow-sm hover:bg-[#1f3628]"
          >
            <Save className="h-4 w-4" />
            Save Preferences
          </button>
        </div>
      </form>

      {/* Backend Connectivity */}
      <div className="campus-card rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-[#1F2A24]">AI Backend Status</h3>
            <p className="mt-0.5 text-xs text-[#66756B]">
              FastAPI service • Model: <span className="font-mono">{backendHealth.model}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={refreshHealth}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#294635]/15 px-3.5 py-2 text-xs font-semibold text-[#294635] hover:bg-[#EEE9DD]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh Status
          </button>
        </div>

        <div className="mt-4 rounded-xl bg-[#F7F5EF] px-4 py-3 text-xs text-[#4B5A51]">
          Status:{' '}
          <span className="font-semibold text-[#1F2A24]">
            {!backendHealth.online
              ? 'Offline (Start the FastAPI backend on port 8000)'
              : backendHealth.mode === 'live'
                ? 'Online — Live Gemini AI active'
                : 'Online — Demo Mode (Set GEMINI_API_KEY in backend/.env for live Gemini)'}
          </span>
        </div>
      </div>

      {/* Data Management */}
      <div className="campus-card rounded-2xl p-6">
        <h3 className="text-base font-semibold text-[#1F2A24]">Workspace Data</h3>
        <p className="mt-0.5 text-xs text-[#66756B]">
          Load sample student data to explore charts or clear all stored tasks, goals, and focus history.
        </p>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={loadSampleData}
            className="inline-flex items-center gap-2 rounded-xl bg-[#547D5C]/20 px-4 py-2.5 text-xs font-semibold text-[#294635] hover:bg-[#547D5C]/30"
          >
            <Database className="h-4 w-4" />
            Load Sample Student Data
          </button>

          <button
            type="button"
            onClick={clearAllData}
            className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-700 hover:bg-red-100"
          >
            <Trash2 className="h-4 w-4" />
            Clear All Stored Data
          </button>
        </div>
      </div>
    </div>
  );
}
