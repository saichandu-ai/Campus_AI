import { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { CampusProvider, useCampus } from './context/CampusContext';
import { CollabProvider } from './context/CollabContext';
import { PopupProvider } from './context/PopupContext';
import { AppErrorBoundary } from './components/AppErrorBoundary';
import { GlobalPopupHost } from './components/popup/GlobalPopupHost';
import { OnboardingTour } from './components/onboarding/OnboardingTour';
import { PresentationMode } from './components/demo/PresentationMode';
import { DashboardLayout } from './layouts/DashboardLayout';
import { DashboardPage } from './pages/DashboardPage';

const LandingPage = lazy(() =>
  import('./pages/LandingPage').then((m) => ({ default: m.LandingPage }))
);

const TasksPage = lazy(() =>
  import('./pages/TasksPage').then((m) => ({ default: m.TasksPage }))
);
const StudyPlannerPage = lazy(() =>
  import('./pages/StudyPlannerPage').then((m) => ({ default: m.StudyPlannerPage }))
);
const GoalsPage = lazy(() =>
  import('./pages/GoalsPage').then((m) => ({ default: m.GoalsPage }))
);
const FocusRoomPage = lazy(() =>
  import('./pages/FocusRoomPage').then((m) => ({ default: m.FocusRoomPage }))
);
const AnalyticsPage = lazy(() =>
  import('./pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage }))
);
const AssistantPage = lazy(() =>
  import('./pages/AssistantPage').then((m) => ({ default: m.AssistantPage }))
);
const StudyHubPage = lazy(() =>
  import('./pages/StudyHubPage').then((m) => ({ default: m.StudyHubPage }))
);
const CollabHubPage = lazy(() =>
  import('./pages/CollabHubPage').then((m) => ({ default: m.CollabHubPage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);

function RouteSkeleton() {
  return (
    <div className="space-y-4">
      <div className="campus-card rounded-3xl p-6 space-y-3">
        <div className="campus-skeleton h-6 w-48 rounded-lg" />
        <div className="campus-skeleton h-4 w-72 rounded-lg" />
        <div className="campus-skeleton h-32 w-full rounded-2xl" />
      </div>
    </div>
  );
}

function StartingWorkspaceHandler() {
  const { preferences } = useCampus();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const done = sessionStorage.getItem('campusai_start_applied');
    if (!done) {
      sessionStorage.setItem('campusai_start_applied', '1');
      if (
        location.pathname === '/' &&
        preferences.startingWorkspace &&
        preferences.startingWorkspace !== '/'
      ) {
        navigate(preferences.startingWorkspace, { replace: true });
      }
    }
  }, [location.pathname, navigate, preferences.startingWorkspace]);

  return null;
}

export default function App() {
  const [demoOpen, setDemoOpen] = useState(false);

  return (
    <AppErrorBoundary>
      <CampusProvider>
        <CollabProvider>
          <PopupProvider>
            <BrowserRouter>
              <StartingWorkspaceHandler />
              <Suspense fallback={<RouteSkeleton />}>
                <Routes>
                  <Route
                    path="/welcome"
                    element={<LandingPage onStartDemo={() => setDemoOpen(true)} />}
                  />
                  <Route element={<DashboardLayout onStartDemo={() => setDemoOpen(true)} />}>
                    <Route path="/" element={<DashboardPage />} />
                    <Route path="/tasks" element={<TasksPage />} />
                    <Route path="/planner" element={<StudyPlannerPage />} />
                    <Route path="/goals" element={<GoalsPage />} />
                    <Route path="/focus" element={<FocusRoomPage />} />
                    <Route path="/analytics" element={<AnalyticsPage />} />
                    <Route path="/assistant" element={<AssistantPage />} />
                    <Route path="/study" element={<StudyHubPage />} />
                    <Route path="/collab" element={<CollabHubPage />} />
                    <Route path="/settings" element={<SettingsPage />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Route>
                </Routes>
              </Suspense>
              <OnboardingTour />
              <GlobalPopupHost />
              <PresentationMode isOpen={demoOpen} onClose={() => setDemoOpen(false)} />
            </BrowserRouter>
          </PopupProvider>
        </CollabProvider>
      </CampusProvider>
    </AppErrorBoundary>
  );
}
