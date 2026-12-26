import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, Loader2, Send, Sparkles } from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { sendChatMessage } from '../../services/api';

const QUICK_PROMPTS = [
  'Give me a 25-min study plan',
  'Explain Big-O notation simply',
  'Tips to stay focused today',
];

export function DashboardAssistantWidget() {
  const { backendHealth, preferences } = useCampus();
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');

  const handleAsk = async (promptText) => {
    const q = (promptText ?? question).trim();
    if (!q || loading) return;

    setLoading(true);
    setError('');
    if (!promptText) setQuestion('');

    try {
      const res = await sendChatMessage({
        message: q,
        history: [],
        context: `Student: ${preferences.studentName || 'Student'}`,
      });
      setAnswer(res.reply);
    } catch (err) {
      setError(err.message || 'Unable to reach AI Assistant backend.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="campus-card flex flex-col justify-between rounded-2xl p-6">
      <div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#7966A9]/15 text-[#7966A9]">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#1F2A24]">AI Assistant</h3>
              <p className="text-[11px] text-[#66756B]">
                {backendHealth.loading
                  ? 'Connecting...'
                  : !backendHealth.online
                    ? 'Backend Offline'
                    : backendHealth.mode === 'live'
                      ? 'Gemini Live'
                      : 'Demo Mode'}{' '}
                • Quick Ask
              </p>
            </div>
          </div>
          <Link
            to="/assistant"
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-[#294635] transition hover:bg-[#EEE9DD]"
          >
            Full chat <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Quick Prompts */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => handleAsk(prompt)}
              disabled={loading}
              className="rounded-full border border-[#7966A9]/20 bg-[#E8E3F5]/55 px-3 py-1 text-[11px] font-medium text-[#4A3B73] transition hover:bg-[#E8E3F5]"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Response / Loading / Empty Area */}
        <div className="mt-4 min-h-[96px] max-h-40 overflow-y-auto rounded-xl border border-[#294635]/10 bg-[#F7F5EF]/80 p-3.5 text-xs leading-relaxed text-[#1F2A24]">
          {loading ? (
            <div className="flex items-center gap-2 text-[#547D5C]">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Buddy is thinking...</span>
            </div>
          ) : error ? (
            <div className="flex items-start gap-2 text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : answer ? (
            <p className="whitespace-pre-wrap">{answer}</p>
          ) : (
            <p className="text-[#66756B]">
              Ask Buddy a study question or pick a quick prompt above to get an instant explanation.
            </p>
          )}
        </div>
      </div>

      {/* Quick Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleAsk();
        }}
        className="mt-4 flex items-center gap-2"
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask Buddy anything..."
          className="flex-1 rounded-xl border border-[#294635]/15 bg-white px-3.5 py-2.5 text-xs text-[#1F2A24] outline-none focus:border-[#7966A9]"
        />
        <button
          type="submit"
          disabled={loading || !question.trim()}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#7966A9] text-white transition hover:bg-[#675596] disabled:opacity-50"
          aria-label="Send quick question"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
