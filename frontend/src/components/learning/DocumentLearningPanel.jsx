import { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  FileText,
  Loader2,
  MessageSquarePlus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { extractDocumentFile, runDocumentAction } from '../../services/api';

export function DocumentLearningPanel({ onAttachToChat, onCreateQuizFromDoc }) {
  const { documents, addDocument, deleteDocument, notify } = useCampus();

  const [selectedDocId, setSelectedDocId] = useState(documents[0]?.id || null);
  const [uploading, setUploading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [question, setQuestion] = useState('');
  const [level, setLevel] = useState('Beginner');
  const [analysisResult, setAnalysisResult] = useState('');

  const activeDoc = documents.find((d) => d.id === selectedDocId) || documents[0] || null;

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!['pdf', 'txt', 'docx'].includes(ext)) {
      setError('Unsupported file format. Please upload a PDF, TXT, or DOCX file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('File exceeds 5 MB limit.');
      return;
    }

    setUploading(true);
    setError('');
    setAnalysisResult('');

    try {
      const extracted = await extractDocumentFile(file);
      const saved = addDocument(extracted);
      setSelectedDocId(saved.id);
      notify(`Extracted ${extracted.word_count} words from ${extracted.filename}.`);
    } catch (err) {
      setError(err.message || 'Failed to extract document text.');
    } finally {
      setUploading(false);
    }
  };

  const handleAction = async (action) => {
    if (!activeDoc || actionLoading) return;
    if (action === 'ask' && !question.trim()) {
      setError('Please enter a question about the document.');
      return;
    }

    setActionLoading(true);
    setError('');

    try {
      const res = await runDocumentAction({
        document_name: activeDoc.filename,
        document_text: activeDoc.extractedText,
        action,
        question: action === 'ask' ? question.trim() : undefined,
        level,
      });
      setAnalysisResult(res.result);
    } catch (err) {
      setError(err.message || 'Document analysis failed.');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      {/* Left: Upload + Document List */}
      <div className="space-y-4">
        <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#547D5C]/35 bg-[#F7F5EF]/80 p-5 text-center transition hover:border-[#294635] hover:bg-white">
          {uploading ? (
            <Loader2 className="h-6 w-6 animate-spin text-[#294635]" />
          ) : (
            <Upload className="h-6 w-6 text-[#547D5C]" />
          )}
          <span className="mt-2 text-xs font-bold text-[#294635]">
            {uploading ? 'Extracting text...' : 'Upload PDF, TXT, or DOCX'}
          </span>
          <span className="mt-0.5 text-[11px] text-[#66756B]">Max 5 MB • Secure extraction</span>
          <input
            type="file"
            accept=".pdf,.txt,.docx"
            onChange={handleFileChange}
            disabled={uploading}
            className="sr-only"
          />
        </label>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#5C6B61]">
            Uploaded Materials ({documents.length})
          </p>
          {documents.length === 0 ? (
            <p className="rounded-xl bg-[#F7F5EF] p-4 text-xs text-[#66756B]">
              No documents uploaded yet. Upload lecture notes, a PDF chapter, or a TXT outline.
            </p>
          ) : (
            documents.map((doc) => {
              const isSelected = activeDoc?.id === doc.id;
              return (
                <div
                  key={doc.id}
                  className={`flex items-center justify-between gap-2 rounded-xl border p-3 transition ${
                    isSelected
                      ? 'border-[#294635] bg-white shadow-xs'
                      : 'border-[#294635]/10 bg-[#F7F5EF]/70 hover:bg-white'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDocId(doc.id);
                      setAnalysisResult('');
                    }}
                    className="flex items-center gap-2.5 text-left min-w-0 flex-1"
                  >
                    <FileText className="h-4 w-4 shrink-0 text-[#547D5C]" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#1F2A24]">
                        {doc.filename}
                      </p>
                      <p className="text-[10px] text-[#66756B]">
                        {doc.fileType.toUpperCase()} • {doc.wordCount} words
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      deleteDocument(doc.id);
                      notify('Document removed.', 'info');
                    }}
                    className="rounded-lg p-1 text-[#8A978E] hover:bg-red-50 hover:text-red-600"
                    aria-label={`Delete ${doc.filename}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Right: Document Actions & Q&A */}
      <div className="lg:col-span-2 space-y-4">
        {!activeDoc ? (
          <div className="flex h-full min-h-[260px] flex-col items-center justify-center rounded-2xl border border-[#294635]/10 bg-[#F7F5EF]/60 p-6 text-center">
            <BookOpen className="h-8 w-8 text-[#547D5C]" />
            <h3 className="mt-3 text-sm font-semibold text-[#1F2A24]">
              Select or upload a study document
            </h3>
            <p className="mt-1 max-w-sm text-xs text-[#66756B]">
              Buddy will summarize sections, extract key concepts, answer document-grounded questions, or generate a quiz.
            </p>
          </div>
        ) : (
          <div className="space-y-4 rounded-2xl border border-[#294635]/10 bg-white/85 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#294635]/10 pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#1F2A24]">{activeDoc.filename}</h3>
                <p className="text-[11px] text-[#66756B]">
                  {activeDoc.wordCount} words extracted • Ready for Buddy analysis
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => onAttachToChat?.(activeDoc)}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#7966A9]/25 bg-[#E8E3F5]/65 px-3 py-1.5 text-[11px] font-semibold text-[#4A3B73] hover:bg-[#E8E3F5]"
                >
                  <MessageSquarePlus className="h-3.5 w-3.5" />
                  Use in Tutor Chat
                </button>
                <button
                  type="button"
                  onClick={() => onCreateQuizFromDoc?.(activeDoc)}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#294635] px-3 py-1.5 text-[11px] font-semibold text-[#F7F5EF] hover:bg-[#1f3628]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Create Quiz
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                aria-label="Explanation depth"
                className="rounded-xl border border-[#294635]/15 bg-[#F7F5EF] px-3 py-1.5 text-xs font-medium outline-none"
              >
                <option value="Beginner">Beginner Level</option>
                <option value="Intermediate">Intermediate Level</option>
                <option value="Advanced">Advanced Level</option>
              </select>

              {[
                ['summarize', 'Summarize'],
                ['explain', 'Explain Difficult Parts'],
                ['concepts', 'Key Concepts'],
              ].map(([act, label]) => (
                <button
                  key={act}
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleAction(act)}
                  className="rounded-xl border border-[#294635]/15 bg-[#F7F5EF] px-3 py-1.5 text-xs font-semibold text-[#294635] transition hover:bg-[#EEE9DD] disabled:opacity-50"
                >
                  {label}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAction('ask');
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={`Ask a question grounded in ${activeDoc.filename}...`}
                className="flex-1 rounded-xl border border-[#294635]/15 bg-[#F7F5EF]/60 px-3.5 py-2 text-xs outline-none focus:border-[#294635] focus:bg-white"
              />
              <button
                type="submit"
                disabled={actionLoading || !question.trim()}
                className="rounded-xl bg-[#547D5C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#46694d] disabled:opacity-50"
              >
                Ask
              </button>
            </form>

            <div className="min-h-[160px] max-h-72 overflow-y-auto rounded-xl border border-[#294635]/10 bg-[#F7F5EF]/75 p-4 text-xs leading-relaxed text-[#1F2A24] whitespace-pre-wrap">
              {actionLoading ? (
                <div className="flex items-center gap-2 text-[#547D5C]">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analyzing {activeDoc.filename}...
                </div>
              ) : analysisResult ? (
                analysisResult
              ) : (
                <span className="text-[#66756B]">
                  Preview: {activeDoc.preview}
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
