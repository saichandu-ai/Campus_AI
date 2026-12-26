import { useEffect, useMemo, useState } from 'react';
import { Flag, Megaphone, Plus, Search, Trash2, Users } from 'lucide-react';
import { useCollab } from '../../context/CollabContext';
import { useCampus } from '../../context/CampusContext';
import {
  createGroup,
  createGroupPost,
  deleteGroupPost,
  fetchGroupPosts,
  joinGroup,
  leaveGroup,
  reportContent,
} from '../../services/collabApi';

export function CommunityPanel() {
  const { user, groups, refreshCollabData } = useCollab();
  const { notify } = useCampus();

  const [selectedId, setSelectedId] = useState(groups[0]?.id || null);
  const [search, setSearch] = useState('');
  const [groupForm, setGroupForm] = useState({ name: '', topic: '', description: '' });
  const [posts, setPosts] = useState([]);
  const [postForm, setPostForm] = useState({
    post_type: 'discussion',
    title: '',
    content: '',
  });

  const activeGroup = groups.find((g) => g.id === selectedId) || null;

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    return groups.filter(
      (g) => !q || `${g.name} ${g.topic} ${g.description}`.toLowerCase().includes(q)
    );
  }, [groups, search]);

  useEffect(() => {
    if (!activeGroup) {
      setPosts([]);
      return;
    }
    fetchGroupPosts(activeGroup.id).then((res) => setPosts(res.posts || [])).catch(() => {});
  }, [activeGroup?.id]);

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!groupForm.name.trim() || !groupForm.topic.trim()) return;
    try {
      const res = await createGroup(groupForm);
      await refreshCollabData();
      setSelectedId(res.group.id);
      setGroupForm({ name: '', topic: '', description: '' });
      notify('Study group created.');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!activeGroup || !postForm.title.trim() || !postForm.content.trim()) return;
    try {
      const res = await createGroupPost(activeGroup.id, postForm);
      setPosts((prev) => [res.post, ...prev]);
      setPostForm({ post_type: 'discussion', title: '', content: '' });
      notify('Posted to community.');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      {/* Left: Discover & Create Groups */}
      <div className="space-y-4">
        <form
          onSubmit={handleCreateGroup}
          className="rounded-2xl border border-[#294635]/10 bg-[#F7F5EF]/80 p-4 space-y-2"
        >
          <p className="text-xs font-bold text-[#294635]">Create Study Group</p>
          <input
            type="text"
            value={groupForm.name}
            onChange={(e) => setGroupForm((f) => ({ ...f, name: e.target.value }))}
            placeholder="Group Name"
            className="w-full rounded-xl border border-[#294635]/15 bg-white px-3 py-2 text-xs outline-none"
            required
          />
          <input
            type="text"
            value={groupForm.topic}
            onChange={(e) => setGroupForm((f) => ({ ...f, topic: e.target.value }))}
            placeholder="Topic (e.g., AI/ML, Calculus)"
            className="w-full rounded-xl border border-[#294635]/15 bg-white px-3 py-2 text-xs outline-none"
            required
          />
          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-1 rounded-xl bg-[#294635] px-3 py-2 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" /> Create Group
          </button>
        </form>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#66756B]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter groups by topic..."
            className="w-full rounded-xl border border-[#294635]/15 bg-white py-2 pl-8 pr-3 text-xs outline-none"
          />
        </div>

        <div className="space-y-2 max-h-72 overflow-y-auto">
          {filteredGroups.map((g) => (
            <div
              key={g.id}
              className={`flex items-center justify-between gap-2 rounded-xl border p-3 ${
                activeGroup?.id === g.id
                  ? 'border-[#294635] bg-white shadow-xs'
                  : 'border-[#294635]/10 bg-[#F7F5EF]/75'
              }`}
            >
              <button
                type="button"
                onClick={() => setSelectedId(g.id)}
                className="text-left min-w-0 flex-1"
              >
                <p className="truncate text-xs font-bold text-[#1F2A24]">{g.name}</p>
                <p className="text-[10px] text-[#66756B]">
                  {g.topic} • {g.member_count} members
                </p>
              </button>
              {!g.is_member ? (
                <button
                  type="button"
                  onClick={async () => {
                    await joinGroup(g.id);
                    await refreshCollabData();
                    notify(`Joined ${g.name}.`);
                  }}
                  className="rounded-lg bg-[#294635] px-2.5 py-1 text-[10px] font-semibold text-white"
                >
                  Join
                </button>
              ) : g.owner_id !== user.id ? (
                <button
                  type="button"
                  onClick={async () => {
                    await leaveGroup(g.id);
                    await refreshCollabData();
                  }}
                  className="rounded-lg bg-[#EEE9DD] px-2.5 py-1 text-[10px] font-semibold text-[#4B5A51]"
                >
                  Leave
                </button>
              ) : null}
            </div>
          ))}
        </div>
      </div>

      {/* Right: Discussions & Announcements */}
      <div className="lg:col-span-2 space-y-4">
        {!activeGroup ? (
          <div className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-[#294635]/10 bg-[#F7F5EF]/60 p-6 text-center">
            <Users className="h-8 w-8 text-[#547D5C]" />
            <p className="mt-2 text-xs text-[#66756B]">Select or create a topic-based study group.</p>
          </div>
        ) : (
          <div className="space-y-4 rounded-2xl border border-[#294635]/10 bg-white/90 p-5">
            <div>
              <h3 className="text-sm font-bold text-[#1F2A24]">{activeGroup.name}</h3>
              <p className="text-xs text-[#5C6B61]">
                Topic: {activeGroup.topic} • Owner: {activeGroup.owner_name}
              </p>
            </div>

            {activeGroup.is_member && (
              <form onSubmit={handleCreatePost} className="space-y-2 rounded-xl bg-[#F7F5EF]/80 p-3.5">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={postForm.title}
                    onChange={(e) => setPostForm((f) => ({ ...f, title: e.target.value }))}
                    placeholder="Discussion or announcement title..."
                    className="flex-1 rounded-lg border border-[#294635]/15 bg-white px-3 py-1.5 text-xs outline-none"
                    required
                  />
                  {activeGroup.owner_id === user.id && (
                    <select
                      value={postForm.post_type}
                      onChange={(e) => setPostForm((f) => ({ ...f, post_type: e.target.value }))}
                      className="rounded-lg border border-[#294635]/15 bg-white px-2.5 py-1.5 text-xs"
                    >
                      <option value="discussion">Discussion</option>
                      <option value="announcement">Announcement</option>
                    </select>
                  )}
                </div>
                <textarea
                  rows={2}
                  value={postForm.content}
                  onChange={(e) => setPostForm((f) => ({ ...f, content: e.target.value }))}
                  placeholder="Share a question, insight, or group update..."
                  className="w-full rounded-lg border border-[#294635]/15 bg-white px-3 py-1.5 text-xs outline-none"
                  required
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="rounded-lg bg-[#294635] px-4 py-1.5 text-xs font-semibold text-white"
                  >
                    Post
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-2.5 max-h-80 overflow-y-auto">
              {posts.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#66756B]">No posts in this group yet.</p>
              ) : (
                posts.map((p) => (
                  <div
                    key={p.id}
                    className={`rounded-xl border p-3.5 text-xs ${
                      p.post_type === 'announcement'
                        ? 'border-[#7966A9]/30 bg-[#E8E3F5]/45'
                        : 'border-[#294635]/10 bg-[#FBF9F4]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          {p.post_type === 'announcement' && (
                            <Megaphone className="h-3.5 w-3.5 text-[#7966A9]" />
                          )}
                          <span className="font-bold text-[#1F2A24]">{p.title}</span>
                        </div>
                        <p className="text-[10px] text-[#66756B]">
                          {p.author_name} ({p.author_major}) •{' '}
                          {new Date(p.created_at).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={async () => {
                            await reportContent({
                              target_type: 'post',
                              target_id: p.id,
                              reason: 'Reported by student for moderation review',
                            });
                            notify('Content reported for moderation.', 'info');
                          }}
                          className="rounded-lg p-1 text-[#8A978E] hover:text-amber-700"
                          title="Report content"
                        >
                          <Flag className="h-3.5 w-3.5" />
                        </button>
                        {(p.author_id === user.id || activeGroup.owner_id === user.id) && (
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteGroupPost(p.id);
                              setPosts((prev) => prev.filter((x) => x.id !== p.id));
                            }}
                            className="rounded-lg p-1 text-[#8A978E] hover:text-red-600"
                            title="Delete post"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="mt-2 text-[#1F2A24] whitespace-pre-wrap">{p.content}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
