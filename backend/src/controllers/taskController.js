import { Task, TASK_CATEGORIES, TASK_PRIORITIES } from '../models/Task.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const PRIORITY_WEIGHT = {
  low: 1,
  medium: 2,
  high: 3,
  urgent: 4,
};

const STATUS_WEIGHT = {
  todo: 1,
  in_progress: 2,
  completed: 3,
};

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function computeStats(allTasks) {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfToday = new Date(startOfToday.getTime() + 24 * 60 * 60 * 1000);

  const byPriority = Object.fromEntries(TASK_PRIORITIES.map((p) => [p, 0]));
  const byCategory = Object.fromEntries(TASK_CATEGORIES.map((c) => [c, 0]));

  let todo = 0;
  let inProgress = 0;
  let completed = 0;
  let overdue = 0;
  let dueToday = 0;

  for (const task of allTasks) {
    if (task.status === 'todo') todo += 1;
    else if (task.status === 'in_progress') inProgress += 1;
    else if (task.status === 'completed') completed += 1;

    if (byPriority[task.priority] !== undefined) {
      byPriority[task.priority] += 1;
    }
    if (byCategory[task.category] !== undefined) {
      byCategory[task.category] += 1;
    }

    if (task.deadline && task.status !== 'completed') {
      const deadlineDate = new Date(task.deadline);
      if (deadlineDate < now) {
        overdue += 1;
      } else if (deadlineDate >= startOfToday && deadlineDate < endOfToday) {
        dueToday += 1;
      }
    }
  }

  const total = allTasks.length;
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

  return {
    total,
    todo,
    inProgress,
    completed,
    overdue,
    dueToday,
    completionRate,
    byPriority,
    byCategory,
  };
}

function sortTasks(tasks, sortBy, order) {
  const dir = order === 'asc' ? 1 : -1;

  return [...tasks].sort((a, b) => {
    if (sortBy === 'priority') {
      return (PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority]) * dir;
    }
    if (sortBy === 'status') {
      return (STATUS_WEIGHT[a.status] - STATUS_WEIGHT[b.status]) * dir;
    }
    if (sortBy === 'title') {
      return a.title.localeCompare(b.title) * dir;
    }
    if (sortBy === 'deadline') {
      if (!a.deadline && !b.deadline) return 0;
      if (!a.deadline) return 1;
      if (!b.deadline) return -1;
      return (new Date(a.deadline) - new Date(b.deadline)) * dir;
    }
    return (new Date(a.createdAt) - new Date(b.createdAt)) * dir;
  });
}

/**
 * GET /api/tasks
 * Returns filtered & sorted tasks plus overall user productivity statistics.
 */
export const listTasks = asyncHandler(async (req, res) => {
  const { search, status, priority, category, due, sortBy, order } = req.query;
  const userId = req.user._id;

  const filter = { user: userId };
  if (status && status !== 'all') filter.status = status;
  if (priority && priority !== 'all') filter.priority = priority;
  if (category && category !== 'all') filter.category = category;

  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: regex }, { description: regex }];
  }

  const now = new Date();
  if (due === 'overdue') {
    filter.deadline = { $lt: now };
    filter.status = status && status !== 'all' ? status : { $ne: 'completed' };
  } else if (due === 'upcoming') {
    const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    filter.deadline = { $gte: now, $lte: nextWeek };
  } else if (due === 'none') {
    filter.deadline = null;
  }

  const [filteredTasks, allUserTasks] = await Promise.all([
    Task.find(filter).lean(),
    Task.find({ user: userId }).select('status priority category deadline').lean(),
  ]);

  const sortedTasks = sortTasks(filteredTasks, sortBy, order);
  const stats = computeStats(allUserTasks);

  res.json({
    success: true,
    data: {
      tasks: sortedTasks,
      stats,
    },
  });
});

/**
 * POST /api/tasks
 */
export const createTask = asyncHandler(async (req, res) => {
  const task = await Task.create({
    ...req.body,
    user: req.user._id,
  });

  res.status(201).json({
    success: true,
    data: { task },
  });
});

/**
 * GET /api/tasks/:id
 */
export const getTaskById = asyncHandler(async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
  if (!task) {
    throw new AppError('Task not found', 404);
  }

  res.json({
    success: true,
    data: { task },
  });
});

/**
 * PATCH /api/tasks/:id
 */
export const updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
  if (!task) {
    throw new AppError('Task not found', 404);
  }

  Object.assign(task, req.body);
  await task.save();

  res.json({
    success: true,
    data: { task },
  });
});

/**
 * DELETE /api/tasks/:id
 */
export const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!task) {
    throw new AppError('Task not found', 404);
  }

  res.json({
    success: true,
    message: 'Task deleted successfully',
  });
});
