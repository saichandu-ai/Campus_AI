import { useEffect, useRef, useState } from 'react';
import { MessageCircle, Send } from 'lucide-react';
import { useCollab } from '../../context/CollabContext';
import { useCampus } from '../../context/CampusContext';
import { fetchDmHistory, sendDmMessage } from '../../services/collabApi';

export function DirectMessagesPanel() {
  const {
    user,
    students,
    onlineUserIds,
    unreadDm,
    setUnreadDm,
    subscribeWs,
    sendWsEvent,
  } = useCollab();
  const { notify } = useCampus();

  const [peerId, setPeerId] = useState(students[0]?.id || null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [typingFromPeer, setTypingFromPeer] = useState(false);
  const typingTimer = useRef(null);

  const activePeer = students.find((s) => s.id === peerId) || null;

  useEffect(() => {
    if (!activePeer) {
      setMessages([]);
      return undefined;
    }

    fetchDmHistory(activePeer.id)
      .then((res) => {
        setMessages(res.messages || []);
        setUnreadDm((prev) => {
          const next = { ...prev };
          delete next[String(activePeer.id)];
          return next;
        });
      })
      .catch(() => {});

    const unsub = subscribeWs((evt) => {
      if (evt.type === 'dm_message' && evt.message) {
        const m = evt.message;
        const involvesPeer =
          (m.sender_id === activePeer.id && m.receiver_id === user.id) ||
          (m.sender_id === user.id && m.receiver_id === activePeer.id);
        if (involvesPeer) {
          setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
        }
      } else if (evt.type === 'typing' && evt.from_user_id === activePeer.id) {
        setTypingFromPeer(Boolean(evt.is_typing));
      }
    });

    return unsub;
  }, [activePeer?.id, user.id, subscribeWs, setUnreadDm]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!activePeer || !text.trim()) return;
    try {
      await sendDmMessage(activePeer.id, text.trim());
      setText('');
      sendWsEvent({ type: 'typing', to_user_id: activePeer.id, is_typing: false });
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      {/* Students List */}
      <div className="space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#5C6B61]">
          Students ({students.length})
        </p>
        {students.length === 0 ? (
          <p className="rounded-xl bg-[#F7F5EF] p-4 text-xs text-[#66756B]">
            No other student accounts registered yet. Register a second student account to test 1-to-1 chat.
          </p>
        ) : (
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {students.map((s) => {
              const online = onlineUserIds.includes(s.id);
              const unread = unreadDm[String(s.id)] || 0;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setPeerId(s.id)}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl border p-3 text-left transition ${
                    activePeer?.id === s.id
                      ? 'border-[#294635] bg-white shadow-xs'
                      : 'border-[#294635]/10 bg-[#F7F5EF]/75 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                        online ? 'bg-emerald-500' : 'bg-stone-300'
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[#1F2A24]">{s.name}</p>
                      <p className="truncate text-[10px] text-[#66756B]">
                        {online ? 'Online' : 'Offline'} • {s.major}
                      </p>
                    </div>
                  </div>
                  {unread > 0 && (
                    <span className="rounded-full bg-[#7966A9] px-2 py-0.5 text-[10px] font-bold text-white">
                      {unread}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Chat Thread */}
      <div className="lg:col-span-2">
        {!activePeer ? (
          <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-[#294635]/10 bg-[#F7F5EF]/60 p-6 text-center">
            <MessageCircle className="h-8 w-8 text-[#547D5C]" />
            <p className="mt-2 text-xs text-[#66756B]">Select a student to start 1-to-1 messaging.</p>
          </div>
        ) : (
          <div className="flex h-[420px] flex-col rounded-2xl border border-[#294635]/10 bg-white/90 p-4">
            <div className="flex items-center justify-between border-b border-[#294635]/10 pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#1F2A24]">{activePeer.name}</h3>
                <p className="text-[11px] text-[#5C6B61]">
                  {onlineUserIds.includes(activePeer.id) ? 'Online now' : 'Offline'} • {activePeer.major}
                </p>
              </div>
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto py-3">
              {messages.length === 0 ? (
                <p className="py-10 text-center text-xs text-[#66756B]">
                  No messages yet. Say hi to {activePeer.name}!
                </p>
              ) : (
                messages.map((m) => {
                  const mine = m.sender_id === user.id;
                  return (
                    <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                      <div
                        className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs ${
                          mine ? 'bg-[#294635] text-white' : 'bg-[#F7F5EF] text-[#1F2A24]'
                        }`}
                      >
                        {m.content}
                      </div>
                      <span className="mt-0.5 text-[10px] text-[#66756B]">
                        {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  );
                })
              )}
            </div>

            {typingFromPeer && (
              <p className="pb-1 text-[11px] italic text-[#7966A9]">
                {activePeer.name} is typing...
              </p>
            )}

            <form onSubmit={handleSend} className="flex gap-2 border-t border-[#294635]/10 pt-3">
              <input
                type="text"
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  sendWsEvent({ type: 'typing', to_user_id: activePeer.id, is_typing: true });
                  clearTimeout(typingTimer.current);
                  typingTimer.current = setTimeout(() => {
                    sendWsEvent({ type: 'typing', to_user_id: activePeer.id, is_typing: false });
                  }, 1500);
                }}
                placeholder={`Message ${activePeer.name}...`}
                className="flex-1 rounded-xl border border-[#294635]/15 bg-[#F7F5EF]/60 px-3.5 py-2 text-xs outline-none focus:bg-white"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#294635] px-4 py-2 text-white hover:bg-[#1f3628]"
                aria-label="Send direct message"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
