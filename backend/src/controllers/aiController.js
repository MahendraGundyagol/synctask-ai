import { Task } from '../models/Task.js';
import {
  breakdownTaskIntoSteps,
  generateProductivityInsights,
  generateTaskDescription,
} from '../services/aiService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * POST /api/ai/generate-description
 */
export const generateDescription = asyncHandler(async (req, res) => {
  const result = await generateTaskDescription(req.body);
  res.json({
    success: true,
    data: result,
  });
});

/**
 * POST /api/ai/breakdown-task
 */
export const breakdownTask = asyncHandler(async (req, res) => {
  const result = await breakdownTaskIntoSteps(req.body);
  res.json({
    success: true,
    data: result,
  });
});

/**
 * GET /api/ai/insights
 */
export const getInsights = asyncHandler(async (req, res) => {
  const tasks = await Task.find({ user: req.user._id })
    .select('title status priority category deadline subtasks')
    .sort({ createdAt: -1 })
    .lean();

  const insights = await generateProductivityInsights(tasks);

  res.json({
    success: true,
    data: insights,
  });
});
