import { useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Pencil,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  PRIORITY_STYLES,
  STATUS_LABELS,
  STATUS_STYLES,
  formatDeadline,
  isTaskOverdue,
} from '../../utils/constants';
import { Badge } from '../common/Badge';

export function TaskCard({ task, onEdit, onDelete, onStatusCycle, onToggleSubtask }) {
  const [expanded, setExpanded] = useState(false);
  const [busy, setBusy] = useState(false);

  const overdue = isTaskOverdue(task);
  const formattedDeadline = formatDeadline(task.deadline);
  const subtasks = task.subtasks || [];
  const completedSubtasks = subtasks.filter((s) => s.completed).length;

  const handleCycleStatus = async () => {
    setBusy(true);
    try {
      const nextStatus =
        task.status === 'todo'
          ? 'in_progress'
          : task.status === 'in_progress'
          ? 'completed'
          : 'todo';
      await onStatusCycle(task._id, nextStatus);
    } finally {
      setBusy(false);
    }
  };

  return (
    <article
      className={`rounded-2xl border bg-white p-4 shadow-2xs transition hover:shadow-sm ${
        task.status === 'completed'
          ? 'border-slate-200/80 bg-slate-50/60'
          : overdue
          ? 'border-rose-200'
          : 'border-slate-200'
      }`}
    >
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={handleCycleStatus}
          disabled={busy}
          title="Cycle task status (To Do -> In Progress -> Completed)"
          className="mt-0.5 shrink-0 text-slate-400 transition hover:text-indigo-600 disabled:opacity-50"
        >
          {task.status === 'completed' ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          ) : (
            <Circle
              className={`h-5 w-5 ${
                task.status === 'in_progress' ? 'text-indigo-600' : 'text-slate-300'
              }`}
            />
          )}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h3
              className={`text-base font-semibold ${
                task.status === 'completed'
                  ? 'text-slate-400 line-through'
                  : 'text-slate-900'
              }`}
            >
              {task.title}
            </h3>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onEdit(task)}
                aria-label={`Edit ${task.title}`}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(task)}
                aria-label={`Delete ${task.title}`}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          {task.description && (
            <p className="mt-1 text-sm leading-relaxed text-slate-600 line-clamp-3">
              {task.description}
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Badge className={STATUS_STYLES[task.status]}>
              {STATUS_LABELS[task.status]}
            </Badge>
            <Badge className={`${PRIORITY_STYLES[task.priority]} capitalize`}>
              {task.priority}
            </Badge>
            <Badge className="bg-slate-50 text-slate-600 ring-slate-200">
              {task.category}
            </Badge>

            {task.aiGenerated && (
              <Badge className="bg-violet-50 text-violet-700 ring-violet-200">
                <Sparkles className="h-3 w-3" />
                AI-assisted
              </Badge>
            )}

            {formattedDeadline && (
              <span
                className={`inline-flex items-center gap-1 text-xs font-medium ${
                  overdue ? 'text-rose-600' : 'text-slate-500'
                }`}
              >
                <Calendar className="h-3.5 w-3.5" />
                {overdue ? `Overdue (${formattedDeadline})` : formattedDeadline}
              </span>
            )}
          </div>

          {subtasks.length > 0 && (
            <div className="mt-3 border-t border-slate-100 pt-2.5">
              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                className="flex w-full items-center justify-between text-xs font-semibold text-slate-600 hover:text-indigo-600"
              >
                <span>
                  Action Steps ({completedSubtasks}/{subtasks.length} completed)
                </span>
                {expanded ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </button>

              {expanded && (
                <ul className="mt-2 space-y-1.5">
                  {subtasks.map((sub, index) => (
                    <li key={sub._id || `${task._id}-sub-${index}`}>
                      <label className="flex cursor-pointer items-start gap-2 rounded-lg px-2 py-1 text-xs hover:bg-slate-50">
                        <input
                          type="checkbox"
                          checked={Boolean(sub.completed)}
                          onChange={() => onToggleSubtask(task, index)}
                          className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        />
                        <span
                          className={
                            sub.completed ? 'text-slate-400 line-through' : 'text-slate-700'
                          }
                        >
                          {sub.title}
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
