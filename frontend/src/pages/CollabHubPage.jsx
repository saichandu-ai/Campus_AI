import { useState } from 'react';
import {
  BookOpen,
  Lock,
  LogOut,
  MessageCircle,
  Share2,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useCollab } from '../context/CollabContext';
import { useCampus } from '../context/CampusContext';
import { Collab3DSpace } from '../components/collab/Collab3DScene';
import { StudyRoomsPanel } from '../components/collab/StudyRoomsPanel';
import { DirectMessagesPanel } from '../components/collab/DirectMessagesPanel';
import { CommunityPanel } from '../components/collab/CommunityPanel';
import { KnowledgeSharingPanel } from '../components/collab/KnowledgeSharingPanel';

const TABS = [
  { id: 'rooms', label: 'Study Rooms', icon: Users },
  { id: 'dm', label: 'Direct Chat', icon: MessageCircle },
  { id: 'community', label: 'Community', icon: Share2 },
  { id: 'library', label: 'Knowledge Sharing', icon: BookOpen },
];

export function CollabHubPage() {
  const {
    user,
    authLoading,
    wsConnected,
    onlineUserIds,
    rooms,
    unreadDm,
    register,
    login,
    logout,
  } = useCollab();
  const { notify } = useCampus();

  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'
  const [authForm, setAuthForm] = useState({
    name: '',
    email: '',
    password: '',
    major: 'Computer Science',
  });
  const [authError, setAuthError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [activeTab, setActiveTab] = useState('rooms');
  const [selectedRoomId, setSelectedRoomId] = useState(null);

  const totalUnreadDm = Object.values(unreadDm).reduce((a, b) => a + b, 0);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setSubmitting(true);
    try {
      if (authMode === 'register') {
        await register(authForm);
        notify('Student account created & signed in!');
      } else {
        await login({ email: authForm.email, password: authForm.password });
        notify('Signed in to CampusAI Collaboration!');
      }
    } catch (err) {
      setAuthError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading) {
    return (
      <div className="campus-card rounded-3xl p-10 text-center text-xs text-[#66756B]">
        Connecting to CampusAI Collaboration...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md animate-campus-enter">
        <div className="campus-card rounded-3xl p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#294635] text-[#F7F5EF]">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#1F2A24]">
                CampusAI Collaborative Universe
              </h2>
              <p className="text-xs text-[#5C6B61]">
                Sign in or create a student account to join study rooms, live chat, and share notes.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 rounded-xl bg-[#EEE9DD]/80 p-1">
            {['login', 'register'].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setAuthMode(m);
                  setAuthError('');
                }}
                className={`rounded-lg py-1.5 text-xs font-semibold capitalize ${
                  authMode === m ? 'bg-[#294635] text-white' : 'text-[#4B5A51]'
                }`}
              >
                {m === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            ))}
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-3">
            {authMode === 'register' && (
              <>
                <input
                  type="text"
                  value={authForm.name}
                  onChange={(e) => setAuthForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Full Name"
                  className="w-full rounded-xl border border-[#294635]/15 bg-white px-3.5 py-2.5 text-sm outline-none"
                  required
                />
                <input
                  type="text"
                  value={authForm.major}
                  onChange={(e) => setAuthForm((f) => ({ ...f, major: e.target.value }))}
                  placeholder="Major / Program"
                  className="w-full rounded-xl border border-[#294635]/15 bg-white px-3.5 py-2.5 text-sm outline-none"
                />
              </>
            )}

            <input
              type="email"
              value={authForm.email}
              onChange={(e) => setAuthForm((f) => ({ ...f, email: e.target.value }))}
              placeholder="Student Email"
              className="w-full rounded-xl border border-[#294635]/15 bg-white px-3.5 py-2.5 text-sm outline-none"
              required
            />
            <input
              type="password"
              value={authForm.password}
              onChange={(e) => setAuthForm((f) => ({ ...f, password: e.target.value }))}
              placeholder="Password (min 6 chars)"
              className="w-full rounded-xl border border-[#294635]/15 bg-white px-3.5 py-2.5 text-sm outline-none"
              required
            />

            {authError && (
              <div className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[#294635] py-2.5 text-sm font-semibold text-[#F7F5EF] hover:bg-[#1f3628] disabled:opacity-60"
            >
              {submitting
                ? 'Please wait...'
                : authMode === 'register'
                  ? 'Create Student Account'
                  : 'Sign In'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-campus-enter">
      {/* Account & Live Status Bar */}
      <div className="campus-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-3.5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#294635] text-xs font-bold text-[#F7F5EF]">
            {user.name.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-[#1F2A24]">{user.name}</span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  wsConnected ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-600'
                }`}
              >
                {wsConnected ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
                {wsConnected ? 'Live' : 'Reconnecting'}
              </span>
            </div>
            <p className="text-[11px] text-[#5C6B61]">
              {user.major} • {user.email}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[#EEE9DD]/80 p-1">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    isActive ? 'bg-[#294635] text-white' : 'text-[#4B5A51] hover:text-[#294635]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                  {tab.id === 'dm' && totalUnreadDm > 0 && (
                    <span className="rounded-full bg-[#7966A9] px-1.5 text-[10px] text-white">
                      {totalUnreadDm}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1 rounded-xl border border-[#294635]/15 bg-white px-3 py-1.5 text-xs font-semibold text-[#5C6B61] hover:bg-red-50 hover:text-red-700"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>
      </div>

      {/* Immersive 3D Collaborative Learning Space */}
      <Collab3DSpace
        rooms={rooms}
        onlineUserIds={onlineUserIds}
        selectedRoomId={selectedRoomId}
        onSelectRoom={(room) => {
          setSelectedRoomId(room.id);
          setActiveTab('rooms');
        }}
      />

      {/* Active Collaboration Panel */}
      <div className="campus-card rounded-3xl p-5 sm:p-6">
        {activeTab === 'rooms' && (
          <StudyRoomsPanel
            selectedRoomId={selectedRoomId}
            onSelectRoomId={setSelectedRoomId}
          />
        )}
        {activeTab === 'dm' && <DirectMessagesPanel />}
        {activeTab === 'community' && <CommunityPanel />}
        {activeTab === 'library' && <KnowledgeSharingPanel />}
      </div>
    </div>
  );
}
