import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Edit3,
  Lock,
  LogOut,
  Plus,
  Send,
  Share2,
  UserMinus,
  UserPlus,
  X,
} from 'lucide-react';
import { useCollab } from '../../context/CollabContext';
import { useCampus } from '../../context/CampusContext';
import {
  createRoom,
  createSharedItem,
  fetchRoomMessages,
  fetchSharedItems,
  inviteToRoom,
  joinRoom,
  leaveRoom,
  removeRoomMember,
  respondToRequest,
  sendRoomMessage,
  updateSharedItem,
} from '../../services/collabApi';

export function StudyRoomsPanel({ selectedRoomId, onSelectRoomId }) {
  const {
    user,
    rooms,
    students,
    requests,
    onlineUserIds,
    refreshCollabData,
    subscribeWs,
    sendWsEvent,
  } = useCollab();
  const { notes, notify } = useCampus();

  const [form, setForm] = useState({
    name: '',
    subject: '',
    description: '',
    learning_goal: '',
    is_private: false,
  });
  const [messages, setMessages] = useState([]);
  const [sharedItems, setSharedItems] = useState([]);
  const [chatText, setChatText] = useState('');
  const [typingUser, setTypingUser] = useState(null);
  const [inviteUserId, setInviteUserId] = useState('');

  // Shared item creation/editing
  const [shareTitle, setShareTitle] = useState('');
  const [shareContent, setShareContent] = useState('');
  const [shareCanEdit, setShareCanEdit] = useState(true);
  const [editingItem, setEditingItem] = useState(null);

  const typingTimeoutRef = useRef(null);
  const activeRoom = rooms.find((r) => r.id === selectedRoomId) || null;

  useEffect(() => {
    if (!activeRoom || !activeRoom.is_member) {
      setMessages([]);
      setSharedItems([]);
      return undefined;
    }

    sendWsEvent({ type: 'subscribe_room', room_id: activeRoom.id });
    fetchRoomMessages(activeRoom.id).then((res) => setMessages(res.messages || [])).catch(() => {});
    fetchSharedItems(activeRoom.id).then((res) => setSharedItems(res.items || [])).catch(() => {});

    const unsub = subscribeWs((evt) => {
      if (evt.type === 'room_message' && evt.message?.room_id === activeRoom.id) {
        setMessages((prev) =>
          prev.some((m) => m.id === evt.message.id) ? prev : [...prev, evt.message]
        );
      } else if (evt.type === 'typing' && evt.room_id === activeRoom.id && evt.user_id !== user.id) {
        setTypingUser(evt.is_typing ? evt.user_name : null);
      } else if (evt.type === 'shared_update' && evt.item?.room_id === activeRoom.id) {
        setSharedItems((prev) => {
          const exists = prev.some((i) => i.id === evt.item.id);
          return exists
            ? prev.map((i) => (i.id === evt.item.id ? evt.item : i))
            : [evt.item, ...prev];
        });
      }
    });

    return () => {
      unsub();
      sendWsEvent({ type: 'unsubscribe_room', room_id: activeRoom.id });
    };
  }, [activeRoom?.id, activeRoom?.is_member, sendWsEvent, subscribeWs, user.id]);

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.subject.trim()) return;
    try {
      const res = await createRoom(form);
      await refreshCollabData();
      onSelectRoomId(res.room.id);
      setForm({ name: '', subject: '', description: '', learning_goal: '', is_private: false });
      notify('Study room created.');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleSendChat = async (e) => {
    e.preventDefault();
    if (!chatText.trim() || !activeRoom) return;
    try {
      await sendRoomMessage(activeRoom.id, chatText.trim());
      setChatText('');
      sendWsEvent({ type: 'typing', room_id: activeRoom.id, is_typing: false });
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleTyping = (val) => {
    setChatText(val);
    if (!activeRoom) return;
    sendWsEvent({ type: 'typing', room_id: activeRoom.id, is_typing: true });
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      sendWsEvent({ type: 'typing', room_id: activeRoom.id, is_typing: false });
    }, 1500);
  };

  const handleShareNote = async (e) => {
    e.preventDefault();
    if (!activeRoom || !shareTitle.trim() || !shareContent.trim()) return;
    try {
      if (editingItem) {
        await updateSharedItem(editingItem.id, {
          title: shareTitle.trim(),
          content_json: JSON.stringify({ text: shareContent }),
        });
        setEditingItem(null);
        notify('Shared item updated.');
      } else {
        await createSharedItem(activeRoom.id, {
          item_type: 'note',
          title: shareTitle.trim(),
          content_json: JSON.stringify({ text: shareContent }),
          can_edit: shareCanEdit,
        });
        notify('Shared note added to room workspace.');
      }
      setShareTitle('');
      setShareContent('');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      {/* Left: Create Room, Requests, Room List */}
      <div className="space-y-4">
        <form
          onSubmit={handleCreateRoom}
          className="rounded-2xl border border-[#294635]/10 bg-[#F7F5EF]/80 p-4 space-y-2.5"
        >
          <p className="text-xs font-bold text-[#294635]">Create Study Room</p>
          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            placeholder="Room Name (e.g., DSA Sprint)"
            className="w-full rounded-xl border border-[#294635]/15 bg-white px-3 py-2 text-xs outline-none"
            required
          />
          <input
            type="text"
            value={form.subject}
            onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
            placeholder="Subject (e.g., Computer Science)"
            className="w-full rounded-xl border border-[#294635]/15 bg-white px-3 py-2 text-xs outline-none"
            required
          />
          <input
            type="text"
            value={form.learning_goal}
            onChange={(e) => setForm((f) => ({ ...f, learning_goal: e.target.value }))}
            placeholder="Learning goal (optional)"
            className="w-full rounded-xl border border-[#294635]/15 bg-white px-3 py-2 text-xs outline-none"
          />
          <div className="flex items-center justify-between gap-2">
            <label className="inline-flex items-center gap-1.5 text-xs text-[#1F2A24] cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_private}
                onChange={(e) => setForm((f) => ({ ...f, is_private: e.target.checked }))}
                className="accent-[#7966A9]"
              />
              Private Room
            </label>
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-xl bg-[#294635] px-3.5 py-1.5 text-xs font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" /> Create
            </button>
          </div>
        </form>

        {/* Invites & Join Requests */}
        {(requests.invites.length > 0 || requests.join_requests.length > 0) && (
          <div className="rounded-2xl border border-[#7966A9]/25 bg-[#E8E3F5]/45 p-3.5 space-y-2">
            <p className="text-[11px] font-bold uppercase text-[#4A3B73]">
              Pending Invites & Requests
            </p>
            {requests.invites.map((inv) => (
              <div key={inv.id} className="flex items-center justify-between gap-2 rounded-xl bg-white p-2 text-xs">
                <span className="truncate">
                  Invite: <strong>{inv.room_name}</strong> ({inv.sender_name})
                </span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={async () => {
                      await respondToRequest(inv.id, 'accept');
                      await refreshCollabData();
                    }}
                    className="rounded-lg bg-[#547D5C] p-1 text-white"
                    aria-label="Accept invite"
                  >
                    <Check className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await respondToRequest(inv.id, 'reject');
                      await refreshCollabData();
                    }}
                    className="rounded-lg bg-red-100 p-1 text-red-700"
                    aria-label="Reject invite"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
            {requests.join_requests.map((req) => (
              <div key={req.id} className="flex items-center justify-between gap-2 rounded-xl bg-white p-2 text-xs">
                <span className="truncate">
                  <strong>{req.requester_name}</strong> → {req.room_name}
                </span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={async () => {
                      await respondToRequest(req.id, 'accept');
                      await refreshCollabData();
                    }}
                    className="rounded-lg bg-[#547D5C] p-1 text-white"
                    aria-label="Approve join request"
                  >
                    <Check className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await respondToRequest(req.id, 'reject');
                      await refreshCollabData();
                    }}
                    className="rounded-lg bg-red-100 p-1 text-red-700"
                    aria-label="Reject join request"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Rooms List */}
        <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
          {rooms.length === 0 ? (
            <p className="rounded-xl bg-[#F7F5EF] p-4 text-xs text-[#66756B]">
              No study rooms yet. Create the first room above!
            </p>
          ) : (
            rooms.map((r) => (
              <div
                key={r.id}
                className={`rounded-xl border p-3 transition ${
                  activeRoom?.id === r.id
                    ? 'border-[#294635] bg-white shadow-xs'
                    : 'border-[#294635]/10 bg-[#F7F5EF]/75'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectRoomId(r.id)}
                    className="text-left min-w-0 flex-1"
                  >
                    <div className="flex items-center gap-1.5">
                      {r.is_private ? <Lock className="h-3 w-3 text-[#7966A9]" /> : null}
                      <span className="truncate text-xs font-bold text-[#1F2A24]">{r.name}</span>
                    </div>
                    <p className="text-[10px] text-[#66756B]">
                      {r.subject} • {r.member_count} member{r.member_count === 1 ? '' : 's'}
                    </p>
                  </button>

                  {!r.is_member ? (
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await joinRoom(r.id);
                        await refreshCollabData();
                        notify(
                          res.status === 'request_sent'
                            ? 'Join request sent to room owner.'
                            : 'Joined study room!'
                        );
                      }}
                      className="rounded-lg bg-[#294635] px-2.5 py-1 text-[10px] font-semibold text-white"
                    >
                      {r.pending_status === 'pending'
                        ? 'Pending'
                        : r.is_private
                          ? 'Request'
                          : 'Join'}
                    </button>
                  ) : r.owner_id !== user.id ? (
                    <button
                      type="button"
                      onClick={async () => {
                        await leaveRoom(r.id);
                        await refreshCollabData();
                      }}
                      className="rounded-lg p-1 text-[#8A978E] hover:text-red-600"
                      title="Leave room"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Right: Active Room Chat + Members + Shared Workspace */}
      <div className="lg:col-span-2">
        {!activeRoom ? (
          <div className="flex h-full min-h-[320px] items-center justify-center rounded-2xl border border-[#294635]/10 bg-[#F7F5EF]/60 p-6 text-center text-xs text-[#66756B]">
            Select or join a study room (or click a 3D portal above) to enter live chat and shared notes.
          </div>
        ) : !activeRoom.is_member ? (
          <div className="flex h-full min-h-[320px] flex-col items-center justify-center rounded-2xl border border-[#294635]/10 bg-[#F7F5EF]/60 p-6 text-center">
            <p className="text-sm font-bold text-[#1F2A24]">{activeRoom.name}</p>
            <p className="mt-1 text-xs text-[#66756B]">
              {activeRoom.is_private
                ? 'This is a private study room. Request access to view chat and shared materials.'
                : 'Join this study room to collaborate with members.'}
            </p>
            <button
              type="button"
              onClick={async () => {
                await joinRoom(activeRoom.id);
                await refreshCollabData();
              }}
              className="mt-4 rounded-xl bg-[#294635] px-4 py-2 text-xs font-semibold text-white"
            >
              {activeRoom.is_private ? 'Request Access' : 'Join Study Room'}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Room Header + Members + Invite */}
            <div className="rounded-2xl border border-[#294635]/10 bg-white/90 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#1F2A24]">{activeRoom.name}</h3>
                  <p className="text-[11px] text-[#5C6B61]">
                    {activeRoom.subject}
                    {activeRoom.learning_goal ? ` • Goal: ${activeRoom.learning_goal}` : ''}
                  </p>
                </div>

                {students.length > 0 && (
                  <div className="flex items-center gap-1.5">
                    <select
                      value={inviteUserId}
                      onChange={(e) => setInviteUserId(e.target.value)}
                      aria-label="Invite student"
                      className="rounded-lg border border-[#294635]/15 bg-[#F7F5EF] px-2.5 py-1 text-[11px]"
                    >
                      <option value="">Invite student...</option>
                      {students.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.major})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={!inviteUserId}
                      onClick={async () => {
                        await inviteToRoom(activeRoom.id, Number(inviteUserId));
                        setInviteUserId('');
                        notify('Invitation sent.');
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#7966A9] px-2.5 py-1 text-[11px] font-semibold text-white disabled:opacity-50"
                    >
                      <UserPlus className="h-3 w-3" /> Invite
                    </button>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(activeRoom.members || []).map((m) => {
                  const isOnline = onlineUserIds.includes(m.id);
                  return (
                    <span
                      key={m.id}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#F7F5EF] px-2.5 py-1 text-[11px] font-medium text-[#1F2A24]"
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          isOnline ? 'bg-emerald-500' : 'bg-stone-300'
                        }`}
                      />
                      {m.name}
                      {m.role === 'owner' && (
                        <span className="text-[9px] font-bold text-[#7966A9]">Owner</span>
                      )}
                      {activeRoom.owner_id === user.id && m.id !== user.id && (
                        <button
                          type="button"
                          onClick={async () => {
                            await removeRoomMember(activeRoom.id, m.id);
                            await refreshCollabData();
                          }}
                          className="text-red-600 hover:opacity-80"
                          title="Remove member"
                        >
                          <UserMinus className="h-3 w-3" />
                        </button>
                      )}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Real-time Room Group Chat */}
            <div className="rounded-2xl border border-[#294635]/10 bg-white/90 p-4 space-y-3">
              <p className="text-xs font-bold text-[#294635]">Live Room Chat</p>
              <div className="max-h-52 space-y-2 overflow-y-auto rounded-xl bg-[#F7F5EF]/75 p-3">
                {messages.length === 0 ? (
                  <p className="text-center text-xs text-[#66756B]">
                    No messages yet. Say hello to start studying together!
                  </p>
                ) : (
                  messages.map((m) => {
                    const mine = m.sender_id === user.id;
                    return (
                      <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                        <span className="text-[10px] text-[#66756B]">
                          {m.sender_name} • {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        <div
                          className={`mt-0.5 max-w-[82%] rounded-2xl px-3 py-2 text-xs ${
                            mine ? 'bg-[#294635] text-white' : 'bg-white text-[#1F2A24] border border-[#294635]/10'
                          }`}
                        >
                          {m.content}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
              {typingUser && (
                <p className="text-[11px] italic text-[#7966A9]">{typingUser} is typing...</p>
              )}
              <form onSubmit={handleSendChat} className="flex gap-2">
                <input
                  type="text"
                  value={chatText}
                  onChange={(e) => handleTyping(e.target.value)}
                  placeholder="Message the study room..."
                  className="flex-1 rounded-xl border border-[#294635]/15 bg-[#F7F5EF]/60 px-3.5 py-2 text-xs outline-none focus:bg-white"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-[#294635] px-4 py-2 text-white hover:bg-[#1f3628]"
                  aria-label="Send message"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>

            {/* Collaborative Shared Notes & Resources */}
            <div className="rounded-2xl border border-[#294635]/10 bg-white/90 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#294635]">
                  <Share2 className="h-3.5 w-3.5 text-[#547D5C]" />
                  Collaborative Workspace ({sharedItems.length})
                </p>
                {notes.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const n = notes[0];
                      setShareTitle(n.title);
                      setShareContent((n.content || '').replace(/<[^>]+>/g, ' ').trim());
                    }}
                    className="text-[11px] font-semibold text-[#7966A9] hover:underline"
                  >
                    Import latest personal note
                  </button>
                )}
              </div>

              <form onSubmit={handleShareNote} className="space-y-2 rounded-xl bg-[#F7F5EF]/80 p-3">
                <input
                  type="text"
                  value={shareTitle}
                  onChange={(e) => setShareTitle(e.target.value)}
                  placeholder="Shared note title..."
                  className="w-full rounded-lg border border-[#294635]/15 bg-white px-3 py-1.5 text-xs outline-none"
                />
                <textarea
                  rows={2}
                  value={shareContent}
                  onChange={(e) => setShareContent(e.target.value)}
                  placeholder="Collaborative study notes or outline..."
                  className="w-full rounded-lg border border-[#294635]/15 bg-white px-3 py-1.5 text-xs outline-none"
                />
                <div className="flex items-center justify-between">
                  {!editingItem ? (
                    <label className="inline-flex items-center gap-1.5 text-[11px] text-[#4B5A51]">
                      <input
                        type="checkbox"
                        checked={shareCanEdit}
                        onChange={(e) => setShareCanEdit(e.target.checked)}
                        className="accent-[#294635]"
                      />
                      Allow room members to edit
                    </label>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingItem(null);
                        setShareTitle('');
                        setShareContent('');
                      }}
                      className="text-[11px] text-[#66756B] underline"
                    >
                      Cancel edit
                    </button>
                  )}
                  <button
                    type="submit"
                    className="rounded-lg bg-[#547D5C] px-3 py-1.5 text-[11px] font-semibold text-white"
                  >
                    {editingItem ? 'Save Shared Edit' : 'Share to Room'}
                  </button>
                </div>
              </form>

              <div className="space-y-2 max-h-48 overflow-y-auto">
                {sharedItems.map((item) => {
                  let text = '';
                  try {
                    text = JSON.parse(item.content_json).text || item.content_json;
                  } catch {
                    text = item.content_json;
                  }
                  const canModify = item.owner_id === user.id || Boolean(item.can_edit);
                  return (
                    <div key={item.id} className="rounded-xl border border-[#294635]/10 bg-[#FBF9F4] p-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#1F2A24]">{item.title}</span>
                        {canModify && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingItem(item);
                              setShareTitle(item.title);
                              setShareContent(text);
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#294635] hover:underline"
                          >
                            <Edit3 className="h-3 w-3" /> Edit
                          </button>
                        )}
                      </div>
                      <p className="mt-1 text-[#4B5A51] whitespace-pre-wrap">{text}</p>
                      <p className="mt-1.5 text-[10px] text-[#66756B]">
                        Created by {item.owner_name} • Last edited by {item.modified_by_name}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
