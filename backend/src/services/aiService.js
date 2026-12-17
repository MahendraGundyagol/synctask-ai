import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

/**
 * Calls Google Gemini REST API when AI_API_KEY is configured.
 * Throws an AppError if the upstream AI API fails or returns invalid JSON.
 */
async function callGeminiJson(prompt) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    env.aiModel
  )}:generateContent?key=${encodeURIComponent(env.aiApiKey)}`;

  let response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(15000),
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.4,
          responseMimeType: 'application/json',
        },
      }),
    });
  } catch (error) {
    throw new AppError(
      `Failed to reach external AI provider: ${error.message || 'Network timeout'}`,
      502
    );
  }

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new AppError(
      `External AI provider returned HTTP ${response.status}`,
      502,
      errText ? [{ message: errText.slice(0, 300) }] : null
    );
  }

  const data = await response.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new AppError('External AI provider returned an empty response', 502);
  }

  try {
    return JSON.parse(rawText);
  } catch {
    throw new AppError('External AI provider returned malformed JSON output', 502);
  }
}

/* ========================================================================== *
 * Documented Mock AI Service (used automatically when AI_API_KEY is unset)   *
 * ========================================================================== */

const CATEGORY_TEMPLATES = {
  Engineering: {
    focus: 'architecture clarity, implementation quality, automated tests, and review readiness',
    steps: [
      'Clarify technical requirements, acceptance criteria, and edge cases',
      'Design the module/API contract and identify affected components',
      'Implement the core functionality cleanly with proper error handling',
      'Write unit/integration tests and verify edge cases locally',
      'Perform self-review, update documentation, and prepare for deployment',
    ],
  },
  Learning: {
    focus: 'active recall, hands-on exercises, and measurable comprehension checkpoints',
    steps: [
      'Gather core reference materials and define clear learning objectives',
      'Study foundational concepts and summarize key takeaways in notes',
      'Build a small practical exercise or mini-example to apply the concepts',
      'Review weak areas, test understanding, and document next study goals',
    ],
  },
  Health: {
    focus: 'sustainable pacing, measurable targets, and consistent routine execution',
    steps: [
      'Prepare required gear, schedule, or nutrition/hydration plan ahead of time',
      'Complete a focused warm-up or baseline readiness check',
      'Execute the main session at a sustainable, intentional pace',
      'Cool down, log progress metrics, and plan recovery',
    ],
  },
  Finance: {
    focus: 'accuracy, reconciliation against records, and clear financial impact',
    steps: [
      'Collect relevant statements, invoices, or budget spreadsheets',
      'Verify line items, categorize transactions, and flag anomalies',
      'Calculate totals against targets and identify optimization actions',
      'Archive records securely and schedule the next review checkpoint',
    ],
  },
  Personal: {
    focus: 'practical organization, clear milestones, and distraction-free completion',
    steps: [
      'List all required items, contacts, or prerequisites before starting',
      'Block dedicated uninterrupted time on the calendar',
      'Complete the primary action items in order of dependency',
      'Verify nothing is missed and close out follow-up reminders',
    ],
  },
  Work: {
    focus: 'stakeholder alignment, crisp deliverables, and timely execution',
    steps: [
      'Confirm scope, deliverable format, and stakeholder expectations',
      'Gather supporting data, references, and prerequisite inputs',
      'Draft the core deliverable and refine structure for clarity',
      'Review against requirements, incorporate feedback, and finalize',
      'Share completion update and archive key takeaways',
    ],
  },
  Other: {
    focus: 'clear scope, manageable milestones, and reliable follow-through',
    steps: [
      'Define what "done" looks like and note any prerequisites',
      'Break the work into small timed blocks and tackle the hardest part first',
      'Review progress midway and adjust remaining effort',
      'Complete final verification and mark deliverables closed',
    ],
  },
};

function buildMockDescription({ title, category, priority, context }) {
  const template = CATEGORY_TEMPLATES[category] || CATEGORY_TEMPLATES.Other;
  const urgencyNote =
    priority === 'urgent' || priority === 'high'
      ? `Because this is marked ${priority} priority, prioritize unblocking dependencies early and time-box execution.`
      : `Maintain steady progress with clear checkpoints to prevent last-minute bottlenecks.`;

  const contextSentence = context ? ` Context noted: ${context}.` : '';

  return {
    description: `Objective: Complete "${title}" under the ${category} track with emphasis on ${template.focus}.${contextSentence} ${urgencyNote} Define concrete acceptance criteria upfront, execute incrementally, and verify completion before closing.`,
    suggestedEffort: priority === 'urgent' ? '60–90 min deep focus' : '45–60 min focused block',
    provider: 'mock',
  };
}

function buildMockBreakdown({ title, description, category, priority, maxSteps }) {
  const template = CATEGORY_TEMPLATES[category] || CATEGORY_TEMPLATES.Other;
  const lower = `${title} ${description}`.toLowerCase();

  let steps;
  if (/(api|backend|endpoint|database|auth|deploy|bug|feature|react|frontend)/.test(lower)) {
    steps = [
      `Define acceptance criteria and data flow for "${title}"`,
      'Check existing modules/schemas and plan interface changes',
      'Implement core logic with input validation and error handling',
      'Verify behavior with automated tests and manual edge-case checks',
      'Update documentation/comments and clean up before commit',
      'Run final build & smoke check in target environment',
    ];
  } else if (/(meeting|presentation|deck|proposal|report|doc)/.test(lower)) {
    steps = [
      `Outline key objectives and audience takeaways for "${title}"`,
      'Collect supporting metrics, examples, and references',
      'Draft the main sections with concise, scannable structure',
      'Review flow, polish visuals/formatting, and time-check delivery',
      'Share pre-read or final deliverable with stakeholders',
    ];
  } else {
    steps = template.steps.map((step, index) =>
      index === 0 ? `${step} for "${title}"` : step
    );
  }

  if (priority === 'urgent' && steps.length < maxSteps) {
    steps.unshift('Identify and clear any immediate blockers before deep work');
  }

  return {
    steps: steps.slice(0, maxSteps).map((stepTitle) => ({
      title: stepTitle,
      completed: false,
    })),
    provider: 'mock',
  };
}

function buildMockInsights(tasks) {
  const now = new Date();
  const active = tasks.filter((t) => t.status !== 'completed');
  const completed = tasks.filter((t) => t.status === 'completed');
  const overdue = active.filter((t) => t.deadline && new Date(t.deadline) < now);
  const urgentOrHigh = active.filter(
    (t) => t.priority === 'urgent' || t.priority === 'high'
  );
  const dueSoon = active.filter((t) => {
    if (!t.deadline) return false;
    const diffHours = (new Date(t.deadline) - now) / (1000 * 60 * 60);
    return diffHours >= 0 && diffHours <= 48;
  });

  if (tasks.length === 0) {
    return {
      headline: 'Your workspace is a clean slate — start with one high-impact task.',
      focusTip:
        'Create 2–3 core tasks for today and use "AI Break Into Subtasks" on your largest goal to build immediate momentum.',
      recommendations: [
        {
          title: 'Capture your top priority first',
          reason: 'Adding a clear deadline and priority helps the assistant rank your daily focus.',
          actionType: 'plan',
        },
        {
          title: 'Decompose complex work',
          reason: 'Tasks broken into 4–5 small steps are completed significantly faster than vague goals.',
          actionType: 'breakdown',
        },
      ],
      provider: 'mock',
    };
  }

  if (active.length === 0 && completed.length > 0) {
    return {
      headline: `All ${completed.length} tracked tasks are completed!`,
      focusTip:
        'Great execution. Review upcoming goals or queue tomorrow’s top 3 priorities before wrapping up.',
      recommendations: [
        {
          title: 'Plan tomorrow’s top 3 tasks',
          reason: 'Starting tomorrow with pre-scoped tasks reduces decision fatigue.',
          actionType: 'plan',
        },
      ],
      provider: 'mock',
    };
  }

  const recommendations = [];

  if (overdue.length > 0) {
    const firstOverdue = overdue[0];
    recommendations.push({
      title: `Resolve overdue task: "${firstOverdue.title}"`,
      reason: `You have ${overdue.length} overdue ${
        overdue.length === 1 ? 'task' : 'tasks'
      }. Either complete it now or reschedule a realistic deadline.`,
      actionType: 'urgent',
    });
  }

  if (dueSoon.length > 0) {
    recommendations.push({
      title: `Protect focus time for "${dueSoon[0].title}"`,
      reason: `Due within 48 hours (${dueSoon[0].priority} priority). Tackle its first subtask in a 45-minute uninterrupted block.`,
      actionType: 'deadline',
    });
  }

  if (urgentOrHigh.length > 0 && recommendations.length < 3) {
    const topPriorityTask = urgentOrHigh[0];
    recommendations.push({
      title: `Prioritize ${topPriorityTask.priority}-priority item: "${topPriorityTask.title}"`,
      reason: `${urgentOrHigh.length} active high/urgent tasks need attention before lower-priority work.`,
      actionType: 'priority',
    });
  }

  const withoutSubtasks = active.find((t) => !t.subtasks || t.subtasks.length === 0);
  if (withoutSubtasks && recommendations.length < 3) {
    recommendations.push({
      title: `Break down "${withoutSubtasks.title}" into steps`,
      reason: 'This active task has no subtasks yet—splitting it into concrete steps reduces friction.',
      actionType: 'breakdown',
    });
  }

  const headline =
    overdue.length > 0
      ? `${overdue.length} overdue ${overdue.length === 1 ? 'item needs' : 'items need'} immediate triage.`
      : urgentOrHigh.length > 0
      ? `Focus on ${urgentOrHigh.length} high-impact ${
          urgentOrHigh.length === 1 ? 'task' : 'tasks'
        } across ${active.length} active items.`
      : `${active.length} active tasks on track — keep steady momentum.`;

  const focusTip =
    active.filter((t) => t.status === 'in_progress').length > 3
      ? 'You have several tasks in progress simultaneously. Finishing one active task before starting another will boost completion rate.'
      : 'Batch similar category tasks together and check off subtasks as you go to maintain visible progress.';

  return {
    headline,
    focusTip,
    recommendations: recommendations.slice(0, 3),
    provider: 'mock',
  };
}

/* ========================================================================== *
 * Public Service Functions                                                   *
 * ========================================================================== */

export async function generateTaskDescription(input) {
  if (!env.aiApiKey) {
    return buildMockDescription(input);
  }

  const prompt = [
    'You are a concise productivity assistant.',
    `Generate a clear, actionable task description (2-4 sentences) and a short estimated effort string for:`,
    `Title: ${input.title}`,
    `Category: ${input.category}`,
    `Priority: ${input.priority}`,
    input.context ? `Extra context: ${input.context}` : '',
    'Return strict JSON with keys: "description" (string) and "suggestedEffort" (string).',
  ]
    .filter(Boolean)
    .join('\n');

  const result = await callGeminiJson(prompt);
  if (!result?.description || typeof result.description !== 'string') {
    throw new AppError('AI response missing description field', 502);
  }

  return {
    description: result.description.trim().slice(0, 2000),
    suggestedEffort:
      typeof result.suggestedEffort === 'string'
        ? result.suggestedEffort.trim().slice(0, 80)
        : '45–60 min',
    provider: 'gemini',
  };
}

export async function breakdownTaskIntoSteps(input) {
  if (!env.aiApiKey) {
    return buildMockBreakdown(input);
  }

  const prompt = [
    'You are an expert project planner.',
    `Break the following task into ${input.maxSteps} concrete, ordered, actionable steps.`,
    `Title: ${input.title}`,
    input.description ? `Description: ${input.description}` : '',
    `Category: ${input.category}, Priority: ${input.priority}`,
    'Return strict JSON with key "steps": an array of short imperative strings (max 140 chars each).',
  ]
    .filter(Boolean)
    .join('\n');

  const result = await callGeminiJson(prompt);
  if (!Array.isArray(result?.steps) || result.steps.length === 0) {
    throw new AppError('AI response missing actionable steps array', 502);
  }

  return {
    steps: result.steps
      .slice(0, input.maxSteps)
      .map((s) => ({
        title: String(s).trim().slice(0, 200),
        completed: false,
      }))
      .filter((s) => s.title.length > 0),
    provider: 'gemini',
  };
}

export async function generateProductivityInsights(tasks) {
  if (!env.aiApiKey) {
    return buildMockInsights(tasks);
  }

  const compactTasks = tasks.slice(0, 25).map((t) => ({
    title: t.title,
    status: t.status,
    priority: t.priority,
    category: t.category,
    deadline: t.deadline ? new Date(t.deadline).toISOString().slice(0, 10) : null,
    subtasksCount: Array.isArray(t.subtasks) ? t.subtasks.length : 0,
  }));

  const prompt = [
    'You are a personal productivity coach.',
    `Today is ${new Date().toISOString().slice(0, 10)}.`,
    `Analyze these user tasks and return strict JSON with:`,
    `- "headline": short 1-sentence status summary`,
    `- "focusTip": 1-2 sentence actionable productivity advice`,
    `- "recommendations": array of up to 3 objects, each with "title", "reason", and "actionType" ("urgent"|"deadline"|"priority"|"breakdown"|"plan")`,
    `Tasks JSON: ${JSON.stringify(compactTasks)}`,
  ].join('\n');

  const result = await callGeminiJson(prompt);
  if (!result?.headline || !Array.isArray(result?.recommendations)) {
    throw new AppError('AI response missing productivity insights fields', 502);
  }

  return {
    headline: String(result.headline).trim(),
    focusTip: String(result.focusTip || '').trim(),
    recommendations: result.recommendations.slice(0, 3).map((rec) => ({
      title: String(rec.title || '').trim(),
      reason: String(rec.reason || '').trim(),
      actionType: String(rec.actionType || 'plan').trim(),
    })),
    provider: 'gemini',
  };
}
