# SyncTask AI — AI-Powered Task & Productivity Management System

**SyncTask AI** is a responsive full-stack MERN (**MongoDB, Express.js, React.js, Node.js**) application that helps users organize daily tasks, monitor productivity metrics, and accelerate execution using AI-assisted task descriptions, automatic step-by-step breakdowns, and personalized daily focus recommendations.

- **Organization Reference:** [SyncSaS Technologies on GitHub](https://github.com/SyncSas)

---

## Features

### Frontend (React 19 + Vite + Tailwind CSS)
- **Authentication UI:** Dedicated Registration and Login pages with validation, loading states, inline error alerts, and persistent JWT sessions.
- **Productivity Analytics:** Real-time KPI cards (Total, In Progress, Completed, Overdue, Due Today), priority counts, and an animated completion progress bar.
- **Full Task CRUD:** Create, inspect, edit, cycle status (`To Do` → `In Progress` → `Completed`), check off individual subtasks, and delete tasks with confirmation modal.
- **Rich Task Metadata:** Priorities (`low`, `medium`, `high`, `urgent`), statuses, deadlines with overdue highlighting, and categories (`Work`, `Personal`, `Engineering`, `Learning`, `Health`, `Finance`, `Other`).
- **Search, Filter & Sort:** Debounced text search across title/description, status pill tabs, priority/category/deadline filters, and ascending/descending sort by newest, deadline, semantic priority weight, status, or title.
- **UX States:** Skeleton loaders, spinners, empty states (first-time vs. no-filter-match), and retryable error banners.

### Backend (Node.js + Express + MongoDB)
- **RESTful Architecture:** Clean separation across routes, Zod validators, controllers, services, middleware, and Mongoose models.
- **Authentication & Security:** `bcryptjs` password hashing (12 salt rounds), JWT Bearer authentication, `helmet` security headers, configured `cors`, rate limiting on auth & AI routes, and strict owner-scoped (`req.user._id`) data isolation.
- **Validation & Error Handling:** Request payload, query, and ObjectId validation via Zod plus centralized error handling mapping Mongoose, JWT, and operational errors cleanly.

### AI Integration (Live Gemini API + Documented Mock AI Fallback)
- **AI Description Generator:** Generates structured, actionable task descriptions and effort estimates from a title, category, and priority.
- **AI Task Breakdown:** Splits large tasks into 3–8 concrete, ordered action steps that can be edited and saved as interactive subtasks.
- **AI Productivity Coach:** Analyzes the user's current tasks (overdue items, 48-hour deadlines, urgent workload) and surfaces prioritized focus recommendations directly in the dashboard.
- **Graceful Dual-Mode Provider:** Uses **Google Gemini (`gemini-2.5-flash`)** when `AI_API_KEY` is configured, and automatically falls back to a deterministic, context-aware **Mock AI Service** when no external key is supplied—clearly displaying the active mode (`Gemini AI` vs `Mock AI Mode`) in the UI.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 7, React Router v7, Tailwind CSS v4, Lucide Icons |
| **Backend** | Node.js (ESM), Express 4, Zod, JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `express-rate-limit` |
| **Database** | MongoDB + Mongoose ODM (supports Atlas, Docker MongoDB 7, or `mongodb-memory-server` for testing/dev) |
| **AI** | Google Gemini REST API (`gemini-2.5-flash`) + Built-in Mock AI Service |
| **Testing** | Node.js native test runner (`node --test`), Supertest, `mongodb-memory-server` |

---

## Project Structure

```text
├── .env.example                 # Root environment template
├── docker-compose.yml           # Local MongoDB 7 container
├── package.json                 # Root monorepo scripts
├── docs/
│   ├── API.md                   # Complete REST API reference
│   └── SCHEMA.md                # MongoDB schemas, indexes, & ER diagram
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── src/
│   │   ├── app.js               # Express middleware & route mounting
│   │   ├── server.js            # Startup & graceful shutdown
│   │   ├── config/              # env.js & db.js
│   │   ├── controllers/         # authController, taskController, aiController
│   │   ├── middleware/          # auth, validate, errorHandler
│   │   ├── models/              # User & Task Mongoose schemas
│   │   ├── routes/              # authRoutes, taskRoutes, aiRoutes
│   │   ├── services/            # aiService (Gemini + Mock AI)
│   │   ├── utils/               # AppError, asyncHandler
│   │   └── validators/          # Zod schemas
│   └── tests/
│       └── api.test.js          # Backend integration test suite
└── frontend/
    ├── .env.example
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── components/          # common/, layout/, stats/, tasks/, ai/
        ├── context/             # AuthContext
        ├── hooks/               # useTasks
        ├── pages/               # LoginPage, RegisterPage, DashboardPage
        ├── services/            # api, authService, taskService, aiService
        └── utils/               # constants & date helpers
```

---

## Environment Configuration

Never commit `.env` files or secrets. Use the provided templates:

1. **Backend (`backend/.env`):** Copy `backend/.env.example` to `backend/.env`:
   ```env
   PORT=5000
   NODE_ENV=development
   CLIENT_URL=http://localhost:5173
   MONGODB_URI=mongodb://localhost:27017/synctask_ai
   USE_IN_MEMORY_DB=false
   JWT_SECRET=replace_with_a_strong_random_jwt_secret_key
   JWT_EXPIRES_IN=7d
   AI_API_KEY=
   AI_MODEL=gemini-2.5-flash
   ```
   - Leave `AI_API_KEY` blank to run in **Mock AI Mode**, or set a Google Gemini API key for live AI responses.
   - Set `USE_IN_MEMORY_DB=true` if you want to run locally without installing MongoDB or Docker (data resets on restart).

2. **Frontend (`frontend/.env`):** Copy `frontend/.env.example` to `frontend/.env`:
   ```env
   VITE_API_URL=http://localhost:5000/api
   ```

---

## Installation & Running Locally

### Prerequisites
- **Node.js** v20+ (tested on Node v24.11.0) and **npm**
- **MongoDB** (local service, MongoDB Atlas URI, Docker via `docker-compose.yml`, or `USE_IN_MEMORY_DB=true`)

### Setup Steps

1. **Install dependencies** (root, backend, and frontend):
   ```bash
   npm install
   npm run install:all
   ```

2. **Start MongoDB** (if using Docker):
   ```bash
   docker compose up -d
   ```
   *(Alternatively, set `MONGODB_URI` to your Atlas cluster or set `USE_IN_MEMORY_DB=true` in `backend/.env`.)*

3. **Run Backend & Frontend concurrently:**
   ```bash
   npm run dev
   ```
   - Backend API: `http://localhost:5000`
   - Frontend App: `http://localhost:5173`

4. **Run Automated Backend Integration Tests:**
   ```bash
   npm test
   ```

5. **Create Production Frontend Build:**
   ```bash
   npm run build
   ```

---

## Architecture & Major Technical Decisions

1. **Layered Express Backend (`Routes → Validation → Controllers → Services/Models`):**
   Separating Zod schema validation (`middleware/validate.js`) and AI logic (`services/aiService.js`) from HTTP controllers keeps route handlers concise, testable, and easy to extend.
2. **Semantic Priority Sorting & Server-Side Analytics:**
   Alphabetical sorting on string priorities (`high`, `low`, `medium`, `urgent`) produces incorrect ordering. The task controller applies explicit priority weight mapping (`urgent=4 > high=3 > medium=2 > low=1`) and computes overall productivity metrics across all user tasks independently of active search filters so KPI cards always stay accurate.
3. **Embedded Subtasks inside `Task` Documents:**
   Because subtasks belong exclusively to a single parent task and are typically 3–8 steps, embedding them inside the `Task` schema enables atomic reads/updates without extra joins while preserving per-step completion checkboxes.
4. **Resilient Dual-Mode AI Abstraction:**
   The frontend consumes uniform AI contracts regardless of whether `AI_API_KEY` is present. When `AI_API_KEY` is absent, the documented Mock AI Service generates tailored descriptions, category/keyword-aware step breakdowns, and real-data productivity insights. When `AI_API_KEY` is configured, upstream timeouts/errors are surfaced cleanly via `502` responses so the UI can display loading and retry states authentically.
5. **Strict User Data Isolation:**
   Every task query (`find`, `findOne`, `findOneAndDelete`) filters by `{ user: req.user._id }` derived strictly from the verified JWT, preventing IDOR (Insecure Direct Object Reference) vulnerabilities.

---

## Documentation Links
- [Database Schema & ER Diagram](docs/SCHEMA.md)
- [REST API Reference](docs/API.md)

---

## AI Tools & External APIs Used
- **Google Gemini API (`gemini-2.5-flash`)**: Optional external LLM provider for generating task descriptions, decomposing tasks into subtasks, and synthesizing productivity coaching insights.
- **Built-in Mock AI Service**: Deterministic fallback engine (`backend/src/services/aiService.js`) used when no external API key is configured.
- **Development Assistance**: AI coding assistance was utilized during development; all architecture, schemas, APIs, UI components, and tests are understood and verified through automated test suites and live builds.

## Independent Implementation Confirmation
This application was independently designed and implemented specifically for this assignment without copying external templates or pre-built boilerplates.
