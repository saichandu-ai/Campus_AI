import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { checkHealth } from '../services/api';
import { getBackendStatus } from '../utils/backendStatus';
import { DEFAULT_PREFERENCES, STORAGE_KEYS, generateId } from '../services/storage';
import { getOffsetDateISO, getTodayISO } from '../utils/dateUtils';
import {
  computeFocusStats,
  computeGoalStats,
  computeTaskStats,
  computeWeeklyProductivity,
} from '../utils/analyticsUtils';
import { computeAchievements } from '../utils/achievementUtils';
import { computeLearningRecommendations } from '../utils/recommendationUtils';
import { scheduleCardReview } from '../utils/spacedRepetition';

const CampusContext = createContext(null);

export function CampusProvider({ children }) {
  const [tasks, setTasks] = useLocalStorage(STORAGE_KEYS.TASKS, []);
  const [goals, setGoals] = useLocalStorage(STORAGE_KEYS.GOALS, []);
  const [focusSessions, setFocusSessions] = useLocalStorage(STORAGE_KEYS.FOCUS_SESSIONS, []);
  const [rawPreferences, setPreferences] = useLocalStorage(
    STORAGE_KEYS.PREFERENCES,
    DEFAULT_PREFERENCES
  );
  const [readNotificationIds, setReadNotificationIds] = useLocalStorage(
    STORAGE_KEYS.READ_NOTIFICATIONS,
    []
  );
  const [onboardingDone, setOnboardingDone] = useLocalStorage(
    STORAGE_KEYS.ONBOARDING_DONE,
    false
  );
  const [learningHistory, setLearningHistory] = useLocalStorage(
    STORAGE_KEYS.LEARNING_HISTORY,
    []
  );
  const [documents, setDocuments] = useLocalStorage(STORAGE_KEYS.DOCUMENTS, []);
  const [quizResults, setQuizResults] = useLocalStorage(STORAGE_KEYS.QUIZ_RESULTS, []);
  const [notes, setNotes] = useLocalStorage(STORAGE_KEYS.NOTES, []);
  const [flashcardDecks, setFlashcardDecks] = useLocalStorage(STORAGE_KEYS.FLASHCARD_DECKS, []);
  const [mindMaps, setMindMaps] = useLocalStorage(STORAGE_KEYS.MINDMAPS, []);
  const [studySessions, setStudySessions] = useLocalStorage(STORAGE_KEYS.STUDY_SESSIONS, []);
  const [studyMaterials, setStudyMaterials] = useLocalStorage(STORAGE_KEYS.STUDY_MATERIALS, []);
  const [revisionLogs, setRevisionLogs] = useLocalStorage(STORAGE_KEYS.REVISION_LOGS, []);
  const [showOnboarding, setShowOnboarding] = useState(() => !onboardingDone);

  const preferences = useMemo(
    () => ({
      ...DEFAULT_PREFERENCES,
      ...rawPreferences,
      notificationCategories: {
        ...DEFAULT_PREFERENCES.notificationCategories,
        ...(rawPreferences?.notificationCategories || {}),
      },
    }),
    [rawPreferences]
  );

  useEffect(() => {
    document.documentElement.dataset.reducedMotion = preferences.reducedMotion ? 'true' : 'false';
    document.documentElement.dataset.accentTheme = preferences.accentTheme || 'forest';
    document.documentElement.dataset.animationIntensity =
      preferences.animationIntensity || 'medium';
  }, [preferences.reducedMotion, preferences.accentTheme, preferences.animationIntensity]);

  const [globalSearch, setGlobalSearch] = useState('');
  const [toasts, setToasts] = useState([]);
  const [backendHealth, setBackendHealth] = useState({
    loading: true,
    online: false,
    mode: 'checking',
    model: 'gemini-2.5-flash',
  });

  const notify = useCallback((message, type = 'success') => {
    const id = generateId('toast');
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshHealth = useCallback(async () => {
    try {
      const data = await checkHealth();
      const resolvedMode =
        data?.mode === 'live' || data?.gemini_configured === true ? 'live' : 'demo';
      setBackendHealth({
        loading: false,
        online: true,
        mode: resolvedMode,
        model: data?.model || 'gemini-2.5-flash',
      });
      return true;
    } catch {
      setBackendHealth({
        loading: false,
        online: false,
        mode: 'offline',
        model: 'gemini-2.5-flash',
      });
      return false;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    let retryTimer = null;
    const retryDelays = [4000, 8000, 12000, 15000];

    const runCheck = async (attempt = 0) => {
      const ok = await refreshHealth();
      if (!ok && !cancelled && attempt < retryDelays.length) {
        retryTimer = setTimeout(() => {
          runCheck(attempt + 1);
        }, retryDelays[attempt]);
      }
    };

    runCheck();

    const handleOnline = () => {
      runCheck(0);
    };
    window.addEventListener('online', handleOnline);

    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
      window.removeEventListener('online', handleOnline);
    };
  }, [refreshHealth]);

  const addTask = useCallback((taskInput) => {
    const newTask = {
      id: generateId('task'),
      title: taskInput.title.trim(),
      description: (taskInput.description || '').trim(),
      priority: taskInput.priority || 'Medium',
      dueDate: taskInput.dueDate || getTodayISO(),
      category: (taskInput.category || 'Study').trim() || 'Study',
      completed: false,
      createdAt: new Date().toISOString(),
      completedAt: null,
    };
    setTasks((prev) => [newTask, ...prev]);
    return newTask;
  }, [setTasks]);

  const addMultipleTasks = useCallback((taskInputs) => {
    const created = taskInputs.map((item) => ({
      id: generateId('task'),
      title: item.title.trim(),
      description: (item.description || '').trim(),
      priority: item.priority || 'Medium',
      dueDate: item.dueDate || getTodayISO(),
      category: (item.category || 'Study Plan').trim() || 'Study Plan',
      completed: false,
      createdAt: new Date().toISOString(),
      completedAt: null,
    }));
    setTasks((prev) => [...created, ...prev]);
    return created;
  }, [setTasks]);

  const updateTask = useCallback((id, updates) => {
    setTasks((prev) =>
      prev.map((task) => (task.id === id ? { ...task, ...updates } : task))
    );
  }, [setTasks]);

  const toggleTask = useCallback((id) => {
    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== id) return task;
        const nextCompleted = !task.completed;
        return {
          ...task,
          completed: nextCompleted,
          completedAt: nextCompleted ? new Date().toISOString() : null,
        };
      })
    );
  }, [setTasks]);

  const deleteTask = useCallback((id) => {
    setTasks((prev) => prev.filter((task) => task.id !== id));
  }, [setTasks]);

  const addGoal = useCallback((goalInput) => {
    const target = Math.max(1, Number(goalInput.target) || 1);
    const newGoal = {
      id: generateId('goal'),
      title: goalInput.title.trim(),
      unit: (goalInput.unit || 'sessions').trim(),
      target,
      current: 0,
      completed: false,
      createdAt: new Date().toISOString(),
    };
    setGoals((prev) => [newGoal, ...prev]);
    return newGoal;
  }, [setGoals]);

  const updateGoalProgress = useCallback((id, deltaOrValue, isAbsolute = false) => {
    setGoals((prev) =>
      prev.map((goal) => {
        if (goal.id !== id) return goal;
        const nextCurrent = isAbsolute
          ? Math.max(0, Math.min(goal.target, Number(deltaOrValue) || 0))
          : Math.max(0, Math.min(goal.target, goal.current + deltaOrValue));
        return {
          ...goal,
          current: nextCurrent,
          completed: nextCurrent >= goal.target,
        };
      })
    );
  }, [setGoals]);

  const toggleGoalComplete = useCallback((id) => {
    setGoals((prev) =>
      prev.map((goal) => {
        if (goal.id !== id) return goal;
        const nextCompleted = !goal.completed;
        return {
          ...goal,
          completed: nextCompleted,
          current: nextCompleted ? goal.target : Math.min(goal.current, Math.max(0, goal.target - 1)),
        };
      })
    );
  }, [setGoals]);

  const deleteGoal = useCallback((id) => {
    setGoals((prev) => prev.filter((goal) => goal.id !== id));
  }, [setGoals]);

  const recordFocusSession = useCallback((sessionInput) => {
    const entry = {
      id: generateId('focus'),
      mode: sessionInput.mode || 'focus',
      durationMinutes: Number(sessionInput.durationMinutes) || 25,
      label: (sessionInput.label || 'Focus Session').trim(),
      completedAt: new Date().toISOString(),
    };
    setFocusSessions((prev) => [entry, ...prev]);
    return entry;
  }, [setFocusSessions]);

  const updatePreferences = useCallback((updates) => {
    setPreferences((prev) => ({ ...prev, ...updates }));
  }, [setPreferences]);

  const loadSampleData = useCallback(() => {
    const today = getTodayISO();
    const yesterday = getOffsetDateISO(-1);
    const twoDaysAgo = getOffsetDateISO(-2);
    const tomorrow = getOffsetDateISO(1);
    const nextWeek = getOffsetDateISO(3);

    setTasks([
      {
        id: generateId('task'),
        title: 'Review Data Structures: Trees & Graphs',
        description: 'Summarize BFS/DFS traversal patterns and time complexity.',
        priority: 'High',
        dueDate: today,
        category: 'Computer Science',
        completed: false,
        createdAt: new Date().toISOString(),
        completedAt: null,
      },
      {
        id: generateId('task'),
        title: 'Complete Linear Algebra Problem Set 4',
        description: 'Focus on eigenvalues and orthogonal projections.',
        priority: 'Medium',
        dueDate: today,
        category: 'Mathematics',
        completed: true,
        createdAt: new Date().toISOString(),
        completedAt: `${today}T09:30:00.000Z`,
      },
      {
        id: generateId('task'),
        title: 'Draft Ethics in AI Reading Reflection',
        description: '500-word synthesis of Chapter 3.',
        priority: 'Low',
        dueDate: tomorrow,
        category: 'Humanities',
        completed: false,
        createdAt: new Date().toISOString(),
        completedAt: null,
      },
      {
        id: generateId('task'),
        title: 'Build React Custom Hook Lab',
        description: 'Implement debounced search and local storage sync.',
        priority: 'High',
        dueDate: nextWeek,
        category: 'Web Dev',
        completed: false,
        createdAt: new Date().toISOString(),
        completedAt: null,
      },
      {
        id: generateId('task'),
        title: 'Python FastAPI Routing Quiz Prep',
        description: 'Practice Pydantic validation and status codes.',
        priority: 'Medium',
        dueDate: yesterday,
        category: 'Backend',
        completed: true,
        createdAt: new Date().toISOString(),
        completedAt: `${yesterday}T16:00:00.000Z`,
      },
    ]);

    setGoals([
      {
        id: generateId('goal'),
        title: 'Deep Focus Study Blocks',
        unit: 'sessions',
        target: 4,
        current: 2,
        completed: false,
        createdAt: new Date().toISOString(),
      },
      {
        id: generateId('goal'),
        title: 'Algorithm Practice Problems',
        unit: 'problems',
        target: 5,
        current: 5,
        completed: true,
        createdAt: new Date().toISOString(),
      },
      {
        id: generateId('goal'),
        title: 'Read Academic Papers / Notes',
        unit: 'pages',
        target: 20,
        current: 12,
        completed: false,
        createdAt: new Date().toISOString(),
      },
    ]);

    setFocusSessions([
      {
        id: generateId('focus'),
        mode: 'focus',
        durationMinutes: 25,
        label: 'Trees & Graphs Notes',
        completedAt: `${today}T08:45:00.000Z`,
      },
      {
        id: generateId('focus'),
        mode: 'focus',
        durationMinutes: 25,
        label: 'Linear Algebra Set 4',
        completedAt: `${yesterday}T14:20:00.000Z`,
      },
      {
        id: generateId('focus'),
        mode: 'focus',
        durationMinutes: 25,
        label: 'FastAPI Pydantic Practice',
        completedAt: `${twoDaysAgo}T11:10:00.000Z`,
      },
    ]);

    notify('Sample student data loaded into LocalStorage.', 'success');
  }, [setTasks, setGoals, setFocusSessions, notify]);

  const clearAllData = useCallback(() => {
    setTasks([]);
    setGoals([]);
    setFocusSessions([]);
    setLearningHistory([]);
    setDocuments([]);
    setQuizResults([]);
    setNotes([]);
    setFlashcardDecks([]);
    setMindMaps([]);
    setStudySessions([]);
    setStudyMaterials([]);
    setRevisionLogs([]);
    notify('All tasks, goals, focus history, and study records cleared.', 'info');
  }, [
    setTasks,
    setGoals,
    setFocusSessions,
    setLearningHistory,
    setDocuments,
    setQuizResults,
    setNotes,
    setFlashcardDecks,
    setMindMaps,
    setStudySessions,
    setStudyMaterials,
    setRevisionLogs,
    notify,
  ]);

  /* Stage 7: Notes Studio */
  const saveNote = useCallback(
    (noteInput) => {
      const now = new Date().toISOString();
      if (noteInput.id) {
        setNotes((prev) =>
          prev.map((n) => (n.id === noteInput.id ? { ...n, ...noteInput, updatedAt: now } : n))
        );
        return noteInput;
      }
      const created = {
        id: generateId('note'),
        title: (noteInput.title || 'Untitled Note').trim(),
        content: noteInput.content || '',
        folder: (noteInput.folder || 'General').trim(),
        category: (noteInput.category || 'Study').trim(),
        tags: noteInput.tags || [],
        pinned: Boolean(noteInput.pinned),
        markForRevision: Boolean(noteInput.markForRevision),
        updatedAt: now,
      };
      setNotes((prev) => [created, ...prev]);
      return created;
    },
    [setNotes]
  );

  const deleteNote = useCallback(
    (id) => {
      setNotes((prev) => prev.filter((n) => n.id !== id));
    },
    [setNotes]
  );

  /* Stage 7: Flashcard Lab */
  const saveFlashcardDeck = useCallback(
    (deckInput) => {
      const now = new Date().toISOString();
      if (deckInput.id) {
        setFlashcardDecks((prev) =>
          prev.map((d) => (d.id === deckInput.id ? { ...d, ...deckInput, updatedAt: now } : d))
        );
        return deckInput;
      }
      const created = {
        id: generateId('deck'),
        title: (deckInput.title || 'Study Deck').trim(),
        description: (deckInput.description || '').trim(),
        tags: deckInput.tags || [],
        cards: (deckInput.cards || []).map((c) => ({
          id: c.id || generateId('card'),
          front: c.front,
          back: c.back,
          topicTag: c.topicTag || c.topic_tag || 'General',
          ease: c.ease ?? 2.3,
          intervalDays: c.intervalDays ?? 0,
          reps: c.reps ?? 0,
          lastRating: c.lastRating || null,
          nextReviewAt: c.nextReviewAt || null,
        })),
        updatedAt: now,
      };
      setFlashcardDecks((prev) => [created, ...prev]);
      return created;
    },
    [setFlashcardDecks]
  );

  const reviewFlashcard = useCallback(
    (deckId, cardId, rating) => {
      setFlashcardDecks((prev) =>
        prev.map((deck) => {
          if (deck.id !== deckId) return deck;
          return {
            ...deck,
            updatedAt: new Date().toISOString(),
            cards: deck.cards.map((c) => (c.id === cardId ? scheduleCardReview(c, rating) : c)),
          };
        })
      );
    },
    [setFlashcardDecks]
  );

  const deleteFlashcardDeck = useCallback(
    (id) => {
      setFlashcardDecks((prev) => prev.filter((d) => d.id !== id));
    },
    [setFlashcardDecks]
  );

  /* Stage 7: Mind Map Space */
  const saveMindMap = useCallback(
    (mapInput) => {
      const now = new Date().toISOString();
      if (mapInput.id) {
        setMindMaps((prev) =>
          prev.map((m) => (m.id === mapInput.id ? { ...m, ...mapInput, updatedAt: now } : m))
        );
        return mapInput;
      }
      const created = {
        id: generateId('map'),
        title: (mapInput.title || 'Mind Map').trim(),
        tags: mapInput.tags || [],
        root: mapInput.root,
        updatedAt: now,
      };
      setMindMaps((prev) => [created, ...prev]);
      return created;
    },
    [setMindMaps]
  );

  const deleteMindMap = useCallback(
    (id) => {
      setMindMaps((prev) => prev.filter((m) => m.id !== id));
    },
    [setMindMaps]
  );

  /* Stage 7: Study Scheduler */
  const saveStudySession = useCallback(
    (sessionInput) => {
      if (sessionInput.id) {
        setStudySessions((prev) =>
          prev.map((s) => (s.id === sessionInput.id ? { ...s, ...sessionInput } : s))
        );
        return sessionInput;
      }
      const created = {
        id: generateId('sched'),
        topic: (sessionInput.topic || 'Study Session').trim(),
        date: sessionInput.date || getTodayISO(),
        startTime: sessionInput.startTime || '16:00',
        durationMinutes: Number(sessionInput.durationMinutes) || 45,
        completed: false,
        notes: (sessionInput.notes || '').trim(),
      };
      setStudySessions((prev) => [created, ...prev]);
      return created;
    },
    [setStudySessions]
  );

  const deleteStudySession = useCallback(
    (id) => {
      setStudySessions((prev) => prev.filter((s) => s.id !== id));
    },
    [setStudySessions]
  );

  /* Stage 7: Study Materials & Revision Logs */
  const saveStudyMaterial = useCallback(
    (matInput) => {
      const now = new Date().toISOString();
      if (matInput.id) {
        setStudyMaterials((prev) =>
          prev.map((m) => (m.id === matInput.id ? { ...m, ...matInput, updatedAt: now } : m))
        );
        return matInput;
      }
      const created = {
        id: generateId('mat'),
        title: (matInput.title || 'Study Material').trim(),
        materialType: matInput.materialType || 'concise_notes',
        content: matInput.content || '',
        tags: matInput.tags || [],
        updatedAt: now,
      };
      setStudyMaterials((prev) => [created, ...prev]);
      return created;
    },
    [setStudyMaterials]
  );

  const deleteStudyMaterial = useCallback(
    (id) => {
      setStudyMaterials((prev) => prev.filter((m) => m.id !== id));
    },
    [setStudyMaterials]
  );

  const logRevision = useCallback(
    (itemTitle, itemType = 'concept') => {
      const entry = {
        id: generateId('rev'),
        itemTitle,
        itemType,
        completedAt: new Date().toISOString(),
      };
      setRevisionLogs((prev) => [entry, ...prev].slice(0, 50));
      return entry;
    },
    [setRevisionLogs]
  );

  const saveLearningSession = useCallback(
    (session) => {
      const entry = {
        id: session.id || generateId('learn'),
        title: (session.title || 'Study Session').slice(0, 80),
        mode: session.mode || 'learn',
        level: session.level || 'Beginner',
        messages: session.messages || [],
        documentName: session.documentName || null,
        updatedAt: new Date().toISOString(),
      };
      setLearningHistory((prev) => {
        const filtered = prev.filter((item) => item.id !== entry.id);
        return [entry, ...filtered].slice(0, 25);
      });
      return entry;
    },
    [setLearningHistory]
  );

  const deleteLearningSession = useCallback(
    (id) => {
      setLearningHistory((prev) => prev.filter((s) => s.id !== id));
    },
    [setLearningHistory]
  );

  const addDocument = useCallback(
    (doc) => {
      const entry = {
        id: generateId('doc'),
        filename: doc.filename,
        fileType: doc.file_type,
        wordCount: doc.word_count,
        charCount: doc.char_count,
        preview: doc.preview,
        extractedText: doc.extracted_text,
        uploadedAt: new Date().toISOString(),
      };
      setDocuments((prev) => [entry, ...prev].slice(0, 10));
      return entry;
    },
    [setDocuments]
  );

  const deleteDocument = useCallback(
    (id) => {
      setDocuments((prev) => prev.filter((d) => d.id !== id));
    },
    [setDocuments]
  );

  const recordQuizResult = useCallback(
    (result) => {
      const entry = {
        id: generateId('quiz'),
        title: result.title,
        difficulty: result.difficulty,
        score: result.score,
        total: result.total,
        percentage: result.total > 0 ? Math.round((result.score / result.total) * 100) : 0,
        missedTopics: result.missedTopics || [],
        completedAt: new Date().toISOString(),
      };
      setQuizResults((prev) => [entry, ...prev].slice(0, 30));
      return entry;
    },
    [setQuizResults]
  );

  const taskStats = useMemo(() => computeTaskStats(tasks), [tasks]);
  const goalStats = useMemo(() => computeGoalStats(goals), [goals]);
  const focusStats = useMemo(() => computeFocusStats(focusSessions), [focusSessions]);
  const weeklyProductivity = useMemo(
    () => computeWeeklyProductivity(tasks, focusSessions),
    [tasks, focusSessions]
  );

  const achievements = useMemo(
    () => computeAchievements(tasks, goals, focusSessions),
    [tasks, goals, focusSessions]
  );

  const recommendations = useMemo(
    () =>
      computeLearningRecommendations({
        tasks,
        quizResults,
        documents,
        learningHistory,
      }),
    [tasks, quizResults, documents, learningHistory]
  );

  const notifications = useMemo(() => {
    const cats = preferences.notificationCategories;
    const readSet = new Set(readNotificationIds);
    const items = [];

    if (cats.pendingTasks) {
      taskStats.overdueTasks.forEach((t) => {
        const id = `overdue_${t.id}`;
        items.push({
          id,
          category: 'Pending Tasks',
          title: `Overdue: ${t.title}`,
          meta: `Due ${t.dueDate}`,
          tone: 'amber',
          read: readSet.has(id),
        });
      });
      taskStats.todayTasks
        .filter((t) => !t.completed)
        .forEach((t) => {
          const id = `today_${t.id}`;
          items.push({
            id,
            category: 'Pending Tasks',
            title: `Due today: ${t.title}`,
            meta: t.category,
            tone: 'forest',
            read: readSet.has(id),
          });
        });
    }

    if (cats.upcomingDeadlines) {
      taskStats.upcomingTasks.slice(0, 3).forEach((t) => {
        const id = `upcoming_${t.id}`;
        items.push({
          id,
          category: 'Upcoming Deadlines',
          title: `Upcoming: ${t.title}`,
          meta: `Due ${t.dueDate}`,
          tone: 'lavender',
          read: readSet.has(id),
        });
      });
    }

    if (cats.focusReminders && focusStats.todaySessions === 0 && taskStats.pending > 0) {
      const id = `focus_nudge_${getTodayISO()}`;
      items.push({
        id,
        category: 'Focus Reminders',
        title: 'Ready for a 25-min Focus sprint?',
        meta: 'No focus sessions logged today yet',
        tone: 'lavender',
        read: readSet.has(id),
      });
    }

    if (cats.goalReminders) {
      goals
        .filter((g) => !g.completed && g.current < g.target)
        .slice(0, 2)
        .forEach((g) => {
          const id = `goal_${g.id}_${g.current}`;
          items.push({
            id,
            category: 'Study Goals',
            title: `Goal in progress: ${g.title}`,
            meta: `${g.current}/${g.target} ${g.unit}`,
            tone: 'forest',
            read: readSet.has(id),
          });
        });
    }

    if (cats.completions && focusStats.todaySessions > 0) {
      const id = `focus_done_${getTodayISO()}_${focusStats.todaySessions}`;
      items.push({
        id,
        category: 'Completions',
        title: `${focusStats.todaySessions} focus session${focusStats.todaySessions > 1 ? 's' : ''} completed today`,
        meta: `${focusStats.todayMinutes} min deep work`,
        tone: 'lavender',
        read: readSet.has(id),
      });
    }

    if (cats.focusReminders) {
      const today = getTodayISO();
      studySessions
        .filter((s) => !s.completed && s.date <= today)
        .slice(0, 3)
        .forEach((s) => {
          const id = `sched_${s.id}_${s.date}`;
          items.push({
            id,
            category: 'Study Schedule',
            title: s.date < today ? `Missed session: ${s.topic}` : `Scheduled today: ${s.topic}`,
            meta: `${s.date} at ${s.startTime} (${s.durationMinutes}m)`,
            tone: s.date < today ? 'amber' : 'forest',
            read: readSet.has(id),
          });
        });
    }

    return items;
  }, [taskStats, focusStats, goals, studySessions, preferences.notificationCategories, readNotificationIds]);

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const markNotificationRead = useCallback(
    (id) => {
      setReadNotificationIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    },
    [setReadNotificationIds]
  );

  const markAllNotificationsRead = useCallback(() => {
    setReadNotificationIds((prev) => {
      const next = new Set(prev);
      notifications.forEach((n) => next.add(n.id));
      return Array.from(next);
    });
  }, [notifications, setReadNotificationIds]);

  const startOnboarding = useCallback(() => {
    setShowOnboarding(true);
  }, []);

  const completeOnboarding = useCallback(() => {
    setOnboardingDone(true);
    setShowOnboarding(false);
  }, [setOnboardingDone]);

  const backendStatus = useMemo(
    () => getBackendStatus(backendHealth),
    [backendHealth]
  );

  const value = {
    tasks,
    goals,
    focusSessions,
    preferences,
    globalSearch,
    setGlobalSearch,
    toasts,
    notify,
    dismissToast,
    backendHealth,
    backendStatus,
    refreshHealth,
    addTask,
    addMultipleTasks,
    updateTask,
    toggleTask,
    deleteTask,
    addGoal,
    updateGoalProgress,
    toggleGoalComplete,
    deleteGoal,
    recordFocusSession,
    updatePreferences,
    loadSampleData,
    clearAllData,
    taskStats,
    goalStats,
    focusStats,
    weeklyProductivity,
    achievements,
    recommendations,
    learningHistory,
    documents,
    quizResults,
    saveLearningSession,
    deleteLearningSession,
    addDocument,
    deleteDocument,
    recordQuizResult,
    notes,
    saveNote,
    deleteNote,
    flashcardDecks,
    saveFlashcardDeck,
    reviewFlashcard,
    deleteFlashcardDeck,
    mindMaps,
    saveMindMap,
    deleteMindMap,
    studySessions,
    saveStudySession,
    deleteStudySession,
    studyMaterials,
    saveStudyMaterial,
    deleteStudyMaterial,
    revisionLogs,
    logRevision,
    notifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
    onboardingDone,
    showOnboarding,
    startOnboarding,
    completeOnboarding,
  };

  return <CampusContext.Provider value={value}>{children}</CampusContext.Provider>;
}

export function useCampus() {
  const ctx = useContext(CampusContext);
  if (!ctx) {
    throw new Error('useCampus must be used inside CampusProvider');
  }
  return ctx;
}
