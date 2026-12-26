import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { generateQuiz } from '../../services/api';

export function QuizPanel({ initialDoc = null }) {
  const { documents, recordQuizResult, notify } = useCampus();

  const [sourceType, setSourceType] = useState(initialDoc ? 'document' : 'topic');
  const [topic, setTopic] = useState('');
  const [selectedDocId, setSelectedDocId] = useState(
    initialDoc?.id || documents[0]?.id || ''
  );
  const [difficulty, setDifficulty] = useState('Beginner');
  const [numQuestions, setNumQuestions] = useState(5);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [visibleQuestionIds, setVisibleQuestionIds] = useState(null);

  const activeDoc = documents.find((d) => d.id === selectedDocId) || null;

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (sourceType === 'topic' && !topic.trim()) {
      setError('Please enter a topic for your quiz.');
      return;
    }
    if (sourceType === 'document' && !activeDoc) {
      setError('Please upload a document first in Document Learning.');
      return;
    }

    setLoading(true);
    setError('');
    setSubmitted(false);
    setAnswers({});
    setVisibleQuestionIds(null);

    try {
      const res = await generateQuiz({
        topic: sourceType === 'topic' ? topic.trim() : undefined,
        document_text: sourceType === 'document' ? activeDoc.extractedText : undefined,
        document_name: sourceType === 'document' ? activeDoc.filename : undefined,
        difficulty,
        num_questions: Number(numQuestions),
      });
      setQuiz(res);
    } catch (err) {
      setError(err.message || 'Unable to generate quiz.');
    } finally {
      setLoading(false);
    }
  };

  const questionsToShow = quiz
    ? visibleQuestionIds
      ? quiz.questions.filter((q) => visibleQuestionIds.has(q.id))
      : quiz.questions
    : [];

  const handleSubmitQuiz = () => {
    if (!quiz) return;
    let score = 0;
    const missedTopics = [];

    questionsToShow.forEach((q) => {
      if (answers[q.id] === q.correct_index) {
        score += 1;
      } else if (q.topic_tag) {
        missedTopics.push(q.topic_tag);
      }
    });

    setSubmitted(true);
    recordQuizResult({
      title: quiz.title,
      difficulty: quiz.difficulty,
      score,
      total: questionsToShow.length,
      missedTopics,
    });
    notify(`Quiz submitted: ${score}/${questionsToShow.length} correct!`);
  };

  const handleRetryIncorrect = () => {
    if (!quiz) return;
    const incorrectIds = new Set(
      questionsToShow
        .filter((q) => answers[q.id] !== q.correct_index)
        .map((q) => q.id)
    );
    if (incorrectIds.size === 0) return;

    const cleared = { ...answers };
    incorrectIds.forEach((id) => {
      delete cleared[id];
    });
    setAnswers(cleared);
    setVisibleQuestionIds(incorrectIds);
    setSubmitted(false);
  };

  const scoreCount = submitted
    ? questionsToShow.filter((q) => answers[q.id] === q.correct_index).length
    : 0;

  return (
    <div className="space-y-5">
      {/* Generator Form */}
      <form
        onSubmit={handleGenerate}
        className="rounded-2xl border border-[#294635]/10 bg-white/85 p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSourceType('topic')}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              sourceType === 'topic'
                ? 'bg-[#294635] text-[#F7F5EF]'
                : 'bg-[#EEE9DD]/75 text-[#4B5A51]'
            }`}
          >
            From Topic
          </button>
          <button
            type="button"
            onClick={() => setSourceType('document')}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              sourceType === 'document'
                ? 'bg-[#294635] text-[#F7F5EF]'
                : 'bg-[#EEE9DD]/75 text-[#4B5A51]'
            }`}
          >
            From Uploaded Document ({documents.length})
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          {sourceType === 'topic' ? (
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., Binary Search Trees, Photosynthesis, HTTP..."
              className="sm:col-span-2 rounded-xl border border-[#294635]/15 bg-[#F7F5EF]/60 px-3.5 py-2.5 text-xs outline-none focus:border-[#294635] focus:bg-white"
            />
          ) : (
            <select
              value={selectedDocId}
              onChange={(e) => setSelectedDocId(e.target.value)}
              className="sm:col-span-2 rounded-xl border border-[#294635]/15 bg-[#F7F5EF]/60 px-3 py-2.5 text-xs outline-none"
            >
              {documents.length === 0 ? (
                <option value="">No documents uploaded yet</option>
              ) : (
                documents.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.filename}
                  </option>
                ))
              )}
            </select>
          )}

          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            aria-label="Difficulty"
            className="rounded-xl border border-[#294635]/15 bg-[#F7F5EF]/60 px-3 py-2.5 text-xs outline-none"
          >
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>

          <select
            value={numQuestions}
            onChange={(e) => setNumQuestions(Number(e.target.value))}
            aria-label="Number of questions"
            className="rounded-xl border border-[#294635]/15 bg-[#F7F5EF]/60 px-3 py-2.5 text-xs outline-none"
          >
            <option value={3}>3 Questions</option>
            <option value={5}>5 Questions</option>
            <option value={8}>8 Questions</option>
          </select>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-[#294635] px-5 py-2.5 text-xs font-semibold text-[#F7F5EF] hover:bg-[#1f3628] disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {loading ? 'Generating Quiz...' : 'Generate Quiz'}
          </button>
        </div>
      </form>

      {/* Active Quiz */}
      {quiz && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#EEE9DD]/75 px-5 py-3.5">
            <div>
              <h3 className="text-sm font-bold text-[#1F2A24]">{quiz.title}</h3>
              <p className="text-[11px] text-[#5C6B61]">
                {questionsToShow.length} questions • {quiz.difficulty}
                {quiz.notice ? ' • Demo Mode' : ''}
              </p>
            </div>
            {submitted && (
              <div className="flex items-center gap-3">
                <span className="rounded-full bg-[#294635] px-3.5 py-1 text-xs font-bold text-[#F7F5EF]">
                  Score: {scoreCount} / {questionsToShow.length} (
                  {Math.round((scoreCount / questionsToShow.length) * 100)}%)
                </span>
                {scoreCount < questionsToShow.length && (
                  <button
                    type="button"
                    onClick={handleRetryIncorrect}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#7966A9] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#675596]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Retry Incorrect
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="space-y-3">
            {questionsToShow.map((q, idx) => {
              const chosen = answers[q.id];
              const isCorrect = chosen === q.correct_index;

              return (
                <div
                  key={q.id}
                  className="rounded-2xl border border-[#294635]/10 bg-white/90 p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-[#1F2A24]">
                      {idx + 1}. {q.question}
                    </p>
                    <span className="shrink-0 rounded-full bg-[#E8E3F5] px-2.5 py-0.5 text-[10px] font-semibold text-[#4A3B73]">
                      {q.topic_tag}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {q.options.map((opt, optIdx) => {
                      const selected = chosen === optIdx;
                      let optStyle = 'border-[#294635]/15 bg-[#F7F5EF]/60 hover:bg-[#EEE9DD]/70';
                      if (submitted) {
                        if (optIdx === q.correct_index) {
                          optStyle = 'border-[#547D5C] bg-[#DCE9DC]/65 text-[#294635] font-semibold';
                        } else if (selected) {
                          optStyle = 'border-red-300 bg-red-50 text-red-800';
                        }
                      } else if (selected) {
                        optStyle = 'border-[#294635] bg-[#294635] text-[#F7F5EF] font-semibold';
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={submitted}
                          onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                          className={`rounded-xl border px-3.5 py-2.5 text-left text-xs transition ${optStyle}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>

                  {submitted && (
                    <div
                      className={`flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-xs ${
                        isCorrect
                          ? 'bg-[#DCE9DC]/55 text-[#294635]'
                          : 'bg-amber-50 text-amber-900'
                      }`}
                    >
                      {isCorrect ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#294635]" />
                      ) : (
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                      )}
                      <div>
                        <span className="font-semibold">
                          {isCorrect ? 'Correct! ' : 'Explanation: '}
                        </span>
                        {q.explanation}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {!submitted && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleSubmitQuiz}
                disabled={Object.keys(answers).length < questionsToShow.length}
                className="rounded-xl bg-[#294635] px-6 py-2.5 text-xs font-semibold text-[#F7F5EF] hover:bg-[#1f3628] disabled:opacity-50"
              >
                Submit Answers ({Object.keys(answers).length}/{questionsToShow.length})
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
