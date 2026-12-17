import { useEffect, useState } from 'react';
import { ListPlus, Plus, Sparkles, Trash2 } from 'lucide-react';
import { aiService } from '../../services/aiService';
import {
  TASK_CATEGORIES,
  TASK_PRIORITIES,
  TASK_STATUSES,
  toDateInputValue,
} from '../../utils/constants';
import { Alert } from '../common/Alert';
import { Modal } from '../common/Modal';
import { Spinner } from '../common/Spinner';

const INITIAL_FORM = {
  title: '',
  description: '',
  priority: 'medium',
  status: 'todo',
  category: 'Work',
  deadline: '',
  subtasks: [],
  aiGenerated: false,
};

export function TaskFormModal({ open, onClose, initialTask, onSubmit }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [newStep, setNewStep] = useState('');
  const [saving, setSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState(null); // 'description' | 'breakdown' | null
  const [error, setError] = useState(null);
  const [aiNotice, setAiNotice] = useState(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setAiNotice(null);
    setNewStep('');
    if (initialTask) {
      setForm({
        title: initialTask.title || '',
        description: initialTask.description || '',
        priority: initialTask.priority || 'medium',
        status: initialTask.status || 'todo',
        category: initialTask.category || 'Work',
        deadline: toDateInputValue(initialTask.deadline),
        subtasks: (initialTask.subtasks || []).map((s) => ({
          title: s.title,
          completed: Boolean(s.completed),
        })),
        aiGenerated: Boolean(initialTask.aiGenerated),
      });
    } else {
      setForm(INITIAL_FORM);
    }
  }, [open, initialTask]);

  const handleAiDescription = async () => {
    if (form.title.trim().length < 2) {
      setError('Enter a task title (at least 2 characters) before using AI generation.');
      return;
    }

    setError(null);
    setAiNotice(null);
    setAiLoading('description');
    try {
      const res = await aiService.generateDescription({
        title: form.title.trim(),
        category: form.category,
        priority: form.priority,
      });
      setForm((prev) => ({
        ...prev,
        description: res.data.description,
        aiGenerated: true,
      }));
      setAiNotice(
        `Description generated via ${
          res.data.provider === 'gemini' ? 'Gemini AI' : 'Mock AI'
        } (Est. effort: ${res.data.suggestedEffort}).`
      );
    } catch (err) {
      setError(err.message || 'AI failed to generate a description.');
    } finally {
      setAiLoading(null);
    }
  };

  const handleAiBreakdown = async () => {
    if (form.title.trim().length < 2) {
      setError('Enter a task title (at least 2 characters) before generating subtasks.');
      return;
    }

    setError(null);
    setAiNotice(null);
    setAiLoading('breakdown');
    try {
      const res = await aiService.breakdownTask({
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category,
        priority: form.priority,
        maxSteps: 5,
      });
      setForm((prev) => ({
        ...prev,
        subtasks: res.data.steps,
        aiGenerated: true,
      }));
      setAiNotice(
        `Created ${res.data.steps.length} actionable steps via ${
          res.data.provider === 'gemini' ? 'Gemini AI' : 'Mock AI'
        }.`
      );
    } catch (err) {
      setError(err.message || 'AI failed to break down this task.');
    } finally {
      setAiLoading(null);
    }
  };

  const addManualStep = () => {
    const trimmed = newStep.trim();
    if (!trimmed) return;
    setForm((prev) => ({
      ...prev,
      subtasks: [...prev.subtasks, { title: trimmed, completed: false }],
    }));
    setNewStep('');
  };

  const removeStep = (index) => {
    setForm((prev) => ({
      ...prev,
      subtasks: prev.subtasks.filter((_, idx) => idx !== index),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError('Task title is required.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        title: form.title.trim(),
        description: form.description.trim(),
        priority: form.priority,
        status: form.status,
        category: form.category,
        deadline: form.deadline ? new Date(`${form.deadline}T23:59:59`).toISOString() : null,
        subtasks: form.subtasks,
        aiGenerated: form.aiGenerated,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save task.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialTask ? 'Edit Task' : 'Create New Task'}
      subtitle="Use AI assistance to draft clear descriptions or break complex work into steps."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <Alert variant="error" message={error} />}
        {aiNotice && <Alert variant="info" message={aiNotice} />}

        <div>
          <label className="block text-sm font-medium text-slate-700" htmlFor="task-title">
            Task Title <span className="text-rose-500">*</span>
          </label>
          <input
            id="task-title"
            type="text"
            required
            maxLength={160}
            value={form.title}
            onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
            placeholder="e.g., Implement OAuth login and API rate limiting"
            className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-medium text-slate-600" htmlFor="task-priority">
              Priority
            </label>
            <select
              id="task-priority"
              value={form.priority}
              onChange={(e) => setForm((prev) => ({ ...prev, priority: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
            >
              {TASK_PRIORITIES.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600" htmlFor="task-status">
              Status
            </label>
            <select
              id="task-status"
              value={form.status}
              onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
            >
              {TASK_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600" htmlFor="task-category">
              Category
            </label>
            <select
              id="task-category"
              value={form.category}
              onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
            >
              {TASK_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600" htmlFor="task-deadline">
              Deadline
            </label>
            <input
              id="task-deadline"
              type="date"
              value={form.deadline}
              onChange={(e) => setForm((prev) => ({ ...prev, deadline: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="block text-sm font-medium text-slate-700" htmlFor="task-desc">
              Description
            </label>
            <button
              type="button"
              onClick={handleAiDescription}
              disabled={Boolean(aiLoading)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-60"
            >
              {aiLoading === 'description' ? (
                <Spinner size="sm" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              <span>AI Generate Description</span>
            </button>
          </div>
          <textarea
            id="task-desc"
            rows={3}
            maxLength={2000}
            value={form.description}
            onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
            placeholder="Describe goals, acceptance criteria, or notes..."
            className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-medium text-slate-700">
              Actionable Subtasks ({form.subtasks.length})
            </span>
            <button
              type="button"
              onClick={handleAiBreakdown}
              disabled={Boolean(aiLoading)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-violet-700 disabled:opacity-60"
            >
              {aiLoading === 'breakdown' ? (
                <Spinner size="sm" />
              ) : (
                <ListPlus className="h-3.5 w-3.5" />
              )}
              <span>AI Break Into Subtasks</span>
            </button>
          </div>

          {form.subtasks.length > 0 && (
            <ul className="mt-3 space-y-1.5">
              {form.subtasks.map((step, idx) => (
                <li
                  key={`form-step-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-1.5 text-xs ring-1 ring-slate-200"
                >
                  <span className="text-slate-700">
                    {idx + 1}. {step.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeStep(idx)}
                    aria-label="Remove step"
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-2.5 flex gap-2">
            <input
              type="text"
              value={newStep}
              onChange={(e) => setNewStep(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addManualStep();
                }
              }}
              placeholder="Add an action step manually..."
              className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={addManualStep}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving && <Spinner size="sm" />}
            <span>{initialTask ? 'Save Changes' : 'Create Task'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
