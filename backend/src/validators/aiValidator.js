import { z } from 'zod';
import { TASK_CATEGORIES, TASK_PRIORITIES } from '../models/Task.js';

export const generateDescriptionSchema = z.object({
  title: z
    .string({ required_error: 'Task title is required' })
    .trim()
    .min(2, 'Please provide at least 2 characters for the task title')
    .max(160, 'Task title cannot exceed 160 characters'),
  category: z.enum(TASK_CATEGORIES).optional().default('Work'),
  priority: z.enum(TASK_PRIORITIES).optional().default('medium'),
  context: z.string().trim().max(500).optional().default(''),
});

export const breakdownTaskSchema = z.object({
  title: z
    .string({ required_error: 'Task title is required' })
    .trim()
    .min(2, 'Please provide at least 2 characters for the task title')
    .max(160, 'Task title cannot exceed 160 characters'),
  description: z.string().trim().max(2000).optional().default(''),
  category: z.enum(TASK_CATEGORIES).optional().default('Work'),
  priority: z.enum(TASK_PRIORITIES).optional().default('medium'),
  maxSteps: z.number().int().min(3).max(8).optional().default(5),
});
