export const STORAGE_KEYS = {
  TASKS: 'campusai_tasks_v1',
  GOALS: 'campusai_goals_v1',
  FOCUS_SESSIONS: 'campusai_focus_sessions_v1',
  PREFERENCES: 'campusai_preferences_v1',
  READ_NOTIFICATIONS: 'campusai_read_notifications_v1',
  ONBOARDING_DONE: 'campusai_onboarding_done_v1',
  LEARNING_HISTORY: 'campusai_learning_history_v1',
  DOCUMENTS: 'campusai_documents_v1',
  QUIZ_RESULTS: 'campusai_quiz_results_v1',
  NOTES: 'campusai_notes_v1',
  FLASHCARD_DECKS: 'campusai_flashcard_decks_v1',
  MINDMAPS: 'campusai_mindmaps_v1',
  STUDY_SESSIONS: 'campusai_study_sessions_v1',
  STUDY_MATERIALS: 'campusai_study_materials_v1',
  REVISION_LOGS: 'campusai_revision_logs_v1',
};

export const DEFAULT_PREFERENCES = {
  studentName: 'Alex',
  university: 'Computer Science • Year 2',
  avatarDataUrl: '',
  greetingStyle: 'encouraging', // 'encouraging' | 'concise' | 'academic'
  startingWorkspace: '/',
  accentTheme: 'forest', // 'forest' | 'sage' | 'lavender'
  animationIntensity: 'medium', // 'low' | 'medium' | 'high'
  reducedMotion: false,
  soundAlerts: true,
  dailyStudyTargetHours: 3,
  notificationCategories: {
    pendingTasks: true,
    upcomingDeadlines: true,
    focusReminders: true,
    goalReminders: true,
    completions: true,
  },
};

export function readStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function generateId(prefix = 'id') {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}
