# Sprint-wise Plan

Delivery plan for the SprintIQ MVP, broken into two-week sprints. Each sprint
lists backend (NestJS + MongoDB + Swagger) and frontend (React + TS + Tailwind)
work plus the definition of done.

> Cadence: 2-week sprints. Adjust scope to your actual velocity.

---

## Sprint 0 — Project Setup (Foundation)

**Goal:** A running skeleton on both ends.

- **Backend**
  - Initialize NestJS + TypeScript project.
  - Connect MongoDB via Mongoose.
  - Configure Swagger at `/api/docs`.
  - Global validation pipe, config module, env handling.
  - Health-check endpoint.
- **Frontend**
  - Initialize React + TypeScript (Vite).
  - TailwindCSS setup, base layout, routing (React Router).
  - TanStack Query + Zustand setup, Axios API client.
- **Done when:** both apps run locally, Swagger UI loads, frontend reaches a
  backend health endpoint.

---

## Sprint 1 — Authentication & Users

**Goal:** Users can register, log in, and manage their profile.

- **Backend**
  - `users` collection + schema.
  - Register, Login (JWT), Forgot Password, Change Password.
  - Auth guard + current-user decorator.
- **Frontend**
  - Login, Forgot Password, Profile, Change Password screens.
  - Auth store, protected routes, token handling.
- **Done when:** a user can log in and see a protected dashboard shell.

---

## Sprint 2 — Roles, Permissions & Teams (RBAC)

**Goal:** Role-based access control.

- **Backend**
  - `roles`, `permissions` collections.
  - Roles guard + permission decorators.
  - `teams` collection + CRUD.
- **Frontend**
  - User management screen (list/create/edit users).
  - Role & permission management UI.
  - Team management UI.
- **Done when:** Admin can assign roles; permissions gate UI and API.

---

## Sprint 3 — Projects & Project Members

**Goal:** Create and manage projects.

- **Backend**
  - `projects`, `project_members` collections.
  - Project CRUD, add/remove members with project roles, project settings.
- **Frontend**
  - Projects list, Create Project, Project Overview, Project Settings.
  - Project members management.
- **Done when:** a user can create a project and add members.

---

## Sprint 4 — Backlog: Epics, Stories, Tasks, Bugs

**Goal:** The backlog of work items.

- **Backend**
  - `epics`, `stories`, `tasks` (with `parentTaskId` subtasks), `bugs`.
  - CRUD + status, priority, assignee, story points fields.
- **Frontend**
  - Backlog screen with epics → stories → tasks hierarchy.
  - Create/edit item modals, bug creation.
- **Done when:** items can be created, edited, and listed in the backlog.

---

## Sprint 5 — Sprints & Sprint Planning

**Goal:** Plan and run sprints.

- **Backend**
  - `sprints`, `sprint_items` collections.
  - Create Sprint, Start Sprint, Close Sprint, Sprint Goal.
  - Add/remove stories & tasks to/from a sprint.
- **Frontend**
  - Sprint planning UI (drag items from backlog into sprint).
  - Sprint list, start/close controls, sprint goal display.
- **Done when:** a sprint can be planned, started, and closed.

---

## Sprint 6 — Board (Kanban / Scrum)

**Goal:** The drag-and-drop board.

- **Backend**
  - Status workflow: Backlog → To Do → In Progress → Code Review → QA → Done.
  - Endpoint to update item status / column.
- **Frontend**
  - Board with columns and DnD Kit drag & drop.
  - Card details, filters by assignee/priority.
- **Done when:** items move across columns and persist status.

---

## Sprint 7 — Collaboration: Comments, Mentions, Attachments

**Goal:** Team collaboration on work items.

- **Backend**
  - `comments` (with mentions), `attachments` collections.
  - File upload to MinIO / S3.
- **Frontend**
  - Comment threads with @mentions.
  - File upload & attachment preview on items.
- **Done when:** users comment, mention teammates, and attach files.

---

## Sprint 8 — Notifications & Activity Logs (Realtime)

**Goal:** Keep users informed.

- **Backend**
  - `notifications`, `activity_logs` collections.
  - Socket.IO gateway for real-time push.
  - Emit activity on key actions (assign, comment, status change).
- **Frontend**
  - Notification center + real-time toasts.
  - Activity timeline on items and project.
- **Done when:** actions generate real-time notifications and an audit trail.

---

## Sprint 9 — Time Tracking & Work Logs

**Goal:** Track effort.

- **Backend**
  - `work_logs` collection.
  - Log time against tasks, story points, estimates.
- **Frontend**
  - Time logging UI on tasks.
  - Per-user / per-task time summaries.
- **Done when:** users log work and view time spent.

---

## Sprint 10 — Dashboard & Reports

**Goal:** Visibility and insights.

- **Backend**
  - Aggregation endpoints: my tasks, my bugs, sprint progress, recent activity.
  - Sprint report, velocity, burndown data.
- **Frontend**
  - Dashboard: My Tasks, My Bugs, Sprint Progress, Recent Activities.
  - Reports: sprint report, velocity chart, burndown chart.
- **Done when:** dashboard and reports render live data.

---

## Sprint 11 — Settings & Polish (MVP Hardening)

**Goal:** Production-ready MVP.

- **Backend**
  - System settings, labels & tags, custom fields (basic).
  - Error handling, validation, indexes, Swagger completeness.
- **Frontend**
  - Settings screens, empty/loading/error states, responsive polish.
  - Accessibility & UX cleanup.
- **Done when:** the MVP is stable, documented, and demo-ready.

---

## After MVP (Future Phases)

- **Phase 2** — Time Tracking depth, Story Points, Velocity, Burndown, Roadmap,
  Releases, Dependencies.
- **Phase 3** — Teams, Capacity Planning, Leave Calendar, Workload Management.
- **Phase 4** — Project Wiki, Meeting Notes, Documents, Architecture Docs.
- **Future** — Organization, Multi-Tenant, Billing, Subscriptions, AI modules.
