import { useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Layers,
  Loader2,
  Plus,
  Shuffle,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { generateFlashcards } from '../../services/api';
import { generateId } from '../../services/storage';
import { isCardDue } from '../../utils/spacedRepetition';

export function FlashcardLab({ initialDeckId = null }) {
  const {
    flashcardDecks,
    documents,
    saveFlashcardDeck,
    reviewFlashcard,
    deleteFlashcardDeck,
    notify,
  } = useCampus();

  const [selectedDeckId, setSelectedDeckId] = useState(
    initialDeckId || flashcardDecks[0]?.id || null
  );
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // AI Generation State
  const [sourceType, setSourceType] = useState('topic');
  const [topic, setTopic] = useState('');
  const [docId, setDocId] = useState(documents[0]?.id || '');
  const [difficulty, setDifficulty] = useState('Beginner');
  const [numCards, setNumCards] = useState(6);
  const [genError, setGenError] = useState('');
  const [loading, setLoading] = useState(false);

  // Manual Card Form
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');

  const activeDeck = flashcardDecks.find((d) => d.id === selectedDeckId) || null;
  const cards = activeDeck?.cards || [];
  const safeIndex = cards.length > 0 ? Math.min(cardIndex, cards.length - 1) : 0;
  const currentCard = cards[safeIndex] || null;
  const dueCount = cards.filter(isCardDue).length;

  const handleGenerateAI = async (e) => {
    e?.preventDefault();
    const doc = documents.find((d) => d.id === docId);
    if (sourceType === 'topic' && !topic.trim()) {
      setGenError('Please enter a topic to generate flashcards.');
      return;
    }
    if (sourceType === 'document' && !doc) {
      setGenError('Upload a document first in AI Tutor -> Documents.');
      return;
    }

    setLoading(true);
    setGenError('');
    try {
      const res = await generateFlashcards({
        topic: sourceType === 'topic' ? topic.trim() : undefined,
        document_text: sourceType === 'document' ? doc.extractedText : undefined,
        document_name: sourceType === 'document' ? doc.filename : undefined,
        difficulty,
        num_cards: Number(numCards),
      });
      const created = saveFlashcardDeck({
        title: res.title,
        cards: res.cards,
        tags: [sourceType === 'topic' ? topic.trim() : doc.filename],
      });
      setSelectedDeckId(created.id);
      setCardIndex(0);
      setFlipped(false);
      setTopic('');
      notify(`Created deck "${created.title}" with ${res.cards.length} flashcards.`);
    } catch (err) {
      const msg = err.message || 'Could not generate flashcards.';
      setGenError(msg);
      notify(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateManualDeck = () => {
    const created = saveFlashcardDeck({
      title: `Study Deck ${flashcardDecks.length + 1}`,
      cards: [],
    });
    setSelectedDeckId(created.id);
    setCardIndex(0);
    setFlipped(false);
  };

  const handleAddCard = (e) => {
    e.preventDefault();
    if (!activeDeck || !front.trim() || !back.trim()) return;
    const updatedCards = [
      ...activeDeck.cards,
      {
        id: generateId('card'),
        front: front.trim(),
        back: back.trim(),
        topicTag: activeDeck.title,
        ease: 2.3,
        intervalDays: 0,
        reps: 0,
        lastRating: null,
        nextReviewAt: null,
      },
    ];
    saveFlashcardDeck({ ...activeDeck, cards: updatedCards });
    setFront('');
    setBack('');
    setCardIndex(updatedCards.length - 1);
    setFlipped(false);
    notify('Flashcard added.');
  };

  const handleShuffle = () => {
    if (!activeDeck || cards.length < 2) return;
    const shuffled = [...cards].sort(() => Math.random() - 0.5);
    saveFlashcardDeck({ ...activeDeck, cards: shuffled });
    setCardIndex(0);
    setFlipped(false);
  };

  const handleRate = (rating) => {
    if (!activeDeck || !currentCard) return;
    reviewFlashcard(activeDeck.id, currentCard.id, rating);
    setFlipped(false);
    setCardIndex((i) => (i + 1 < cards.length ? i + 1 : 0));
    notify(`Marked "${rating}" — spaced repetition schedule updated.`);
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      {/* Left: Decks + AI Generator */}
      <div className="space-y-4">
        <form
          onSubmit={handleGenerateAI}
          className="rounded-2xl border border-[#294635]/10 bg-[#F7F5EF]/80 p-4 space-y-3"
        >
          <p className="text-xs font-bold text-[#294635]">Generate Flashcards with Buddy</p>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setSourceType('topic')}
              className={`flex-1 rounded-lg py-1 text-[11px] font-semibold ${
                sourceType === 'topic' ? 'bg-[#294635] text-white' : 'bg-white text-[#4B5A51]'
              }`}
            >
              Topic
            </button>
            <button
              type="button"
              onClick={() => setSourceType('document')}
              className={`flex-1 rounded-lg py-1 text-[11px] font-semibold ${
                sourceType === 'document' ? 'bg-[#294635] text-white' : 'bg-white text-[#4B5A51]'
              }`}
            >
              Document ({documents.length})
            </button>
          </div>

          {sourceType === 'topic' ? (
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., Data Structures, Organic Chem"
              className="w-full rounded-xl border border-[#294635]/15 bg-white px-3 py-2 text-xs outline-none"
            />
          ) : (
            <select
              value={docId}
              onChange={(e) => setDocId(e.target.value)}
              className="w-full rounded-xl border border-[#294635]/15 bg-white px-3 py-2 text-xs outline-none"
            >
              {documents.length === 0 ? (
                <option value="">No uploaded documents</option>
              ) : (
                documents.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.filename}
                  </option>
                ))
              )}
            </select>
          )}

          <div className="flex gap-1.5">
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              aria-label="Difficulty"
              className="rounded-xl border border-[#294635]/15 bg-white px-2 py-2 text-[11px] outline-none"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
            <select
              value={numCards}
              onChange={(e) => setNumCards(Number(e.target.value))}
              aria-label="Number of cards"
              className="rounded-xl border border-[#294635]/15 bg-white px-2 py-2 text-[11px] outline-none"
            >
              <option value={4}>4 cards</option>
              <option value={6}>6 cards</option>
              <option value={10}>10 cards</option>
            </select>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#7966A9] px-2.5 py-2 text-xs font-semibold text-white hover:bg-[#675596] disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              Generate
            </button>
          </div>
          {genError && (
            <div className="flex items-start justify-between gap-2 rounded-xl bg-red-50 px-2.5 py-2 text-[11px] text-red-700">
              <span className="flex items-start gap-1.5">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {genError}
              </span>
              <button
                type="button"
                onClick={() => handleGenerateAI()}
                className="font-semibold underline shrink-0"
              >
                Retry
              </button>
            </div>
          )}
        </form>

        <div className="flex items-center justify-between">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#5C6B61]">
            Saved Decks ({flashcardDecks.length})
          </p>
          <button
            type="button"
            onClick={handleCreateManualDeck}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#294635] hover:underline"
          >
            <Plus className="h-3.5 w-3.5" /> Empty Deck
          </button>
        </div>

        <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
          {flashcardDecks.map((deck) => (
            <div
              key={deck.id}
              className={`flex items-center justify-between gap-2 rounded-xl border p-3 ${
                activeDeck?.id === deck.id
                  ? 'border-[#294635] bg-white shadow-xs'
                  : 'border-[#294635]/10 bg-[#F7F5EF]/75'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setSelectedDeckId(deck.id);
                  setCardIndex(0);
                  setFlipped(false);
                }}
                className="text-left min-w-0 flex-1"
              >
                <p className="truncate text-xs font-bold text-[#1F2A24]">{deck.title}</p>
                <p className="text-[10px] text-[#66756B]">
                  {deck.cards.length} cards • {deck.cards.filter(isCardDue).length} due
                </p>
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteFlashcardDeck(deck.id);
                  if (selectedDeckId === deck.id) setSelectedDeckId(null);
                }}
                className="rounded-lg p-1 text-[#8A978E] hover:bg-red-50 hover:text-red-600"
                aria-label="Delete deck"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Right: Interactive 3D Flip Card + Spaced Repetition */}
      <div className="lg:col-span-2 space-y-4">
        {!activeDeck ? (
          <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-[#294635]/10 bg-[#F7F5EF]/60 p-6 text-center">
            <Layers className="h-8 w-8 text-[#547D5C]" />
            <h3 className="mt-3 text-sm font-semibold text-[#1F2A24]">
              Generate or select a flashcard deck
            </h3>
            <p className="mt-1 text-xs text-[#66756B]">
              Spaced repetition schedules Easy, Medium, and Difficult cards automatically.
            </p>
          </div>
        ) : (
          <div className="space-y-4 rounded-2xl border border-[#294635]/10 bg-white/90 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[#1F2A24]">{activeDeck.title}</h3>
                <p className="text-[11px] text-[#66756B]">
                  Card {cards.length ? safeIndex + 1 : 0} of {cards.length} • {dueCount} due for review
                </p>
              </div>
              <button
                type="button"
                onClick={handleShuffle}
                className="inline-flex items-center gap-1 rounded-xl border border-[#294635]/15 bg-[#F7F5EF] px-3 py-1.5 text-xs font-semibold text-[#294635] hover:bg-[#EEE9DD]"
              >
                <Shuffle className="h-3.5 w-3.5" /> Shuffle
              </button>
            </div>

            {currentCard ? (
              <>
                {/* 3D Perspective Flip Card */}
                <button
                  type="button"
                  onClick={() => setFlipped((f) => !f)}
                  className="group relative h-56 w-full cursor-pointer [perspective:1000px]"
                >
                  <div
                    className={`relative h-full w-full transition-transform duration-500 [transform-style:preserve-3d] ${
                      flipped ? '[transform:rotateY(180deg)]' : ''
                    }`}
                  >
                    {/* Front */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl border border-[#294635]/12 bg-gradient-to-br from-[#FBF9F4] to-[#EEE9DD]/75 p-6 text-center shadow-sm [backface-visibility:hidden]">
                      <span className="rounded-full bg-[#E8E3F5] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#4A3B73]">
                        Front • Click to Flip
                      </span>
                      <p className="mt-4 text-base font-bold text-[#1F2A24]">
                        {currentCard.front}
                      </p>
                    </div>

                    {/* Back */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl border border-[#547D5C]/30 bg-gradient-to-br from-[#294635] to-[#547D5C] p-6 text-center text-[#F7F5EF] shadow-md [backface-visibility:hidden] [transform:rotateY(180deg)]">
                      <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase">
                        Answer / Explanation
                      </span>
                      <p className="mt-4 text-sm leading-relaxed">{currentCard.back}</p>
                    </div>
                  </div>
                </button>

                {/* Navigation & Spaced Repetition Ratings */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setFlipped(false);
                        setCardIndex((i) => (i - 1 + cards.length) % cards.length);
                      }}
                      className="rounded-xl border border-[#294635]/15 p-2 text-[#294635] hover:bg-[#EEE9DD]"
                      aria-label="Previous card"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFlipped(false);
                        setCardIndex((i) => (i + 1) % cards.length);
                      }}
                      className="rounded-xl border border-[#294635]/15 p-2 text-[#294635] hover:bg-[#EEE9DD]"
                      aria-label="Next card"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleRate('Difficult')}
                      className="rounded-xl bg-red-50 border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                    >
                      Difficult
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRate('Medium')}
                      className="rounded-xl bg-[#EEE9DD] px-3 py-1.5 text-xs font-semibold text-[#294635] hover:bg-[#e2dbc9]"
                    >
                      Medium
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRate('Easy')}
                      className="rounded-xl bg-[#547D5C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#46694d]"
                    >
                      Easy
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <p className="py-8 text-center text-xs text-[#66756B]">
                This deck has no cards yet. Add one below!
              </p>
            )}

            {/* Add Card Manually */}
            <form
              onSubmit={handleAddCard}
              className="grid grid-cols-1 gap-2 border-t border-[#294635]/10 pt-3 sm:grid-cols-5"
            >
              <input
                type="text"
                value={front}
                onChange={(e) => setFront(e.target.value)}
                placeholder="Front (Question / Concept)"
                className="sm:col-span-2 rounded-xl border border-[#294635]/15 bg-[#F7F5EF] px-3 py-2 text-xs outline-none"
              />
              <input
                type="text"
                value={back}
                onChange={(e) => setBack(e.target.value)}
                placeholder="Back (Answer / Explanation)"
                className="sm:col-span-2 rounded-xl border border-[#294635]/15 bg-[#F7F5EF] px-3 py-2 text-xs outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#294635] px-3 py-2 text-xs font-semibold text-[#F7F5EF] hover:bg-[#1f3628]"
              >
                + Add Card
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
