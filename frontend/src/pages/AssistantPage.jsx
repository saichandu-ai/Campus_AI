import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Bot,
  Code2,
  FileText,
  GraduationCap,
  HelpCircle,
  History,
  Info,
  Lightbulb,
  Loader2,
  Send,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { sendChatMessage } from '../services/api';
import { generateId } from '../services/storage';
import { DocumentLearningPanel } from '../components/learning/DocumentLearningPanel';
import { QuizPanel } from '../components/learning/QuizPanel';
import { LearningHistoryPanel } from '../components/learning/LearningHistoryPanel';

const LEARNING_MODES = [
  {
    id: 'learn',
    label: 'Learn Mode',
    icon: Lightbulb,
    description: 'Concepts from the basics with analogies & examples',
    prompts: [
      'Explain recursion in simple English with a real-life analogy',
      'Break down how HTTP & REST APIs work step by step',
    ],
  },
  {
    id: 'practice',
    label: 'Practice Mode',
    icon: HelpCircle,
    description: 'Practice questions, hints before solutions & feedback',
    prompts: [
      'Give me a beginner practice problem on Python dictionaries (hint first!)',
      'Quiz me on Big-O time complexity with 1 question at a time',
    ],
  },
  {
    id: 'exam',
    label: 'Exam Prep',
    icon: GraduationCap,
    description: 'Short/long-answer drills & revision summaries',
    prompts: [
      'Create a concise revision summary & 3 exam questions on Operating Systems',
      'Give me a 5-mark long-answer practice question on DBMS normalization',
    ],
  },
  {
    id: 'coding',
    label: 'Coding Mentor',
    icon: Code2,
    description: 'Logic before code, progressive hints, bug & complexity review',
    prompts: [
      'Explain the logic for Two Sum before showing any code',
      'Review this bug: why does my binary search loop infinitely?',
    ],
  },
];

export function AssistantPage() {
  const { backendHealth, preferences, quizResults, saveLearningSession, saveNote, notify } = useCampus();

  const [activeTab, setActiveTab] = useState('chat'); // 'chat' | 'documents' | 'quiz' | 'history'
  const [mode, setMode] = useState('learn');
  const [level, setLevel] = useState('Beginner');
  const [attachedDoc, setAttachedDoc] = useState(null);
  const [quizSeedDoc, setQuizSeedDoc] = useState(null);

  const [sessionId, setSessionId] = useState(() => generateId('learn'));
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [demoNotice, setDemoNotice] = useState('');

  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const activeModeCfg = LEARNING_MODES.find((m) => m.id === mode) || LEARNING_MODES[0];

  const handleSend = async (promptText, overrideMode = null) => {
    const text = (promptText ?? input).trim();
    if (!text || loading) return;

    const effectiveMode = overrideMode || mode;
    if (overrideMode) setMode(overrideMode);

    const userMsg = { role: 'user', content: text };
    const nextHistory = [...messages, userMsg];

    setMessages(nextHistory);
    setInput('');
    setError('');
    setLoading(true);

    const recentMissed = quizResults
      .flatMap((q) => q.missedTopics || [])
      .slice(0, 5);
    const contextParts = [
      `Student: ${preferences.studentName || 'Student'}`,
      `Major: ${preferences.university || 'General'}`,
    ];
    if (recentMissed.length > 0) {
      contextParts.push(`Recent missed quiz topics: ${recentMissed.join(', ')}`);
    }

    try {
      const response = await sendChatMessage({
        message: text,
        history: messages.map((m) => ({ role: m.role, content: m.content })),
        context: contextParts.join(' | '),
        mode: effectiveMode,
        level,
        document_text: attachedDoc?.extractedText || null,
        document_name: attachedDoc?.filename || null,
      });

      if (response.notice) {
        setDemoNotice(response.notice);
      }

      const updatedMessages = [
        ...nextHistory,
        { role: 'assistant', content: response.reply, mode: response.mode },
      ];
      setMessages(updatedMessages);

      saveLearningSession({
        id: sessionId,
        title: nextHistory[0]?.content || 'Study Session',
        mode: effectiveMode,
        level,
        messages: updatedMessages,
        documentName: attachedDoc?.filename || null,
      });
    } catch (err) {
      setError(err.message || 'Unable to reach Buddy AI Tutor.');
    } finally {
      setLoading(false);
    }
  };

  const handleNewSession = () => {
    setSessionId(generateId('learn'));
    setMessages([]);
    setError('');
  };

  return (
    <div className="space-y-5 animate-campus-enter">
      {/* Top Workspace Tabs */}
      <div className="campus-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-3.5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEE9DD]/85 p-1">
            <img
              src="/assets/3d/mascot-companion.webp"
              alt="Buddy AI"
              className="h-8 w-auto object-contain"
            />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-bold text-[#1F2A24]">
              Buddy • AI Learning Environment
            </h2>
            <p className="text-[11px] text-[#66756B]">
              {backendHealth.loading
                ? 'Connecting to CampusAI backend...'
                : !backendHealth.online
                  ? 'Backend Offline • Reconnecting...'
                  : backendHealth.mode === 'live'
                    ? `Gemini Live (${backendHealth.model})`
                    : 'Demo Mode • FastAPI Connected'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-[#EEE9DD]/80 p-1">
          {[
            { id: 'chat', label: 'AI Tutor', icon: Bot },
            { id: 'documents', label: 'Documents', icon: FileText },
            { id: 'quiz', label: 'Quiz Generator', icon: Sparkles },
            { id: 'history', label: 'History & Insights', icon: History },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  activeTab === tab.id
                    ? 'bg-[#294635] text-[#F7F5EF] shadow-xs'
                    : 'text-[#4B5A51] hover:text-[#294635]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: AI TUTOR CHAT WITH 4 SMART LEARNING MODES */}
      {activeTab === 'chat' && (
        <div className="campus-card flex h-[calc(100vh-14.5rem)] min-h-[500px] flex-col overflow-hidden rounded-3xl">
          {/* Mode & Level Selector Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#294635]/10 bg-[#FBF9F4]/90 px-5 py-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {LEARNING_MODES.map((m) => {
                const Icon = m.icon;
                const active = mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMode(m.id)}
                    title={m.description}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'bg-[#294635] text-[#F7F5EF] shadow-xs'
                        : 'bg-white/85 text-[#4B5A51] border border-[#294635]/10 hover:bg-[#EEE9DD]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                aria-label="Explanation depth level"
                className="rounded-xl border border-[#294635]/15 bg-white px-3 py-1.5 text-xs font-semibold text-[#294635] outline-none"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>

              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleNewSession}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#294635]/15 bg-white px-3 py-1.5 text-xs font-medium text-[#5C6B61] hover:bg-[#EEE9DD]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  New Chat
                </button>
              )}
            </div>
          </div>

          {/* Attached Document Banner */}
          {attachedDoc && (
            <div className="flex items-center justify-between gap-2 border-b border-[#547D5C]/20 bg-[#DCE9DC]/55 px-5 py-2 text-xs text-[#294635]">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <BookOpen className="h-3.5 w-3.5" />
                Grounding answers in uploaded material: <strong>{attachedDoc.filename}</strong>
              </span>
              <button
                type="button"
                onClick={() => setAttachedDoc(null)}
                className="rounded-lg p-1 hover:bg-white/60"
                aria-label="Detach document"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Demo Mode Notice */}
          {(demoNotice || (backendHealth.online && backendHealth.mode === 'demo')) && (
            <div className="flex items-center gap-2 border-b border-[#7966A9]/20 bg-[#E8E3F5]/65 px-5 py-2 text-xs text-[#4A3B73]">
              <Info className="h-4 w-4 shrink-0" />
              <span>
                {demoNotice ||
                  'Demo Mode active: Configure GEMINI_API_KEY in backend/.env for live Gemini tutoring.'}
              </span>
            </div>
          )}

          {/* Messages */}
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <img
                  src="/assets/3d/mascot-companion.webp"
                  alt="Buddy AI Tutor"
                  className="h-24 w-auto object-contain drop-shadow-sm animate-campus-float"
                />
                <span className="mt-3 rounded-full bg-[#E8E3F5] px-3 py-0.5 text-[11px] font-semibold text-[#4A3B73]">
                  {activeModeCfg.label} • {level}
                </span>
                <h3 className="mt-2 text-base font-bold text-[#1F2A24]">
                  {activeModeCfg.description}
                </h3>
                <div className="mt-5 grid max-w-2xl grid-cols-1 gap-2 sm:grid-cols-2">
                  {activeModeCfg.prompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => handleSend(prompt)}
                      className="rounded-xl border border-[#294635]/12 bg-[#F7F5EF] px-4 py-3 text-left text-xs font-medium text-[#294635] transition hover:border-[#547D5C] hover:bg-[#EEE9DD]/70"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg, idx) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={idx}
                    className={`flex items-start gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isUser && (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#294635] text-[#F7F5EF]">
                        <Bot className="h-4 w-4" />
                      </div>
                    )}
                    <div
                      className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                        isUser
                          ? 'bg-[#294635] text-[#F7F5EF]'
                          : 'border border-[#294635]/10 bg-[#F7F5EF] text-[#1F2A24]'
                      }`}
                    >
                      <div>{msg.content}</div>
                      {!isUser && (
                        <button
                          type="button"
                          onClick={() => {
                            saveNote({
                              title: `Buddy Note: ${(messages[idx - 1]?.content || 'Study Insight').slice(0, 40)}`,
                              content: `<p>${msg.content.replace(/\n/g, '<br/>')}</p>`,
                              folder: 'Buddy AI Notes',
                              tags: [mode, level],
                            });
                            notify('Saved response to Notes Studio.');
                          }}
                          className="mt-2 inline-flex items-center gap-1 rounded-lg bg-white/80 px-2.5 py-1 text-[10px] font-semibold text-[#294635] hover:bg-white"
                        >
                          <BookOpen className="h-3 w-3" /> Save to Notes
                        </button>
                      )}
                    </div>
                    {isUser && (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#EEE9DD] text-[#294635]">
                        <User className="h-4 w-4" />
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {loading && (
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#294635] text-[#F7F5EF]">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="inline-flex items-center gap-2 rounded-2xl border border-[#294635]/10 bg-[#F7F5EF] px-4 py-2.5 text-xs font-medium text-[#547D5C]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Buddy is preparing your {activeModeCfg.label.toLowerCase()} response...
                </div>
              </div>
            )}

            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="border-t border-[#294635]/10 bg-[#FBF9F4]/90 p-4"
          >
            <div className="flex items-center gap-2.5">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={`Ask Buddy in ${activeModeCfg.label} (${level})...`}
                className="flex-1 rounded-xl border border-[#294635]/15 bg-white px-4 py-3 text-sm text-[#1F2A24] outline-none focus:border-[#294635]"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="inline-flex items-center gap-2 rounded-xl bg-[#294635] px-5 py-3 text-sm font-semibold text-[#F7F5EF] shadow-sm hover:bg-[#1f3628] disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                <span className="hidden sm:inline">Send</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 2: DOCUMENT LEARNING */}
      {activeTab === 'documents' && (
        <div className="campus-card rounded-3xl p-6">
          <DocumentLearningPanel
            onAttachToChat={(doc) => {
              setAttachedDoc(doc);
              setActiveTab('chat');
            }}
            onCreateQuizFromDoc={(doc) => {
              setQuizSeedDoc(doc);
              setActiveTab('quiz');
            }}
          />
        </div>
      )}

      {/* TAB 3: AI QUIZ GENERATOR */}
      {activeTab === 'quiz' && (
        <div className="campus-card rounded-3xl p-6">
          <QuizPanel initialDoc={quizSeedDoc} />
        </div>
      )}

      {/* TAB 4: LEARNING HISTORY & RECOMMENDATIONS */}
      {activeTab === 'history' && (
        <div className="campus-card rounded-3xl p-6">
          <LearningHistoryPanel
            onRevisitSession={(session) => {
              setSessionId(session.id);
              setMode(session.mode || 'learn');
              setLevel(session.level || 'Beginner');
              setMessages(session.messages || []);
              setActiveTab('chat');
            }}
            onRunRecommendation={(prompt, targetMode) => {
              setActiveTab('chat');
              handleSend(prompt, targetMode);
            }}
            onOpenQuizTab={() => setActiveTab('quiz')}
          />
        </div>
      )}
    </div>
  );
}
