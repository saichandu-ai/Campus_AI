import { Award, BookOpen, History, MessageSquare, Sparkles, Trash2 } from 'lucide-react';
import { useCampus } from '../../context/CampusContext';

export function LearningHistoryPanel({
  onRevisitSession,
  onRunRecommendation,
  onOpenQuizTab,
}) {
  const {
    learningHistory,
    quizResults,
    documents,
    recommendations,
    deleteLearningSession,
  } = useCampus();

  return (
    <div className="space-y-6">
      {/* Personalized Learning Recommendations */}
      <section className="rounded-2xl border border-[#7966A9]/20 bg-gradient-to-br from-white/90 to-[#E8E3F5]/45 p-5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#7966A9]" />
          <h3 className="text-sm font-bold text-[#1F2A24]">
            Personalized Learning Recommendations
          </h3>
        </div>
        <p className="mt-0.5 text-xs text-[#5C6B61]">
          Grounded strictly in your completed quizzes, tasks, uploaded materials, and study sessions.
        </p>

        {recommendations.length === 0 ? (
          <p className="mt-4 rounded-xl bg-white/80 p-4 text-xs text-[#66756B]">
            No personalized recommendations yet. Ask Buddy a question, upload notes, or take a quiz to build your real learning profile.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {recommendations.map((rec) => (
              <div
                key={rec.id}
                className="flex flex-col justify-between rounded-xl border border-[#294635]/10 bg-white/90 p-4"
              >
                <div>
                  <span className="inline-block rounded-full bg-[#EEE9DD] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#294635]">
                    {rec.type}
                  </span>
                  <h4 className="mt-2 text-xs font-bold text-[#1F2A24]">{rec.title}</h4>
                  <p className="mt-1 text-[11px] text-[#5C6B61]">{rec.reason}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (rec.suggestedTab === 'quiz') {
                      onOpenQuizTab?.();
                    } else if (rec.sessionId) {
                      const found = learningHistory.find((s) => s.id === rec.sessionId);
                      if (found) onRevisitSession?.(found);
                    } else if (rec.suggestedPrompt) {
                      onRunRecommendation?.(rec.suggestedPrompt, rec.mode || 'learn');
                    }
                  }}
                  className="mt-3 self-start rounded-lg bg-[#294635] px-3 py-1.5 text-[11px] font-semibold text-[#F7F5EF] hover:bg-[#1f3628]"
                >
                  {rec.actionLabel}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Past Learning Conversations */}
        <section className="rounded-2xl border border-[#294635]/10 bg-white/85 p-5 space-y-3">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-[#547D5C]" />
            <h3 className="text-sm font-bold text-[#1F2A24]">
              Learning Conversations ({learningHistory.length})
            </h3>
          </div>

          {learningHistory.length === 0 ? (
            <p className="rounded-xl bg-[#F7F5EF] p-4 text-xs text-[#66756B]">
              Your Buddy AI study conversations will be saved here automatically.
            </p>
          ) : (
            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {learningHistory.map((session) => (
                <div
                  key={session.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#294635]/10 bg-[#F7F5EF]/75 p-3"
                >
                  <button
                    type="button"
                    onClick={() => onRevisitSession?.(session)}
                    className="flex items-start gap-2.5 text-left min-w-0 flex-1"
                  >
                    <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#294635]" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#1F2A24]">
                        {session.title}
                      </p>
                      <p className="text-[10px] text-[#66756B] capitalize">
                        {session.mode} mode • {session.level} • {session.messages.length} msgs
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteLearningSession(session.id)}
                    className="rounded-lg p-1 text-[#8A978E] hover:bg-red-50 hover:text-red-600"
                    aria-label="Delete session"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Quiz Results & Uploaded Materials */}
        <section className="rounded-2xl border border-[#294635]/10 bg-white/85 p-5 space-y-4">
          <div>
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-[#7966A9]" />
              <h3 className="text-sm font-bold text-[#1F2A24]">
                Quiz Results ({quizResults.length})
              </h3>
            </div>
            {quizResults.length === 0 ? (
              <p className="mt-2 rounded-xl bg-[#F7F5EF] p-3.5 text-xs text-[#66756B]">
                Complete an AI Quiz to track your real scores and weak areas.
              </p>
            ) : (
              <div className="mt-2 max-h-40 space-y-2 overflow-y-auto pr-1">
                {quizResults.map((q) => (
                  <div
                    key={q.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-[#F7F5EF]/80 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#1F2A24]">{q.title}</p>
                      <p className="text-[10px] text-[#66756B]">
                        {q.difficulty} • {new Date(q.completedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#294635] px-2.5 py-0.5 text-[11px] font-bold text-[#F7F5EF]">
                      {q.score}/{q.total} ({q.percentage}%)
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[#547D5C]" />
              <h3 className="text-sm font-bold text-[#1F2A24]">
                Uploaded Materials ({documents.length})
              </h3>
            </div>
            {documents.length === 0 ? (
              <p className="mt-2 text-xs text-[#66756B]">No documents uploaded yet.</p>
            ) : (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {documents.map((d) => (
                  <span
                    key={d.id}
                    className="rounded-full bg-[#EEE9DD] px-3 py-1 text-[11px] font-medium text-[#294635]"
                  >
                    {d.filename}
                  </span>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
