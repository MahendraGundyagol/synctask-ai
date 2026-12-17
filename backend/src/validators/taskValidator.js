import { z } from 'zod';
import { TASK_CATEGORIES, TASK_PRIORITIES, TASK_STATUSES } from '../models/Task.js';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const deadlineSchema = z
  .union([z.string().trim(), z.date(), z.null()])
  .optional()
  .transform((val, ctx) => {
    if (val === undefined) return undefined;
    if (val === null || val === '') return null;
    const parsed = val instanceof Date ? val : new Date(val);
    if (Number.isNaN(parsed.getTime())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Invalid deadline date format',
      });
      return z.NEVER;
    }
    return parsed;
  });

export const subtaskSchema = z.object({
  _id: z.string().optional(),
  title: z.string().trim().min(1, 'Subtask title cannot be empty').max(200),
  completed: z.boolean().optional().default(false),
});

export const createTaskSchema = z.object({
  title: z
    .string({ required_error: 'Task title is required' })
    .trim()
    .min(1, 'Task title cannot be empty')
    .max(160, 'Task title cannot exceed 160 characters'),
  description: z
    .string()
    .trim()
    .max(2000, 'Description cannot exceed 2000 characters')
    .optional()
    .default(''),
  priority: z.enum(TASK_PRIORITIES).optional().default('medium'),
  status: z.enum(TASK_STATUSES).optional().default('todo'),
  category: z.enum(TASK_CATEGORIES).optional().default('Work'),
  deadline: deadlineSchema,
  subtasks: z.array(subtaskSchema).max(20).optional().default([]),
  aiGenerated: z.boolean().optional().default(false),
});

export const updateTaskSchema = createTaskSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const taskIdParamSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid task ID format'),
});

export const taskQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  status: z.enum(['all', ...TASK_STATUSES]).optional().default('all'),
  priority: z.enum(['all', ...TASK_PRIORITIES]).optional().default('all'),
  category: z.enum(['all', ...TASK_CATEGORIES]).optional().default('all'),
  due: z.enum(['all', 'overdue', 'upcoming', 'none']).optional().default('all'),
  sortBy: z
    .enum(['createdAt', 'deadline', 'priority', 'title', 'status'])
    .optional()
    .default('createdAt'),
  order: z.enum(['asc', 'desc']).optional().default('desc'),
});
