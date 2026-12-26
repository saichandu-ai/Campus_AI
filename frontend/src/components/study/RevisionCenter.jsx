import { useMemo } from 'react';
import { Award, BookmarkCheck, CheckCircle2, Layers } from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { isCardDue } from '../../utils/spacedRepetition';
import { getTodayISO } from '../../utils/dateUtils';

export function RevisionCenter({ onOpenFlashcards, onOpenNotes }) {
  const {
    flashcardDecks,
    quizResults,
    notes,
    revisionLogs,
    logRevision,
    notify,
  } = useCampus();

  const dueOrDifficultCards = useMemo(() => {
    const list = [];
    flashcardDecks.forEach((deck) => {
      deck.cards.forEach((card) => {
        if (card.lastRating === 'Difficult' || isCardDue(card)) {
          list.push({ deckId: deck.id, deckTitle: deck.title, card });
        }
      });
    });
    return list;
  }, [flashcardDecks]);

  const missedQuizTopics = useMemo(() => {
    const counts = {};
    quizResults.forEach((q) => {
      (q.missedTopics || []).forEach((t) => {
        counts[t] = (counts[t] || 0) + 1;
      });
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [quizResults]);

  const revisionNotes = useMemo(
    () => notes.filter((n) => n.markForRevision),
    [notes]
  );

  const today = getTodayISO();
  const todayRevisions = revisionLogs.filter(
    (r) => r.completedAt && r.completedAt.slice(0, 10) === today
  ).length;

  return (
    <div className="space-y-5">
      {/* Daily Revision Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#294635]/10 bg-white/90 p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#66756B]">
            Due / Difficult Cards
          </p>
          <p className="mt-1 text-2xl font-bold text-[#294635]">{dueOrDifficultCards.length}</p>
        </div>
        <div className="rounded-2xl border border-[#294635]/10 bg-white/90 p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#66756B]">
            Weak Quiz Topics
          </p>
          <p className="mt-1 text-2xl font-bold text-[#7966A9]">{missedQuizTopics.length}</p>
        </div>
        <div className="rounded-2xl border border-[#294635]/10 bg-white/90 p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#66756B]">
            Completed Today
          </p>
          <p className="mt-1 text-2xl font-bold text-[#547D5C]">{todayRevisions}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Flashcards & Quiz Weaknesses */}
        <div className="space-y-4 rounded-2xl border border-[#294635]/10 bg-white/85 p-5">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#547D5C]" />
            <h3 className="text-sm font-bold text-[#1F2A24]">Recommended Next Revisions</h3>
          </div>

          {dueOrDifficultCards.length === 0 && missedQuizTopics.length === 0 ? (
            <p className="rounded-xl bg-[#F7F5EF] p-4 text-xs text-[#66756B]">
              No difficult flashcards or missed quiz topics right now. Practice flashcards or take a quiz to surface items here.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {missedQuizTopics.map(([topic, count]) => (
                <div
                  key={topic}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#7966A9]/20 bg-[#E8E3F5]/45 p-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#1F2A24]">Revise Quiz Topic: {topic}</p>
                    <p className="text-[11px] text-[#5C6B61]">
                      Missed {count} time{count > 1 ? 's' : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      logRevision(topic, 'quiz-topic');
                      notify(`Logged revision for ${topic}.`);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#294635] px-2.5 py-1.5 text-[11px] font-semibold text-white"
                  >
                    <CheckCircle2 className="h-3 w-3" /> Mark Revised
                  </button>
                </div>
              ))}

              {dueOrDifficultCards.slice(0, 6).map(({ deckId, deckTitle, card }) => (
                <div
                  key={card.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#294635]/10 bg-[#F7F5EF]/80 p-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#1F2A24]">{card.front}</p>
                    <p className="text-[10px] text-[#66756B]">
                      Deck: {deckTitle} • {card.lastRating || 'Due'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenFlashcards?.(deckId)}
                    className="shrink-0 rounded-lg bg-[#547D5C] px-2.5 py-1.5 text-[11px] font-semibold text-white"
                  >
                    Review
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Notes Marked for Revision & Revision Log */}
        <div className="space-y-4 rounded-2xl border border-[#294635]/10 bg-white/85 p-5">
          <div className="flex items-center gap-2">
            <BookmarkCheck className="h-4 w-4 text-[#7966A9]" />
            <h3 className="text-sm font-bold text-[#1F2A24]">
              Notes Marked for Revision ({revisionNotes.length})
            </h3>
          </div>

          {revisionNotes.length === 0 ? (
            <p className="rounded-xl bg-[#F7F5EF] p-4 text-xs text-[#66756B]">
              Open any note in Notes Studio and click “Mark Revision” to queue it here.
            </p>
          ) : (
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {revisionNotes.map((n) => (
                <div
                  key={n.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-[#F7F5EF] px-3 py-2 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => onOpenNotes?.(n.id)}
                    className="truncate font-semibold text-[#294635] hover:underline text-left flex-1"
                  >
                    {n.title}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      logRevision(n.title, 'note');
                      notify(`Completed revision for "${n.title}".`);
                    }}
                    className="rounded-lg bg-[#294635] px-2.5 py-1 text-[10px] font-semibold text-white"
                  >
                    Done
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="border-t border-[#294635]/10 pt-3">
            <p className="flex items-center gap-1.5 text-xs font-bold text-[#294635]">
              <Award className="h-3.5 w-3.5 text-[#7966A9]" />
              Recent Revision Log ({revisionLogs.length})
            </p>
            {revisionLogs.length === 0 ? (
              <p className="mt-1.5 text-[11px] text-[#66756B]">No revision sessions logged yet.</p>
            ) : (
              <div className="mt-2 max-h-28 space-y-1 overflow-y-auto">
                {revisionLogs.slice(0, 6).map((log) => (
                  <div key={log.id} className="flex items-center justify-between text-[11px]">
                    <span className="truncate text-[#1F2A24]">{log.itemTitle}</span>
                    <span className="text-[#66756B]">
                      {new Date(log.completedAt).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
