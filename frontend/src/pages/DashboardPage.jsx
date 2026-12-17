import { useState } from 'react';
import { Plus } from 'lucide-react';
import { AiAssistantPanel } from '../components/ai/AiAssistantPanel';
import { Alert } from '../components/common/Alert';
import { EmptyState } from '../components/common/EmptyState';
import { Modal } from '../components/common/Modal';
import { Spinner } from '../components/common/Spinner';
import { Navbar } from '../components/layout/Navbar';
import { StatsOverview } from '../components/stats/StatsOverview';
import { TaskCard } from '../components/tasks/TaskCard';
import { TaskFilters } from '../components/tasks/TaskFilters';
import { TaskFormModal } from '../components/tasks/TaskFormModal';
import { useAuth } from '../context/AuthContext';
import { useTasks } from '../hooks/useTasks';

export function DashboardPage() {
  const { user } = useAuth();
  const {
    tasks,
    stats,
    filters,
    loading,
    error,
    updateFilter,
    resetFilters,
    refreshTasks,
    createTask,
    updateTask,
    deleteTask,
    toggleSubtask,
  } = useTasks();

  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [taskToDelete, setTaskToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState(null);

  const openCreateModal = () => {
    setEditingTask(null);
    setFormOpen(true);
  };

  const openEditModal = (task) => {
    setEditingTask(task);
    setFormOpen(true);
  };

  const handleSaveTask = async (payload) => {
    if (editingTask) {
      await updateTask(editingTask._id, payload);
    } else {
      await createTask(payload);
    }
  };

  const handleStatusCycle = async (taskId, nextStatus) => {
    setActionError(null);
    try {
      await updateTask(taskId, { status: nextStatus });
    } catch (err) {
      setActionError(err.message || 'Failed to update task status.');
    }
  };

  const handleToggleSubtask = async (task, index) => {
    setActionError(null);
    try {
      await toggleSubtask(task, index);
    } catch (err) {
      setActionError(err.message || 'Failed to update subtask.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!taskToDelete) return;
    setDeleting(true);
    setActionError(null);
    try {
      await deleteTask(taskToDelete._id);
      setTaskToDelete(null);
    } catch (err) {
      setActionError(err.message || 'Failed to delete task.');
    } finally {
      setDeleting(false);
    }
  };

  const signature = `${stats.total}-${stats.completed}-${stats.inProgress}-${stats.overdue}`;

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar onNewTask={openCreateModal} />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Welcome back, {user?.name?.split(' ')[0]}
            </h1>
            <p className="mt-0.5 text-sm text-slate-500">
              Track progress, prioritize deadlines, and accelerate execution with AI.
            </p>
          </div>
        </div>

        <StatsOverview stats={stats} />

        <AiAssistantPanel taskCountSignature={signature} />

        <TaskFilters filters={filters} onChange={updateFilter} onReset={resetFilters} />

        {actionError && <Alert variant="error" message={actionError} />}

        {error ? (
          <Alert
            variant="error"
            title="Could not load tasks"
            message={error}
            action={
              <button
                type="button"
                onClick={refreshTasks}
                className="rounded-lg bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-800 hover:bg-rose-200"
              >
                Retry
              </button>
            }
          />
        ) : loading ? (
          <div className="flex justify-center rounded-2xl border border-slate-200 bg-white py-16">
            <Spinner size="md" label="Loading your tasks..." />
          </div>
        ) : tasks.length === 0 ? (
          <EmptyState
            title={
              stats.total === 0
                ? 'No tasks created yet'
                : 'No tasks match your current filters'
            }
            description={
              stats.total === 0
                ? 'Create your first task and try the AI description generator or task breakdown.'
                : 'Try clearing your search query or switching status/category filters.'
            }
            action={
              stats.total === 0 ? (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  <Plus className="h-4 w-4" />
                  Create your first task
                </button>
              ) : (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Clear filters
                </button>
              )
            }
          />
        ) : (
          <section aria-label="Task list" className="grid gap-3 md:grid-cols-2">
            {tasks.map((task) => (
              <TaskCard
                key={task._id}
                task={task}
                onEdit={openEditModal}
                onDelete={setTaskToDelete}
                onStatusCycle={handleStatusCycle}
                onToggleSubtask={handleToggleSubtask}
              />
            ))}
          </section>
        )}
      </main>

      <TaskFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        initialTask={editingTask}
        onSubmit={handleSaveTask}
      />

      <Modal
        open={Boolean(taskToDelete)}
        onClose={() => setTaskToDelete(null)}
        title="Delete Task"
        maxWidth="max-w-md"
      >
        <p className="text-sm text-slate-600">
          Are you sure you want to delete{' '}
          <span className="font-semibold text-slate-900">
            &ldquo;{taskToDelete?.title}&rdquo;
          </span>
          ? This action cannot be undone.
        </p>
        <div className="mt-6 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={() => setTaskToDelete(null)}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={handleConfirmDelete}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
          >
            {deleting && <Spinner size="sm" />}
            <span>Delete</span>
          </button>
        </div>
      </Modal>
    </div>
  );
}
