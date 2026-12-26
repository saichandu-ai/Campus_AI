import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { getTodayISO } from '../utils/dateUtils';

const EMPTY_FORM = {
  title: '',
  description: '',
  priority: 'Medium',
  dueDate: getTodayISO(),
  category: 'Study',
};

export function TaskModal({ isOpen, onClose, onSave, initialTask = null }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      if (initialTask) {
        setForm({
          title: initialTask.title || '',
          description: initialTask.description || '',
          priority: initialTask.priority || 'Medium',
          dueDate: initialTask.dueDate || getTodayISO(),
          category: initialTask.category || 'Study',
        });
      } else {
        setForm({ ...EMPTY_FORM, dueDate: getTodayISO() });
      }
      setError('');
    }
  }, [isOpen, initialTask]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError('Please enter a task title.');
      return;
    }
    onSave(form);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F2A24]/35 p-4 backdrop-blur-[2px]">
      <div className="campus-card w-full max-w-lg rounded-2xl p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-[#344E41]/10 pb-4">
          <h2 className="text-lg font-semibold text-[#1F2A24]">
            {initialTask ? 'Edit Task' : 'Create New Task'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#66756B] hover:bg-[#EEE9DD] hover:text-[#1F2A24]"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C6B61]">
              Task Title *
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="e.g., Complete Calculus Chapter 5 Exercises"
              className="mt-1.5 w-full rounded-xl border border-[#344E41]/15 bg-[#F7F5EF]/60 px-3.5 py-2.5 text-sm text-[#1F2A24] outline-none focus:border-[#344E41] focus:bg-white"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C6B61]">
              Description
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Optional notes, chapter pages, or deliverables..."
              className="mt-1.5 w-full rounded-xl border border-[#344E41]/15 bg-[#F7F5EF]/60 px-3.5 py-2.5 text-sm text-[#1F2A24] outline-none focus:border-[#344E41] focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C6B61]">
                Priority
              </label>
              <select
                value={form.priority}
                onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}
                className="mt-1.5 w-full rounded-xl border border-[#344E41]/15 bg-[#F7F5EF]/60 px-3 py-2.5 text-sm text-[#1F2A24] outline-none focus:border-[#344E41] focus:bg-white"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C6B61]">
                Due Date
              </label>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))}
                className="mt-1.5 w-full rounded-xl border border-[#344E41]/15 bg-[#F7F5EF]/60 px-3 py-2.5 text-sm text-[#1F2A24] outline-none focus:border-[#344E41] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C6B61]">
                Category
              </label>
              <input
                type="text"
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                placeholder="e.g., Computer Science"
                className="mt-1.5 w-full rounded-xl border border-[#344E41]/15 bg-[#F7F5EF]/60 px-3 py-2.5 text-sm text-[#1F2A24] outline-none focus:border-[#344E41] focus:bg-white"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#344E41]/15 px-4 py-2 text-sm font-medium text-[#5C6B61] hover:bg-[#EEE9DD]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#344E41] px-5 py-2 text-sm font-semibold text-[#F7F5EF] shadow-sm hover:bg-[#2a3f34]"
            >
              {initialTask ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
