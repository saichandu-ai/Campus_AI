import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bold,
  BookmarkCheck,
  FileText,
  Folder,
  Heading2,
  Highlighter,
  List,
  Loader2,
  Pin,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { generateStudyMaterial, runDocumentAction } from '../../services/api';

export function NotesStudio({ initialNoteId = null }) {
  const { notes, documents, saveNote, deleteNote, notify } = useCampus();

  const [selectedId, setSelectedId] = useState(initialNoteId || notes[0]?.id || null);
  const [search, setSearch] = useState('');
  const [folderFilter, setFolderFilter] = useState('All');
  const [aiTopic, setAiTopic] = useState('');
  const [aiDocId, setAiDocId] = useState('');
  const [aiMaterialType, setAiMaterialType] = useState('concise_notes');
  const [aiLevel, setAiLevel] = useState('Beginner');
  const [aiError, setAiError] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [summaryText, setSummaryText] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const editorRef = useRef(null);

  const activeNote = notes.find((n) => n.id === selectedId) || null;

  useEffect(() => {
    if (initialNoteId) setSelectedId(initialNoteId);
  }, [initialNoteId]);

  const folders = useMemo(() => {
    const set = new Set(notes.map((n) => n.folder || 'General'));
    return ['All', ...Array.from(set).sort()];
  }, [notes]);

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...notes]
      .filter((n) => {
        if (folderFilter !== 'All' && (n.folder || 'General') !== folderFilter) return false;
        if (q) {
          const plain = (n.content || '').replace(/<[^>]+>/g, ' ').toLowerCase();
          if (!`${n.title} ${plain} ${(n.tags || []).join(' ')}`.toLowerCase().includes(q)) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  }, [notes, search, folderFilter]);

  useEffect(() => {
    if (editorRef.current && activeNote) {
      if (editorRef.current.innerHTML !== (activeNote.content || '')) {
        editorRef.current.innerHTML = activeNote.content || '';
      }
    }
    setSummaryText('');
    setConfirmDelete(false);
  }, [activeNote?.id]);

  const handleCreateNote = () => {
    const created = saveNote({
      title: 'Untitled Study Note',
      content: '<p>Start writing your study notes here...</p>',
      folder: folderFilter === 'All' ? 'General' : folderFilter,
      tags: [],
    });
    setSelectedId(created.id);
    notify('New note created.');
  };

  const handleGenerateAINotes = async (e) => {
    e?.preventDefault();
    const doc = documents.find((d) => d.id === aiDocId);
    if ((!aiTopic.trim() && !doc) || aiLoading) {
      if (!aiTopic.trim() && !doc) setAiError('Enter a topic or select an uploaded document.');
      return;
    }
    setAiLoading(true);
    setAiError('');
    try {
      const res = await generateStudyMaterial({
        topic: aiTopic.trim() || undefined,
        document_text: doc?.extractedText,
        document_name: doc?.filename,
        material_type: aiMaterialType,
        level: aiLevel,
      });
      const htmlContent = res.content
        .split('\n')
        .map((line) => {
          if (line.startsWith('# ')) return `<h2>${line.slice(2)}</h2>`;
          if (line.startsWith('## ')) return `<h3>${line.slice(3)}</h3>`;
          if (line.startsWith('- ')) return `<li>${line.slice(2)}</li>`;
          return line ? `<p>${line}</p>` : '';
        })
        .join('');
      const created = saveNote({
        title: res.title,
        content: htmlContent,
        folder: 'AI Notes',
        tags: [aiTopic.trim() || doc?.filename].filter(Boolean),
      });
      setSelectedId(created.id);
      setAiTopic('');
      notify('AI study notes generated and saved.');
    } catch (err) {
      const msg = err.message || 'Could not generate AI notes.';
      setAiError(msg);
      notify(msg, 'error');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSummarizeNote = async () => {
    if (!activeNote || aiLoading) return;
    const plain = (activeNote.content || '').replace(/<[^>]+>/g, ' ').trim();
    if (plain.length < 15) {
      notify('Write a bit more content before summarizing.', 'info');
      return;
    }
    setAiLoading(true);
    try {
      const res = await runDocumentAction({
        document_name: activeNote.title,
        document_text: plain,
        action: 'summarize',
      });
      setSummaryText(res.result);
    } catch (err) {
      notify(err.message || 'Could not summarize note.', 'error');
    } finally {
      setAiLoading(false);
    }
  };

  const execFormat = (cmd, val = null) => {
    document.execCommand(cmd, false, val);
    if (editorRef.current && activeNote) {
      saveNote({ ...activeNote, content: editorRef.current.innerHTML });
    }
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      {/* Left Sidebar: Search, AI Generate, Notes List */}
      <div className="space-y-4">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleCreateNote}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#294635] px-4 py-2.5 text-xs font-semibold text-[#F7F5EF] hover:bg-[#1f3628]"
          >
            <Plus className="h-4 w-4" /> New Note
          </button>
        </div>

        <form
          onSubmit={handleGenerateAINotes}
          className="space-y-2 rounded-2xl border border-[#7966A9]/20 bg-[#F7F5EF]/80 p-3"
        >
          <p className="text-[11px] font-bold text-[#4A3B73]">Generate Notes with Buddy AI</p>
          <input
            type="text"
            value={aiTopic}
            onChange={(e) => setAiTopic(e.target.value)}
            placeholder="Topic (e.g., Artificial Intelligence)..."
            className="w-full rounded-xl border border-[#7966A9]/25 bg-white px-3 py-2 text-xs outline-none focus:border-[#7966A9]"
          />
          {documents.length > 0 && (
            <select
              value={aiDocId}
              onChange={(e) => setAiDocId(e.target.value)}
              aria-label="Optional document source"
              className="w-full rounded-xl border border-[#294635]/15 bg-white px-2.5 py-1.5 text-xs outline-none"
            >
              <option value="">Or choose uploaded document...</option>
              {documents.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.filename}
                </option>
              ))}
            </select>
          )}
          <div className="flex gap-1.5">
            <select
              value={aiMaterialType}
              onChange={(e) => setAiMaterialType(e.target.value)}
              aria-label="Note format"
              className="flex-1 rounded-xl border border-[#294635]/15 bg-white px-2 py-1.5 text-[11px] outline-none"
            >
              <option value="concise_notes">Concise Notes</option>
              <option value="definitions">Definitions</option>
              <option value="key_points">Key Points</option>
              <option value="revision_summary">Summary</option>
            </select>
            <select
              value={aiLevel}
              onChange={(e) => setAiLevel(e.target.value)}
              aria-label="Level"
              className="rounded-xl border border-[#294635]/15 bg-white px-2 py-1.5 text-[11px] outline-none"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
            <button
              type="submit"
              disabled={aiLoading || (!aiTopic.trim() && !aiDocId)}
              className="inline-flex items-center gap-1 rounded-xl bg-[#7966A9] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#675596] disabled:opacity-50"
            >
              {aiLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              AI
            </button>
          </div>
          {aiError && (
            <div className="flex items-start justify-between gap-2 rounded-xl bg-red-50 px-2.5 py-2 text-[11px] text-red-700">
              <span className="flex items-start gap-1.5">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {aiError}
              </span>
              <button
                type="button"
                onClick={() => handleGenerateAINotes()}
                className="font-semibold underline shrink-0"
              >
                Retry
              </button>
            </div>
          )}
        </form>

        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#66756B]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes..."
              className="w-full rounded-xl border border-[#294635]/15 bg-white py-2 pl-8 pr-3 text-xs outline-none"
            />
          </div>
          <select
            value={folderFilter}
            onChange={(e) => setFolderFilter(e.target.value)}
            aria-label="Filter by folder"
            className="rounded-xl border border-[#294635]/15 bg-white px-2.5 py-2 text-xs outline-none"
          >
            {folders.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>

        <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
          {filteredNotes.length === 0 ? (
            <p className="rounded-xl bg-[#F7F5EF] p-4 text-xs text-[#66756B]">
              No notes yet. Click New Note or generate one with Buddy AI.
            </p>
          ) : (
            filteredNotes.map((note) => (
              <button
                key={note.id}
                type="button"
                onClick={() => setSelectedId(note.id)}
                className={`w-full rounded-xl border p-3 text-left transition ${
                  activeNote?.id === note.id
                    ? 'border-[#294635] bg-white shadow-xs'
                    : 'border-[#294635]/10 bg-[#F7F5EF]/75 hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-bold text-[#1F2A24]">{note.title}</span>
                  {note.pinned && <Pin className="h-3 w-3 shrink-0 text-[#7966A9]" />}
                </div>
                <div className="mt-1 flex items-center gap-2 text-[10px] text-[#66756B]">
                  <span className="inline-flex items-center gap-1">
                    <Folder className="h-3 w-3" /> {note.folder || 'General'}
                  </span>
                  {note.markForRevision && (
                    <span className="rounded-full bg-[#E8E3F5] px-2 py-0.5 font-semibold text-[#4A3B73]">
                      Revision
                    </span>
                  )}
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Right Editor */}
      <div className="lg:col-span-2">
        {!activeNote ? (
          <div className="flex h-full min-h-[340px] flex-col items-center justify-center rounded-2xl border border-[#294635]/10 bg-[#F7F5EF]/60 p-6 text-center">
            <FileText className="h-8 w-8 text-[#547D5C]" />
            <h3 className="mt-3 text-sm font-semibold text-[#1F2A24]">Select or create a note</h3>
            <p className="mt-1 text-xs text-[#66756B]">
              Rich formatting, folders, tags, and Buddy AI summarization are saved automatically.
            </p>
          </div>
        ) : (
          <div className="space-y-3 rounded-2xl border border-[#294635]/10 bg-white/90 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#294635]/10 pb-3">
              <input
                type="text"
                value={activeNote.title}
                onChange={(e) => saveNote({ ...activeNote, title: e.target.value })}
                className="flex-1 min-w-[180px] text-base font-bold text-[#1F2A24] outline-none bg-transparent"
              />
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => saveNote({ ...activeNote, pinned: !activeNote.pinned })}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                    activeNote.pinned
                      ? 'bg-[#7966A9] text-white'
                      : 'bg-[#EEE9DD] text-[#4B5A51]'
                  }`}
                >
                  <Pin className="h-3 w-3" /> {activeNote.pinned ? 'Pinned' : 'Pin'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    saveNote({ ...activeNote, markForRevision: !activeNote.markForRevision })
                  }
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                    activeNote.markForRevision
                      ? 'bg-[#547D5C] text-white'
                      : 'bg-[#EEE9DD] text-[#4B5A51]'
                  }`}
                >
                  <BookmarkCheck className="h-3 w-3" />
                  {activeNote.markForRevision ? 'Marked Revision' : 'Mark Revision'}
                </button>
                <button
                  type="button"
                  onClick={handleSummarizeNote}
                  disabled={aiLoading}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#E8E3F5] px-2.5 py-1 text-[11px] font-semibold text-[#4A3B73] hover:bg-[#dcd4f0]"
                >
                  <Sparkles className="h-3 w-3" /> Summarize
                </button>
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                    aria-label="Delete note"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      deleteNote(activeNote.id);
                      setSelectedId(null);
                      notify('Note deleted.', 'info');
                    }}
                    className="rounded-lg bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white"
                  >
                    Confirm Delete
                  </button>
                )}
              </div>
            </div>

            {/* Folder & Tags */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <input
                type="text"
                value={activeNote.folder || 'General'}
                onChange={(e) => saveNote({ ...activeNote, folder: e.target.value })}
                placeholder="Folder"
                className="w-32 rounded-lg border border-[#294635]/12 bg-[#F7F5EF] px-2.5 py-1 text-xs outline-none"
              />
              <input
                type="text"
                value={(activeNote.tags || []).join(', ')}
                onChange={(e) =>
                  saveNote({
                    ...activeNote,
                    tags: e.target.value
                      .split(',')
                      .map((t) => t.trim())
                      .filter(Boolean),
                  })
                }
                placeholder="Tags (comma-separated)"
                className="flex-1 rounded-lg border border-[#294635]/12 bg-[#F7F5EF] px-2.5 py-1 text-xs outline-none"
              />
              <span className="text-[10px] text-[#547D5C] font-medium">Auto-saved</span>
            </div>

            {/* Rich Text Toolbar */}
            <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[#F7F5EF] p-1.5">
              <button
                type="button"
                onClick={() => execFormat('formatBlock', 'H2')}
                className="rounded-lg p-1.5 text-[#294635] hover:bg-white"
                title="Heading"
              >
                <Heading2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => execFormat('bold')}
                className="rounded-lg p-1.5 text-[#294635] hover:bg-white"
                title="Bold"
              >
                <Bold className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => execFormat('insertUnorderedList')}
                className="rounded-lg p-1.5 text-[#294635] hover:bg-white"
                title="Bullet List"
              >
                <List className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => execFormat('hiliteColor', '#DCE9DC')}
                className="rounded-lg p-1.5 text-[#294635] hover:bg-white"
                title="Highlight"
              >
                <Highlighter className="h-4 w-4" />
              </button>
            </div>

            {/* Rich Editable Area */}
            <div
              ref={editorRef}
              contentEditable
              suppressContentEditableWarning
              onInput={(e) => saveNote({ ...activeNote, content: e.currentTarget.innerHTML })}
              className="prose prose-sm max-w-none min-h-[220px] rounded-xl border border-[#294635]/10 bg-[#FBF9F4] p-4 text-sm text-[#1F2A24] outline-none focus:border-[#547D5C] [&_h2]:text-base [&_h2]:font-bold [&_ul]:list-disc [&_ul]:pl-5"
            />

            {summaryText && (
              <div className="rounded-xl border border-[#7966A9]/25 bg-[#E8E3F5]/55 p-3.5 text-xs text-[#1F2A24] whitespace-pre-wrap">
                <p className="font-bold text-[#4A3B73] mb-1">Buddy AI Summary</p>
                {summaryText}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
