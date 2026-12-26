import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, CheckCircle2, Clock, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { getOffsetDateISO, getTodayISO } from '../../utils/dateUtils';

export function StudyScheduler() {
  const navigate = useNavigate();
  const { studySessions, saveStudySession, deleteStudySession, notify } = useCampus();

  const [view, setView] = useState('daily'); // 'daily' | 'weekly'
  const [form, setForm] = useState({
    topic: '',
    date: getTodayISO(),
    startTime: '16:00',
    durationMinutes: 45,
  });

  const today = getTodayISO();
  const weekEnd = getOffsetDateISO(6);

  const visibleSessions = useMemo(() => {
    return [...studySessions]
      .filter((s) => {
        if (view === 'daily') return s.date <= today;
        return s.date >= today && s.date <= weekEnd;
      })
      .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));
  }, [studySessions, view, today, weekEnd]);

  const handleAdd = (e) => {
    e.preventDefault();
    if (!form.topic.trim()) return;
    saveStudySession(form);
    setForm((f) => ({ ...f, topic: '' }));
    notify('Study session scheduled & synced with reminders.');
  };

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleAdd}
        className="rounded-2xl border border-[#294635]/10 bg-white/85 p-5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#1F2A24]">Schedule Study Session</h3>
          <div className="inline-flex rounded-xl bg-[#EEE9DD]/80 p-1">
            {['daily', 'weekly'].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={`rounded-lg px-3 py-1 text-xs font-semibold capitalize ${
                  view === v ? 'bg-[#294635] text-[#F7F5EF]' : 'text-[#4B5A51]'
                }`}
              >
                {v} View
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
          <input
            type="text"
            value={form.topic}
            onChange={(e) => setForm((f) => ({ ...f, topic: e.target.value }))}
            placeholder="Topic or learning goal..."
            className="sm:col-span-2 rounded-xl border border-[#294635]/15 bg-[#F7F5EF]/60 px-3.5 py-2 text-xs outline-none focus:bg-white"
            required
          />
          <input
            type="date"
            value={form.date}
            onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
            className="rounded-xl border border-[#294635]/15 bg-[#F7F5EF]/60 px-3 py-2 text-xs outline-none"
          />
          <div className="flex gap-2">
            <input
              type="time"
              value={form.startTime}
              onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))}
              className="flex-1 rounded-xl border border-[#294635]/15 bg-[#F7F5EF]/60 px-2.5 py-2 text-xs outline-none"
            />
            <input
              type="number"
              min={15}
              max={240}
              step={5}
              value={form.durationMinutes}
              onChange={(e) => setForm((f) => ({ ...f, durationMinutes: e.target.value }))}
              aria-label="Duration minutes"
              className="w-16 rounded-xl border border-[#294635]/15 bg-[#F7F5EF]/60 px-2 py-2 text-xs outline-none"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#294635] px-4 py-2 text-xs font-semibold text-[#F7F5EF] hover:bg-[#1f3628]"
          >
            <Plus className="h-3.5 w-3.5" /> Schedule
          </button>
        </div>
      </form>

      {visibleSessions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#294635]/20 bg-[#F7F5EF]/60 p-8 text-center">
          <Calendar className="mx-auto h-7 w-7 text-[#547D5C]" />
          <p className="mt-2 text-xs font-semibold text-[#1F2A24]">
            No study sessions in this {view} view
          </p>
          <p className="mt-1 text-[11px] text-[#66756B]">
            Schedule a session above to receive reminders and launch directly into Focus Room.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {visibleSessions.map((session) => {
            const isMissed = !session.completed && session.date < today;
            return (
              <div
                key={session.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#294635]/10 bg-white/90 p-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() =>
                      saveStudySession({ ...session, completed: !session.completed })
                    }
                    className={`rounded-xl p-2 ${
                      session.completed
                        ? 'bg-[#294635] text-white'
                        : 'bg-[#F7F5EF] text-[#547D5C]'
                    }`}
                    aria-label="Toggle session completed"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                  </button>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p
                        className={`truncate text-sm font-semibold ${
                          session.completed ? 'line-through text-[#8A978E]' : 'text-[#1F2A24]'
                        }`}
                      >
                        {session.topic}
                      </p>
                      {isMissed && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                          Missed
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#66756B]">
                      {session.date} • {session.startTime} • {session.durationMinutes} min
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {isMissed && (
                    <button
                      type="button"
                      onClick={() => {
                        saveStudySession({ ...session, date: today });
                        notify('Session rescheduled to today.');
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#E8E3F5] px-3 py-1.5 text-[11px] font-semibold text-[#4A3B73]"
                    >
                      <RefreshCw className="h-3 w-3" /> Reschedule Today
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => navigate('/focus')}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#294635]/15 bg-[#F7F5EF] px-3 py-1.5 text-[11px] font-semibold text-[#294635] hover:bg-[#EEE9DD]"
                  >
                    <Clock className="h-3 w-3" /> Focus Room
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteStudySession(session.id)}
                    className="rounded-xl p-1.5 text-[#8A978E] hover:bg-red-50 hover:text-red-600"
                    aria-label="Delete session"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
