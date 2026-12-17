# REST API Documentation

Base URL (local development): `http://localhost:5000/api`

All protected endpoints require the HTTP header:
```http
Authorization: Bearer <jwt_token>
```

Error responses follow a consistent JSON structure:
```json
{
  "success": false,
  "message": "Validation failed",
  "details": [
    { "field": "title", "message": "Task title cannot be empty" }
  ]
}
```

---

## Health Check

### `GET /api/health`
Public endpoint reporting API health, active environment, and AI provider mode (`live` or `mock`).

**Response `200 OK`:**
```json
{
  "success": true,
  "status": "ok",
  "environment": "development",
  "aiMode": "mock",
  "timestamp": "2026-12-17T14:00:00.000Z"
}
```

---

## Authentication (`/api/auth`)

### `POST /api/auth/register`
Creates a new user account and returns a signed JWT.

**Body:**
```json
{
  "name": "Alex Morgan",
  "email": "alex@example.com",
  "password": "Password123!"
}
```

**Responses:** `201 Created`, `400 Bad Request` (validation error), `409 Conflict` (email already registered).

---

### `POST /api/auth/login`
Authenticates an existing user and returns a signed JWT.

**Body:**
```json
{
  "email": "alex@example.com",
  "password": "Password123!"
}
```

**Responses:** `200 OK`, `401 Unauthorized` (invalid credentials).

---

### `GET /api/auth/me` *(Protected)*
Returns the currently authenticated user's profile.

**Responses:** `200 OK`, `401 Unauthorized`.

---

## Tasks (`/api/tasks`) *(All Protected)*

Every task endpoint scopes queries by `req.user._id`, ensuring strict isolation between users.

### `GET /api/tasks`
Lists the authenticated user's tasks with filtering, sorting, and overall productivity statistics.

**Query Parameters:**
| Param | Values | Default |
| --- | --- | --- |
| `search` | Text matched against `title` & `description` | — |
| `status` | `all`, `todo`, `in_progress`, `completed` | `all` |
| `priority` | `all`, `low`, `medium`, `high`, `urgent` | `all` |
| `category` | `all`, `Work`, `Personal`, `Engineering`, `Learning`, `Health`, `Finance`, `Other` | `all` |
| `due` | `all`, `overdue`, `upcoming`, `none` | `all` |
| `sortBy` | `createdAt`, `deadline`, `priority`, `title`, `status` | `createdAt` |
| `order` | `asc`, `desc` | `desc` |

**Response `200 OK`:**
```json
{
  "success": true,
  "data": {
    "tasks": [ ... ],
    "stats": {
      "total": 4,
      "todo": 1,
      "inProgress": 1,
      "completed": 2,
      "overdue": 1,
      "dueToday": 0,
      "completionRate": 50,
      "byPriority": { "low": 1, "medium": 1, "high": 1, "urgent": 1 },
      "byCategory": { "Work": 2, "Engineering": 2 }
    }
  }
}
```

---

### `POST /api/tasks`
Creates a new task for the authenticated user.

**Body:**
```json
{
  "title": "Build REST API Authentication",
  "description": "Implement JWT middleware and password hashing",
  "priority": "urgent",
  "status": "in_progress",
  "category": "Engineering",
  "deadline": "2026-12-20T23:59:59.000Z",
  "subtasks": [
    { "title": "Set up bcrypt hashing", "completed": true },
    { "title": "Add auth middleware", "completed": false }
  ],
  "aiGenerated": false
}
```

**Responses:** `201 Created`, `400 Bad Request`.

---

### `GET /api/tasks/:id`
Fetches a single task owned by the authenticated user. Returns `404` if not found or owned by another user.

---

### `PATCH /api/tasks/:id`
Partially updates an owned task (including status changes, deadline edits, or toggling subtasks).

**Responses:** `200 OK`, `400 Bad Request`, `404 Not Found`.

---

### `DELETE /api/tasks/:id`
Deletes an owned task.

**Responses:** `200 OK`, `404 Not Found`.

---

## AI Assistance (`/api/ai`) *(All Protected)*

### `POST /api/ai/generate-description`
Generates an actionable task description and estimated effort from a task title, category, and priority.

**Body:**
```json
{
  "title": "Deploy MongoDB backup pipeline",
  "category": "Engineering",
  "priority": "high"
}
```

**Response `200 OK`:**
```json
{
  "success": true,
  "data": {
    "description": "...",
    "suggestedEffort": "45–60 min focused block",
    "provider": "mock"
  }
}
```

---

### `POST /api/ai/breakdown-task`
Decomposes a task into 3–8 concrete, ordered actionable subtasks.

**Body:**
```json
{
  "title": "Launch customer onboarding flow",
  "description": "Prepare welcome emails, checklist, and metrics",
  "category": "Work",
  "priority": "high",
  "maxSteps": 5
}
```

**Response `200 OK`:**
```json
{
  "success": true,
  "data": {
    "steps": [
      { "title": "Outline key objectives...", "completed": false }
    ],
    "provider": "mock"
  }
}
```

---

### `GET /api/ai/insights`
Analyzes the user's current MongoDB tasks (overdue items, deadlines within 48h, urgent/high priority load, tasks lacking subtasks) and returns prioritized productivity recommendations.
