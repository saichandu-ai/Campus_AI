import { useMemo, useState } from 'react';
import {
  Bookmark,
  Download,
  Heart,
  Plus,
  Search,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import { useCollab } from '../../context/CollabContext';
import { useCampus } from '../../context/CampusContext';
import {
  deleteResource,
  publishResource,
  reactResource,
} from '../../services/collabApi';

export function KnowledgeSharingPanel() {
  const { user, resources, refreshCollabData } = useCollab();
  const { notes, saveNote, notify } = useCampus();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [form, setForm] = useState({
    resource_type: 'note',
    title: '',
    description: '',
    tags: '',
    content: '',
    is_public: true,
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return resources.filter((r) => {
      if (typeFilter !== 'All' && r.resource_type !== typeFilter) return false;
      if (q && !`${r.title} ${r.description} ${r.tags} ${r.author_name}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [resources, search, typeFilter]);

  const handlePublish = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.content.trim()) return;
    try {
      await publishResource({
        resource_type: form.resource_type,
        title: form.title.trim(),
        description: form.description.trim(),
        tags: form.tags.trim(),
        content_json: JSON.stringify({ text: form.content }),
        is_public: form.is_public,
      });
      setForm({
        resource_type: 'note',
        title: '',
        description: '',
        tags: '',
        content: '',
        is_public: true,
      });
      await refreshCollabData();
      notify('Resource published to Community Knowledge Library.');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleSaveToPersonal = (res) => {
    let text = res.content_json;
    try {
      text = JSON.parse(res.content_json).text || res.content_json;
    } catch {
      // keep raw
    }
    saveNote({
      title: `${res.title} (by ${res.author_name})`,
      content: `<p>${String(text).replace(/\n/g, '<br/>')}</p>`,
      folder: 'Shared Library',
      tags: res.tags ? res.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
    });
    notify('Saved to your personal Notes Studio!');
  };

  return (
    <div className="space-y-5">
      {/* Publish Form */}
      <form
        onSubmit={handlePublish}
        className="rounded-2xl border border-[#294635]/10 bg-[#F7F5EF]/80 p-5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold text-[#294635]">Share Study Knowledge</p>
          {notes.length > 0 && (
            <button
              type="button"
              onClick={() => {
                const n = notes[0];
                setForm((f) => ({
                  ...f,
                  title: n.title,
                  content: (n.content || '').replace(/<[^>]+>/g, ' ').trim(),
                  tags: (n.tags || []).join(', '),
                }));
              }}
              className="text-[11px] font-semibold text-[#7966A9] hover:underline"
            >
              Load latest personal note
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            type="text"
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            placeholder="Resource title..."
            className="rounded-xl border border-[#294635]/15 bg-white px-3 py-2 text-xs outline-none"
            required
          />
          <select
            value={form.resource_type}
            onChange={(e) => setForm((f) => ({ ...f, resource_type: e.target.value }))}
            className="rounded-xl border border-[#294635]/15 bg-white px-3 py-2 text-xs outline-none"
          >
            <option value="note">Study Note</option>
            <option value="pdf">PDF / Material</option>
            <option value="flashcards">Flashcards</option>
            <option value="mindmap">Mind Map</option>
          </select>
          <input
            type="text"
            value={form.tags}
            onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))}
            placeholder="Tags (e.g., OS, Python)"
            className="rounded-xl border border-[#294635]/15 bg-white px-3 py-2 text-xs outline-none"
          />
        </div>

        <textarea
          rows={2}
          value={form.content}
          onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
          placeholder="Content, summary, or study guide..."
          className="w-full rounded-xl border border-[#294635]/15 bg-white px-3 py-2 text-xs outline-none"
          required
        />

        <div className="flex items-center justify-between">
          <label className="inline-flex items-center gap-1.5 text-xs text-[#4B5A51]">
            <input
              type="checkbox"
              checked={form.is_public}
              onChange={(e) => setForm((f) => ({ ...f, is_public: e.target.checked }))}
              className="accent-[#294635]"
            />
            Public to CampusAI students
          </label>
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-xl bg-[#294635] px-4 py-2 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" /> Publish
          </button>
        </div>
      </form>

      {/* Search & Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#66756B]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search shared resources..."
            className="w-full rounded-xl border border-[#294635]/15 bg-white py-2 pl-8 pr-3 text-xs outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {['All', 'note', 'pdf', 'flashcards', 'mindmap'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold capitalize ${
                typeFilter === t ? 'bg-[#294635] text-white' : 'bg-[#EEE9DD] text-[#4B5A51]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Resources Grid */}
      {filtered.length === 0 ? (
        <p className="rounded-2xl bg-[#F7F5EF] p-6 text-center text-xs text-[#66756B]">
          No shared resources found. Publish a study note above!
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filtered.map((res) => {
            let preview = res.content_json;
            try {
              preview = JSON.parse(res.content_json).text || res.content_json;
            } catch {
              // raw
            }

            return (
              <div key={res.id} className="rounded-2xl border border-[#294635]/10 bg-white/90 p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="rounded-full bg-[#E8E3F5] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#4A3B73]">
                      {res.resource_type}
                    </span>
                    <h4 className="mt-1.5 text-sm font-bold text-[#1F2A24]">{res.title}</h4>
                    <p className="text-[11px] text-[#66756B]">
                      By {res.author_name} ({res.author_major})
                    </p>
                  </div>
                  {res.author_id === user.id && (
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteResource(res.id);
                        await refreshCollabData();
                      }}
                      className="rounded-lg p-1 text-[#8A978E] hover:text-red-600"
                      aria-label="Delete resource"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <p className="line-clamp-3 text-xs text-[#4B5A51] whitespace-pre-wrap">
                  {preview}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#294635]/10">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={async () => {
                        await reactResource(res.id, 'like');
                        await refreshCollabData();
                      }}
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold ${
                        res.liked_by_me ? 'bg-red-50 text-red-600' : 'bg-[#F7F5EF] text-[#5C6B61]'
                      }`}
                    >
                      <Heart className="h-3 w-3" /> {res.likes_count || 0}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await reactResource(res.id, 'helpful');
                        await refreshCollabData();
                      }}
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold ${
                        res.helpful_by_me
                          ? 'bg-[#DCE9DC] text-[#294635]'
                          : 'bg-[#F7F5EF] text-[#5C6B61]'
                      }`}
                    >
                      <ThumbsUp className="h-3 w-3" /> {res.helpful_count || 0}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await reactResource(res.id, 'bookmark');
                        await refreshCollabData();
                      }}
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold ${
                        res.bookmarked_by_me
                          ? 'bg-[#E8E3F5] text-[#4A3B73]'
                          : 'bg-[#F7F5EF] text-[#5C6B61]'
                      }`}
                      aria-label="Bookmark resource"
                    >
                      <Bookmark className="h-3 w-3" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSaveToPersonal(res)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#294635] px-2.5 py-1 text-[11px] font-semibold text-white"
                  >
                    <Download className="h-3 w-3" /> Save to Library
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
