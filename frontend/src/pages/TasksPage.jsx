import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Edit3,
  ListChecks,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { formatShortDate } from '../utils/dateUtils';
import { TaskModal } from '../components/TaskModal';
import { EmptyState } from '../components/EmptyState';

const PRIORITY_RANK = { High: 3, Medium: 2, Low: 1 };

export function TasksPage() {
  const {
    tasks,
    globalSearch,
    setGlobalSearch,
    addTask,
    updateTask,
    toggleTask,
    deleteTask,
    notify,
  } = useCampus();

  const [view, setView] = useState('all'); // 'all' | 'pending' | 'completed'
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [sortBy, setSortBy] = useState('dueDate'); // 'dueDate' | 'priority' | 'title' | 'newest'
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  const categories = useMemo(() => {
    const set = new Set(tasks.map((t) => t.category).filter(Boolean));
    return ['All', ...Array.from(set).sort()];
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const query = globalSearch.trim().toLowerCase();

    return tasks
      .filter((task) => {
        if (view === 'pending' && task.completed) return false;
        if (view === 'completed' && !task.completed) return false;
        if (priorityFilter !== 'All' && task.priority !== priorityFilter) return false;
        if (categoryFilter !== 'All' && task.category !== categoryFilter) return false;
        if (query) {
          const hay = `${task.title} ${task.description} ${task.category}`.toLowerCase();
          if (!hay.includes(query)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'priority') {
          return (PRIORITY_RANK[b.priority] || 0) - (PRIORITY_RANK[a.priority] || 0);
        }
        if (sortBy === 'title') {
          return a.title.localeCompare(b.title);
        }
        if (sortBy === 'newest') {
          return (b.createdAt || '').localeCompare(a.createdAt || '');
        }
        return (a.dueDate || '9999-12-31').localeCompare(b.dueDate || '9999-12-31');
      });
  }, [tasks, view, priorityFilter, categoryFilter, globalSearch, sortBy]);

  const counts = useMemo(
    () => ({
      all: tasks.length,
      pending: tasks.filter((t) => !t.completed).length,
      completed: tasks.filter((t) => t.completed).length,
    }),
    [tasks]
  );

  const handleSaveTask = (formData) => {
    if (editingTask) {
      updateTask(editingTask.id, formData);
      notify('Task updated.');
    } else {
      addTask(formData);
      notify('New task created.');
    }
    setEditingTask(null);
  };

  return (
    <div className="space-y-6 animate-campus-enter">
      {/* Header Controls */}
      <div className="campus-card rounded-2xl p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          {/* View Tabs */}
          <div className="inline-flex rounded-xl bg-[#EEE9DD]/70 p-1 self-start">
            {[
              { id: 'all', label: `All Tasks (${counts.all})` },
              { id: 'pending', label: `Pending (${counts.pending})` },
              { id: 'completed', label: `Completed (${counts.completed})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setView(tab.id)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                  view === tab.id
                    ? 'bg-[#344E41] text-[#F7F5EF] shadow-sm'
                    : 'text-[#4B5A51] hover:text-[#1F2A24]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingTask(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#344E41] px-4 py-2.5 text-sm font-semibold text-[#F7F5EF] shadow-sm hover:bg-[#2a3f34]"
          >
            <Plus className="h-4 w-4" />
            New Task
          </button>
        </div>

        {/* Search, Filter, Sort */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#66756B]" />
            <input
              type="search"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Search tasks..."
              className="w-full rounded-xl border border-[#344E41]/15 bg-[#F7F5EF]/60 py-2 pl-9 pr-3 text-sm outline-none focus:border-[#344E41] focus:bg-white"
            />
          </div>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            aria-label="Filter by priority"
            className="rounded-xl border border-[#344E41]/15 bg-[#F7F5EF]/60 px-3 py-2 text-sm outline-none focus:border-[#344E41] focus:bg-white"
          >
            <option value="All">All Priorities</option>
            <option value="High">High Priority</option>
            <option value="Medium">Medium Priority</option>
            <option value="Low">Low Priority</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="rounded-xl border border-[#344E41]/15 bg-[#F7F5EF]/60 px-3 py-2 text-sm outline-none focus:border-[#344E41] focus:bg-white"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'All' ? 'All Categories' : cat}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort tasks"
            className="rounded-xl border border-[#344E41]/15 bg-[#F7F5EF]/60 px-3 py-2 text-sm outline-none focus:border-[#344E41] focus:bg-white"
          >
            <option value="dueDate">Sort: Due Date</option>
            <option value="priority">Sort: Priority</option>
            <option value="newest">Sort: Newest</option>
            <option value="title">Sort: Title (A–Z)</option>
          </select>
        </div>
      </div>

      {/* Task List */}
      {filteredTasks.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="No matching tasks"
          description={
            tasks.length === 0
              ? 'Create your first task to start tracking your coursework and study milestones.'
              : 'Try adjusting your search or filters to see other tasks.'
          }
          action={
            <button
              type="button"
              onClick={() => {
                setEditingTask(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#344E41] px-4 py-2 text-sm font-semibold text-[#F7F5EF]"
            >
              <Plus className="h-4 w-4" /> Create Task
            </button>
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredTasks.map((task) => (
            <div
              key={task.id}
              className="campus-card campus-card-hover flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3.5 min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => toggleTask(task.id)}
                  className="mt-0.5 shrink-0 text-[#344E41]"
                  aria-label={task.completed ? 'Mark task pending' : 'Mark task completed'}
                >
                  {task.completed ? (
                    <CheckCircle2 className="h-5 w-5 text-[#344E41]" />
                  ) : (
                    <Circle className="h-5 w-5 text-[#8A978E] hover:text-[#344E41]" />
                  )}
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3
                      className={`text-sm font-semibold ${
                        task.completed ? 'line-through text-[#8A978E]' : 'text-[#1F2A24]'
                      }`}
                    >
                      {task.title}
                    </h3>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        task.priority === 'High'
                          ? 'bg-red-100 text-red-700'
                          : task.priority === 'Medium'
                            ? 'bg-[#EEE9DD] text-[#344E41]'
                            : 'bg-[#E8E3F5] text-[#5B4B8A]'
                      }`}
                    >
                      {task.priority}
                    </span>
                    <span className="rounded-full bg-[#A3B18A]/20 px-2.5 py-0.5 text-[11px] font-medium text-[#344E41]">
                      {task.category}
                    </span>
                  </div>
                  {task.description && (
                    <p className="mt-1 text-xs text-[#5C6B61]">{task.description}</p>
                  )}
                  <p className="mt-1.5 text-[11px] font-medium text-[#66756B]">
                    Due: {formatShortDate(task.dueDate)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center">
                <button
                  type="button"
                  onClick={() => {
                    setEditingTask(task);
                    setModalOpen(true);
                  }}
                  className="rounded-xl border border-[#344E41]/12 p-2 text-[#4B5A51] hover:bg-[#EEE9DD]"
                  aria-label="Edit task"
                >
                  <Edit3 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteTask(task.id);
                    notify('Task deleted.', 'info');
                  }}
                  className="rounded-xl border border-red-200/70 p-2 text-red-600 hover:bg-red-50"
                  aria-label="Delete task"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <TaskModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingTask(null);
        }}
        onSave={handleSaveTask}
        initialTask={editingTask}
      />
    </div>
  );
}
