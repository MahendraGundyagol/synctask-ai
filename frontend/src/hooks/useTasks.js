import { useCallback, useEffect, useState } from 'react';
import { taskService } from '../services/taskService';

const DEFAULT_FILTERS = {
  search: '',
  status: 'all',
  priority: 'all',
  category: 'all',
  due: 'all',
  sortBy: 'createdAt',
  order: 'desc',
};

const EMPTY_STATS = {
  total: 0,
  todo: 0,
  inProgress: 0,
  completed: 0,
  overdue: 0,
  dueToday: 0,
  completionRate: 0,
  byPriority: {},
  byCategory: {},
};

export function useTasks() {
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState(EMPTY_STATS);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchTasks = useCallback(async (activeFilters = filters) => {
    setLoading(true);
    setError(null);
    try {
      const res = await taskService.list(activeFilters);
      setTasks(res.data.tasks);
      setStats(res.data.stats);
    } catch (err) {
      setError(err.message || 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchTasks(filters);
    }, 180);
    return () => clearTimeout(timer);
  }, [filters, fetchTasks]);

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const resetFilters = () => {
    setFilters(DEFAULT_FILTERS);
  };

  const createTask = async (payload) => {
    const res = await taskService.create(payload);
    await fetchTasks(filters);
    return res.data.task;
  };

  const updateTask = async (id, payload) => {
    const res = await taskService.update(id, payload);
    await fetchTasks(filters);
    return res.data.task;
  };

  const deleteTask = async (id) => {
    await taskService.remove(id);
    await fetchTasks(filters);
  };

  const toggleSubtask = async (task, subtaskIndex) => {
    const updatedSubtasks = task.subtasks.map((sub, idx) =>
      idx === subtaskIndex ? { ...sub, completed: !sub.completed } : sub
    );
    return updateTask(task._id, { subtasks: updatedSubtasks });
  };

  return {
    tasks,
    stats,
    filters,
    loading,
    error,
    updateFilter,
    resetFilters,
    refreshTasks: () => fetchTasks(filters),
    createTask,
    updateTask,
    deleteTask,
    toggleSubtask,
  };
}
