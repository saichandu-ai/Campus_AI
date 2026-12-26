import { useState } from 'react';
import {
  BookMarked,
  CalendarClock,
  FileText,
  FolderOpen,
  GitBranch,
  Layers,
  Sparkles,
} from 'lucide-react';
import { usePopup } from '../context/PopupContext';
import { NotesStudio } from '../components/study/NotesStudio';
import { FlashcardLab } from '../components/study/FlashcardLab';
import { MindMapSpace } from '../components/study/MindMapSpace';
import { StudyScheduler } from '../components/study/StudyScheduler';
import { RevisionCenter } from '../components/study/RevisionCenter';
import { ResourceLibrary } from '../components/study/ResourceLibrary';

const STUDY_TABS = [
  { id: 'notes', label: 'Notes Studio', icon: FileText },
  { id: 'flashcards', label: 'Flashcard Lab', icon: Layers },
  { id: 'mindmap', label: 'Mind Map Space', icon: GitBranch },
  { id: 'scheduler', label: 'Study Scheduler', icon: CalendarClock },
  { id: 'revision', label: 'Revision Center', icon: BookMarked },
  { id: 'library', label: 'Resource Library', icon: FolderOpen },
];

export function StudyHubPage() {
  const { openPopup } = usePopup();
  const [activeTab, setActiveTab] = useState('notes');
  const [noteId, setNoteId] = useState(null);
  const [deckId, setDeckId] = useState(null);
  const [mapId, setMapId] = useState(null);

  return (
    <div className="space-y-5 animate-campus-enter">
      {/* Studio Switcher Header */}
      <div className="campus-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {STUDY_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  isActive
                    ? 'bg-[#294635] text-[#F7F5EF] shadow-xs'
                    : 'bg-[#F7F5EF]/80 text-[#4B5A51] hover:bg-[#EEE9DD] hover:text-[#294635]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => openPopup('buddy')}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#7966A9]/25 bg-[#E8E3F5]/75 px-3.5 py-2 text-xs font-semibold text-[#4A3B73] hover:bg-[#E8E3F5]"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Ask Buddy
        </button>
      </div>

      {/* Active Studio Panel */}
      <div className="campus-card rounded-3xl p-5 sm:p-6">
        {activeTab === 'notes' && <NotesStudio initialNoteId={noteId} />}
        {activeTab === 'flashcards' && <FlashcardLab initialDeckId={deckId} />}
        {activeTab === 'mindmap' && <MindMapSpace initialMapId={mapId} />}
        {activeTab === 'scheduler' && <StudyScheduler />}
        {activeTab === 'revision' && (
          <RevisionCenter
            onOpenFlashcards={(id) => {
              setDeckId(id);
              setActiveTab('flashcards');
            }}
            onOpenNotes={(id) => {
              setNoteId(id);
              setActiveTab('notes');
            }}
          />
        )}
        {activeTab === 'library' && (
          <ResourceLibrary
            onOpenNote={(id) => {
              setNoteId(id);
              setActiveTab('notes');
            }}
            onOpenDeck={(id) => {
              setDeckId(id);
              setActiveTab('flashcards');
            }}
            onOpenMindMap={(id) => {
              setMapId(id);
              setActiveTab('mindmap');
            }}
          />
        )}
      </div>
    </div>
  );
}
