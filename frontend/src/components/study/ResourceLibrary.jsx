import { useMemo, useState } from 'react';
import {
  BookOpen,
  FileText,
  GitBranch,
  Layers,
  Loader2,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { generateStudyMaterial } from '../../services/api';

const MATERIAL_TYPES = [
  ['concise_notes', 'Concise Study Notes'],
  ['definitions', 'Important Definitions'],
  ['key_points', 'Key Points'],
  ['revision_summary', 'Revision Summary'],
  ['qa_sheet', 'Question & Answer Sheet'],
  ['formula_sheet', 'Formula Sheet'],
  ['topic_outline', 'Topic Outline'],
];

export function ResourceLibrary({
  onOpenNote,
  onOpenDeck,
  onOpenMindMap,
}) {
  const {
    documents,
    notes,
    flashcardDecks,
    mindMaps,
    studyMaterials,
    deleteDocument,
    deleteNote,
    deleteFlashcardDeck,
    deleteMindMap,
    saveStudyMaterial,
    deleteStudyMaterial,
    notify,
  } = useCampus();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [confirmId, setConfirmId] = useState(null);

  // Study Material Generator State
  const [topic, setTopic] = useState('');
  const [docId, setDocId] = useState('');
  const [materialType, setMaterialType] = useState('concise_notes');
  const [level, setLevel] = useState('Beginner');
  const [genLoading, setGenLoading] = useState(false);
  const [activeMaterial, setActiveMaterial] = useState(null);

  const allResources = useMemo(() => {
    const items = [
      ...documents.map((d) => ({
        id: d.id,
        kind: 'Document',
        title: d.filename,
        meta: `${d.fileType.toUpperCase()} • ${d.wordCount} words`,
        updatedAt: d.uploadedAt,
        raw: d,
      })),
      ...notes.map((n) => ({
        id: n.id,
        kind: 'Note',
        title: n.title,
        meta: `Folder: ${n.folder || 'General'}`,
        updatedAt: n.updatedAt,
        raw: n,
      })),
      ...flashcardDecks.map((f) => ({
        id: f.id,
        kind: 'Flashcards',
        title: f.title,
        meta: `${f.cards.length} cards`,
        updatedAt: f.updatedAt,
        raw: f,
      })),
      ...mindMaps.map((m) => ({
        id: m.id,
        kind: 'Mind Map',
        title: m.title,
        meta: 'Interactive Mind Map',
        updatedAt: m.updatedAt,
        raw: m,
      })),
      ...studyMaterials.map((s) => ({
        id: s.id,
        kind: 'Study Material',
        title: s.title,
        meta: s.materialType.replace('_', ' '),
        updatedAt: s.updatedAt,
        raw: s,
      })),
    ];

    const q = search.trim().toLowerCase();
    return items
      .filter((item) => {
        if (typeFilter !== 'All' && item.kind !== typeFilter) return false;
        if (q && !`${item.title} ${item.meta} ${item.kind}`.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  }, [documents, notes, flashcardDecks, mindMaps, studyMaterials, search, typeFilter]);

  const handleGenerateMaterial = async (e) => {
    e.preventDefault();
    const doc = documents.find((d) => d.id === docId);
    if (!topic.trim() && !doc) {
      notify('Enter a topic or select an uploaded document.', 'error');
      return;
    }
    setGenLoading(true);
    try {
      const res = await generateStudyMaterial({
        topic: topic.trim() || undefined,
        document_text: doc?.extractedText,
        document_name: doc?.filename,
        material_type: materialType,
        level,
      });
      const saved = saveStudyMaterial({
        title: res.title,
        materialType: res.material_type,
        content: res.content,
        tags: [topic.trim() || doc?.filename].filter(Boolean),
      });
      setActiveMaterial(saved);
      setTopic('');
      notify('Study material generated and saved to Resource Library.');
    } catch (err) {
      notify(err.message || 'Could not generate study material.', 'error');
    } finally {
      setGenLoading(false);
    }
  };

  const handleDelete = (item) => {
    if (item.kind === 'Document') deleteDocument(item.id);
    if (item.kind === 'Note') deleteNote(item.id);
    if (item.kind === 'Flashcards') deleteFlashcardDeck(item.id);
    if (item.kind === 'Mind Map') deleteMindMap(item.id);
    if (item.kind === 'Study Material') {
      deleteStudyMaterial(item.id);
      if (activeMaterial?.id === item.id) setActiveMaterial(null);
    }
    setConfirmId(null);
    notify(`${item.kind} deleted.`, 'info');
  };

  const handleOpen = (item) => {
    if (item.kind === 'Note') onOpenNote?.(item.id);
    else if (item.kind === 'Flashcards') onOpenDeck?.(item.id);
    else if (item.kind === 'Mind Map') onOpenMindMap?.(item.id);
    else if (item.kind === 'Study Material') setActiveMaterial(item.raw);
  };

  return (
    <div className="space-y-6">
      {/* AI Study Material Generator */}
      <form
        onSubmit={handleGenerateMaterial}
        className="rounded-2xl border border-[#7966A9]/20 bg-gradient-to-br from-white/90 to-[#E8E3F5]/40 p-5 space-y-3"
      >
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#7966A9]" />
          <h3 className="text-sm font-bold text-[#1F2A24]">AI Study Material Generator</h3>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Topic (or choose a document)..."
            className="rounded-xl border border-[#294635]/15 bg-white px-3 py-2 text-xs outline-none"
          />
          <select
            value={docId}
            onChange={(e) => setDocId(e.target.value)}
            aria-label="Optional document source"
            className="rounded-xl border border-[#294635]/15 bg-white px-3 py-2 text-xs outline-none"
          >
            <option value="">No document (use topic)</option>
            {documents.map((d) => (
              <option key={d.id} value={d.id}>
                {d.filename}
              </option>
            ))}
          </select>
          <select
            value={materialType}
            onChange={(e) => setMaterialType(e.target.value)}
            aria-label="Material type"
            className="rounded-xl border border-[#294635]/15 bg-white px-3 py-2 text-xs outline-none"
          >
            {MATERIAL_TYPES.map(([val, label]) => (
              <option key={val} value={val}>
                {label}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              aria-label="Level"
              className="rounded-xl border border-[#294635]/15 bg-white px-2.5 py-2 text-xs outline-none"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
            <button
              type="submit"
              disabled={genLoading}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#294635] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1f3628] disabled:opacity-50"
            >
              {genLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Generate'}
            </button>
          </div>
        </div>

        {activeMaterial && (
          <div className="mt-3 space-y-2 rounded-xl border border-[#294635]/10 bg-white p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#294635]">{activeMaterial.title}</span>
              <span className="text-[10px] text-[#547D5C]">Editable & Auto-Saved</span>
            </div>
            <textarea
              rows={6}
              value={activeMaterial.content}
              onChange={(e) => {
                const updated = { ...activeMaterial, content: e.target.value };
                setActiveMaterial(updated);
                saveStudyMaterial(updated);
              }}
              className="w-full rounded-xl border border-[#294635]/10 bg-[#FBF9F4] p-3 text-xs leading-relaxed outline-none"
            />
          </div>
        )}
      </form>

      {/* Centralized Resource Library */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#66756B]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search PDFs, notes, flashcards, mind maps..."
              className="w-full rounded-xl border border-[#294635]/15 bg-white py-2 pl-9 pr-3 text-xs outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {['All', 'Document', 'Note', 'Flashcards', 'Mind Map', 'Study Material'].map((kind) => (
              <button
                key={kind}
                type="button"
                onClick={() => setTypeFilter(kind)}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                  typeFilter === kind
                    ? 'bg-[#294635] text-white'
                    : 'bg-[#EEE9DD]/80 text-[#4B5A51]'
                }`}
              >
                {kind}
              </button>
            ))}
          </div>
        </div>

        {allResources.length === 0 ? (
          <p className="rounded-2xl bg-[#F7F5EF] p-6 text-center text-xs text-[#66756B]">
            Your Resource Library is empty. Create notes, flashcards, mind maps, or generate study materials above.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {allResources.map((item) => {
              const Icon =
                item.kind === 'Flashcards'
                  ? Layers
                  : item.kind === 'Mind Map'
                    ? GitBranch
                    : item.kind === 'Document'
                      ? BookOpen
                      : FileText;

              return (
                <div
                  key={`${item.kind}_${item.id}`}
                  className="flex flex-col justify-between rounded-2xl border border-[#294635]/10 bg-white/90 p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className="rounded-xl bg-[#F7F5EF] p-2 text-[#547D5C]">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#7966A9]">
                          {item.kind}
                        </span>
                        <h4 className="truncate text-xs font-bold text-[#1F2A24]">{item.title}</h4>
                        <p className="text-[11px] text-[#66756B]">{item.meta}</p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 pt-2 border-t border-[#294635]/8">
                    {item.kind !== 'Document' ? (
                      <button
                        type="button"
                        onClick={() => handleOpen(item)}
                        className="text-xs font-semibold text-[#294635] hover:underline"
                      >
                        Open
                      </button>
                    ) : (
                      <span className="text-[11px] text-[#66756B]">Saved in Tutor</span>
                    )}

                    {confirmId === item.id ? (
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        className="rounded-lg bg-red-600 px-2.5 py-1 text-[10px] font-semibold text-white"
                      >
                        Confirm Delete
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmId(item.id)}
                        className="rounded-lg p-1 text-[#8A978E] hover:bg-red-50 hover:text-red-600"
                        aria-label={`Delete ${item.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
