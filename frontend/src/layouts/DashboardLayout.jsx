import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart2,
  Bell,
  BookOpen,
  Bot,
  CalendarDays,
  CheckSquare,
  Clock,
  LayoutDashboard,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Presentation,
  Search,
  Settings,
  Target,
  Users,
  X,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { useCollab } from '../context/CollabContext';
import { usePopup } from '../context/PopupContext';
import { formatDisplayDate } from '../utils/dateUtils';
import { Logo } from '../components/Logo';
import { ToastBanner } from '../components/ToastBanner';
import { Tooltip } from '../components/popup/Tooltip';
import { UniverseBackground } from '../components/three/UniverseBackground';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/tasks', label: 'My Tasks', icon: CheckSquare },
  { to: '/planner', label: 'AI Study Planner', icon: CalendarDays },
  { to: '/goals', label: 'Daily Goals', icon: Target },
  { to: '/focus', label: 'Focus Room', icon: Clock },
  { to: '/analytics', label: 'Analytics', icon: BarChart2 },
  { to: '/assistant', label: 'AI Assistant', icon: Bot },
  { to: '/study', label: 'Study Studio', icon: BookOpen },
  { to: '/collab', label: 'Collaborate', icon: Users },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const ROUTE_TITLES = {
  '/': 'Dashboard',
  '/tasks': 'My Tasks',
  '/planner': 'AI Study Planner',
  '/goals': 'Daily Goals',
  '/focus': 'Focus Room',
  '/analytics': 'Analytics',
  '/assistant': 'AI Assistant',
  '/study': 'Study Studio',
  '/collab': 'Collaborative Universe',
  '/settings': 'Settings',
};

export function DashboardLayout({ onStartDemo }) {
  const {
    preferences,
    globalSearch,
    setGlobalSearch,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    backendHealth,
    refreshHealth,
    toasts,
    dismissToast,
  } = useCampus();
  const { collabNotifications, readCollabNotif, readAllCollabNotifs } = useCollab();
  const { openPopup } = usePopup();

  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onUp = () => setIsOnline(true);
    const onDown = () => setIsOnline(false);
    window.addEventListener('online', onUp);
    window.addEventListener('offline', onDown);
    return () => {
      window.removeEventListener('online', onUp);
      window.removeEventListener('offline', onDown);
    };
  }, []);

  const mergedNotifications = [
    ...collabNotifications.map((cn) => ({
      id: `collab_${cn.id}`,
      rawCollabId: cn.id,
      category: cn.notif_type.replace('_', ' '),
      title: cn.title,
      meta: cn.meta,
      read: Boolean(cn.is_read),
    })),
    ...notifications,
  ];
  const totalUnread = mergedNotifications.filter((n) => !n.read).length;

  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const pageTitle = ROUTE_TITLES[location.pathname] || 'CampusAI';
  const initials = (preferences.studentName || 'A')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (location.pathname !== '/tasks') {
      navigate('/tasks');
    }
  };

  const renderNavLinks = (onNavigate, collapsed = false) => (
    <nav className="flex-1 space-y-1.5 px-3 py-4">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            title={collapsed ? item.label : undefined}
            className={({ isActive }) =>
              `flex items-center ${
                collapsed ? 'justify-center px-2.5' : 'gap-3 px-3.5'
              } rounded-xl py-2.5 text-sm font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-[#294635] text-[#F7F5EF] shadow-sm'
                  : 'text-[#4B5A51] hover:bg-[#EEE9DD]/85 hover:text-[#294635]'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="campus-ambient-bg relative min-h-screen text-[#1F2A24] flex">
      <UniverseBackground />

      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 z-20 border-r border-[#294635]/10 bg-[#FBF9F4]/72 backdrop-blur-xl transition-all duration-300 ${
          sidebarCollapsed ? 'lg:w-20' : 'lg:w-68'
        }`}
      >
        <div
          className={`flex h-16 items-center border-b border-[#294635]/10 ${
            sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-5'
          }`}
        >
          <Logo collapsed={sidebarCollapsed} />
          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              className="rounded-lg p-1.5 text-[#547D5C] transition hover:bg-[#EEE9DD] hover:text-[#294635]"
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        {sidebarCollapsed && (
          <div className="flex justify-center pt-3">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              className="rounded-lg p-1.5 text-[#547D5C] transition hover:bg-[#EEE9DD] hover:text-[#294635]"
              aria-label="Expand sidebar"
              title="Expand sidebar"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          </div>
        )}

        {renderNavLinks(undefined, sidebarCollapsed)}

        {/* Buddy Companion Sidebar Card (Click for Buddy AI Popup) */}
        <button
          type="button"
          onClick={() => openPopup('buddy')}
          className={`m-3 rounded-2xl border border-[#294635]/10 bg-white/80 text-left shadow-xs backdrop-blur-md transition hover:border-[#7966A9]/40 hover:bg-white ${
            sidebarCollapsed ? 'p-2 flex justify-center' : 'p-3.5'
          }`}
          title="Chat with Buddy AI"
        >
          {sidebarCollapsed ? (
            <img
              src="/assets/3d/mascot-companion.webp"
              alt="Buddy AI"
              title={`Buddy AI — ${
                !backendHealth.online
                  ? 'Offline'
                  : backendHealth.mode === 'live'
                    ? 'Gemini Live'
                    : 'Demo Mode'
              }`}
              className="h-9 w-auto object-contain animate-campus-float-slow"
            />
          ) : (
            <div className="flex items-center gap-3">
              <img
                src="/assets/3d/mascot-companion.webp"
                alt="Buddy — CampusAI Companion"
                className="h-12 w-auto shrink-0 object-contain drop-shadow-sm animate-campus-float-slow"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1 text-xs font-semibold text-[#294635]">
                  <span className="truncate">Buddy AI</span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      !backendHealth.online
                        ? 'bg-red-100 text-red-800'
                        : backendHealth.mode === 'live'
                          ? 'bg-[#547D5C]/15 text-[#294635]'
                          : 'bg-[#7966A9]/15 text-[#7966A9]'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        !backendHealth.online
                          ? 'bg-red-500'
                          : backendHealth.mode === 'live'
                            ? 'bg-[#547D5C]'
                            : 'bg-[#7966A9]'
                      }`}
                    />
                    {!backendHealth.online
                      ? 'Offline'
                      : backendHealth.mode === 'live'
                        ? 'Live'
                        : 'Demo'}
                  </span>
                </div>
                <p className="mt-1 truncate text-[11px] text-[#5C6B61]">
                  Your Learning • Goals • Growth
                </p>
              </div>
            </div>
          )}
        </button>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#1F2A24]/40 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[82vw] flex-col bg-[#FBF9F4]/95 backdrop-blur-xl shadow-2xl">
            <div className="flex h-16 items-center justify-between px-5 border-b border-[#294635]/10">
              <Logo />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-[#5C6B61] hover:bg-[#EEE9DD]"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNavLinks(() => setMobileOpen(false), false)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div
        className={`pointer-events-none relative z-10 flex flex-1 flex-col min-w-0 transition-all duration-300 ${
          sidebarCollapsed ? 'lg:pl-20' : 'lg:pl-68'
        }`}
      >
        {/* Top Navigation */}
        <header className="pointer-events-auto sticky top-0 z-30 border-b border-[#294635]/10 bg-[#F7F5EF]/68 backdrop-blur-xl">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-xl border border-[#294635]/15 bg-white p-2 text-[#294635] lg:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-lg sm:text-xl font-bold text-[#294635]">
                  {pageTitle}
                </h1>
              </div>
            </div>

            {/* Search */}
            <form
              onSubmit={handleSearchSubmit}
              className="hidden md:flex flex-1 max-w-md items-center"
            >
              <div className="relative w-full">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#547D5C]" />
                <input
                  type="search"
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  placeholder="Search tasks by title, category, or note..."
                  className="w-full rounded-xl border border-[#294635]/12 bg-white/90 py-2 pl-10 pr-4 text-sm text-[#1F2A24] placeholder:text-[#8A978E] outline-none transition focus:border-[#547D5C] focus:ring-2 focus:ring-[#547D5C]/20"
                />
              </div>
            </form>

            {/* Right Controls: Date, Demo, Notifications, Settings, Profile */}
            <div className="flex items-center gap-2 sm:gap-2.5">
              <span className="hidden xl:inline-block rounded-xl bg-[#EEE9DD]/85 px-3 py-1.5 text-xs font-medium text-[#294635]">
                {formatDisplayDate()}
              </span>

              {onStartDemo && (
                <Tooltip label="Presentation Mode & Landing" position="bottom">
                  <button
                    type="button"
                    onClick={onStartDemo}
                    className="hidden sm:inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#7966A9]/25 bg-[#E8E3F5]/75 px-3 text-xs font-semibold text-[#4A3B73] transition hover:bg-[#E8E3F5]"
                    aria-label="Open Presentation Mode"
                  >
                    <Presentation className="h-3.5 w-3.5" />
                    <span className="hidden md:inline">Demo</span>
                  </button>
                </Tooltip>
              )}

              {/* Notifications */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((o) => !o)}
                  className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[#294635]/12 bg-white/90 text-[#294635] transition hover:bg-[#EEE9DD]/70"
                  aria-label="Toggle notifications"
                  title="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {totalUnread > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#7966A9] px-1 text-[9px] font-bold text-white">
                      {totalUnread}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="campus-card absolute right-0 mt-2 w-84 rounded-2xl p-4 shadow-xl z-40">
                    <div className="flex items-center justify-between border-b border-[#294635]/10 pb-2.5">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#294635]">
                        Notifications ({totalUnread} unread)
                      </span>
                      <div className="flex items-center gap-2">
                        {totalUnread > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              markAllNotificationsRead();
                              readAllCollabNotifs();
                            }}
                            className="text-[11px] font-semibold text-[#7966A9] hover:underline"
                          >
                            Mark all read
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setNotifOpen(false)}
                          className="text-xs text-[#66756B] hover:text-[#1F2A24]"
                        >
                          Close
                        </button>
                      </div>
                    </div>
                    <div className="mt-2.5 max-h-64 space-y-2 overflow-y-auto">
                      {mergedNotifications.length === 0 ? (
                        <p className="py-4 text-center text-xs text-[#66756B]">
                          All caught up! No pending reminders right now.
                        </p>
                      ) : (
                        mergedNotifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() =>
                              n.rawCollabId
                                ? readCollabNotif(n.rawCollabId)
                                : markNotificationRead(n.id)
                            }
                            className={`w-full text-left rounded-xl px-3 py-2 text-xs transition ${
                              n.read
                                ? 'bg-[#F7F5EF]/60 opacity-65'
                                : 'bg-[#F7F5EF] ring-1 ring-[#7966A9]/25'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-[#547D5C]">
                                {n.category}
                              </span>
                              {!n.read && (
                                <span className="h-2 w-2 rounded-full bg-[#7966A9]" />
                              )}
                            </div>
                            <div className="mt-0.5 font-semibold text-[#1F2A24]">{n.title}</div>
                            <div className="mt-0.5 text-[11px] text-[#66756B]">{n.meta}</div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Quick Settings Button */}
              <Tooltip label="Settings" position="bottom">
                <button
                  type="button"
                  onClick={() => navigate('/settings')}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#294635]/12 bg-white/90 text-[#294635] transition hover:bg-[#EEE9DD]/70"
                  aria-label="Open Settings"
                >
                  <Settings className="h-4 w-4" />
                </button>
              </Tooltip>

              {/* Profile Avatar (Opens Student Profile & Achievements) */}
              <Tooltip label={`${preferences.studentName} • Student Profile`} position="bottom">
                <button
                  type="button"
                  onClick={() => openPopup('profile')}
                  className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[#294635] to-[#547D5C] text-xs font-bold text-[#F7F5EF] shadow-sm transition hover:brightness-105"
                  aria-label="Open Student Profile"
                >
                  {preferences.avatarDataUrl ? (
                    <img
                      src={preferences.avatarDataUrl}
                      alt={preferences.studentName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    initials
                  )}
                </button>
              </Tooltip>
            </div>
          </div>
        </header>

        {/* Page Content with smooth route transition & dock clearance */}
        <main className="flex-1 px-4 pt-6 pb-20 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto [&>*]:pointer-events-auto">
          {(!isOnline || (!backendHealth.loading && !backendHealth.online)) && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-300/70 bg-amber-50/90 px-4 py-2.5 text-xs text-amber-900 shadow-xs">
              <span>
                {!isOnline
                  ? 'You appear to be offline. Local tasks, notes, and goals remain saved in your browser.'
                  : 'AI & Collaboration backend is currently unreachable on port 8000.'}
              </span>
              <button
                type="button"
                onClick={refreshHealth}
                className="rounded-lg bg-amber-900/10 px-3 py-1 font-semibold hover:bg-amber-900/20"
              >
                Retry Connection
              </button>
            </div>
          )}
          <div key={location.pathname} className="animate-campus-enter">
            <Outlet />
          </div>
        </main>
      </div>

      <ToastBanner toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
