# SprintIQ — Project Management System

SprintIQ is a Jira-like, invite-only project management and internal collaboration platform built for corporate/internal team alignment. SprintIQ combines agile delivery workflows (epics, stories, tasks, sprints, Kanban), bug tracking, a lightweight CRM, team management, a real-time notification engine, peer-to-peer recognition (Kudos), and an AI-powered knowledge base (Tech Talk) with advanced analytics. 

Every API route and UI view is protected by granular Role-Based Access Control (RBAC).

---

## 🛠️ Tech Stack

| Layer | Technologies & Libraries |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS 4, TanStack Query 5 (React Query), React Router 7, DnD Kit (Drag-and-Drop), TipTap (Rich Text Editor), Lucide Icons, emoji-mart, canvas-confetti, ApexCharts |
| **Backend** | NestJS 11, TypeScript, Mongoose 9 (MongoDB ODM), Passport & JWT, bcryptjs, class-validator, Swagger (OpenAPI docs), Nodemailer |
| **Database** | MongoDB |
| **Realtime** | Socket.IO (JWT-authenticated websocket gateway) — drives live notifications & board sync |
| **AI Integration** | Google Gemini (`@google/genai` API) — drives Tech Talk post generation, trending topics, Q&A |
| **External APIs** | GIPHY (GIF search for Kudos recognition) |
| **Email** | SMTP via Nodemailer (with console log fallbacks for dev environments) |

---

## 📁 Architecture & Directory Structure

```
project-management/
├── backend/          # NestJS API (port 5000)
│   └── src/
│       ├── auth/          # JWT auth, guards, decorators, Passport strategy
│       ├── users/         # User CRUD + profile management
│       ├── roles/         # Custom roles & permission catalogs
│       ├── projects/      # Project CRUD, member assignment, budget tracker
│       ├── epics/         # Epics (task groupings)
│       ├── stories/       # User stories (points, priority, sprints)
│       ├── tasks/         # Rich tasks (subtasks, work logs, comments, audit logs)
│       ├── bugs/          # Bug & defect tracking (severity & status workflows)
│       ├── sprints/       # Sprint lifecycle (plan/start/complete)
│       ├── contacts/      # CRM leads & customer directory
│       ├── teams/         # Teams & membership mappings
│       ├── invitations/   # Secure token-based signup flow (72h expiry)
│       ├── tech-talk/     # Knowledge base with AI post gen & Q&A
│       ├── ai/            # Google Gemini AI helpers
│       ├── kudos/         # Peer-to-peer recognition wall (emoji + GIPHY)
│       ├── notifications/ # Event-triggered, preference-aware notification center
│       ├── dashboard/     # Aggregated personalized dashboard payload
│       ├── saved-filters/ # Per-user custom task/bug search filters
│       ├── realtime/      # Socket.IO websocket rooms & sync
│       ├── settings/      # General & system-wide workspace settings
│       ├── mail/          # Nodemailer email dispatch templates
│       ├── seed/          # MongoDB development data seed scripts
│       ├── health/        # Health, readiness, and uptime endpoints
│       └── config/        # Environment configurations & database setups
├── frontend/         # React + Vite application (port 7000)
│   └── src/
│       ├── components/    # Layout shells, global controls, toast system
│       ├── pages/         # Route views (auth, dashboard, projects, analytics...)
│       ├── hooks/         # TanStack Query custom hooks & data service links
│       ├── services/      # Axios base instance & API modules
│       ├── context/       # Auth (JWT) & Socket contexts
│       ├── config/        # Sidebar navigation rules & icons
│       ├── types/         # Domain TypeScript interfaces
│       └── utils/         # Tailwind classes, typography loaders, date formatters
```

---

## 🖼️ Application Screenshot Walkthrough

### 🔑 Secure Login
A secure login interface supporting JWT authentication. SprintIQ is strictly invite-only; users must be invited via secure email tokens. Included is a "Demo Account" quick-fill option for rapid evaluation.

![Login Page](./screenshots/login.png)

---

### 📊 Personalized Dashboard
A comprehensive dashboard greeting the logged-in user with their personalized summary:
* Dynamic card metrics showing personal workload and tasks.
* Active sprint progress rings.
* Recent activity feeds tracking comments, task status shifts, and updates.
* Quick-launch actions panel.

![Dashboard Page](./screenshots/dashboard.png)

---

### 📈 Advanced Analytics
A dedicated analytics dashboard featuring high-performance charts driven by `ApexCharts`:
* **Task Distribution**: Interactive donut charts.
* **Sprint Completion Rate**: 270° radial gauge.
* **Weekly Throughput Trend**: Gradient area charts.
* **Bugs & Teams workload**: Complex bar charts aggregating workloads and bug severity distribution.

![Analytics Page](./screenshots/analytics.png)

---

### 📁 Project Management
Track company projects with full CRUD capabilities. Filter and search through active projects, manage client details, monitor total budgets, and assign Project Managers, Tech Leads, and Developers.

![Projects Page](./screenshots/projects.png)

---

### 📋 Kanban Task Board
SprintIQ's flagship project workspace utilizing `@dnd-kit/core`:
* **Drag-and-Drop cards**: Effortlessly move tasks between statuses.
* **Realtime Synchronization**: Card movements are broadcasted via Socket.IO, updating boards instantly for other active project viewers.
* **Visual Card Covers & Tags**: View labels, priorities, subtask progress, and assignees directly on cards.

![Kanban Board](./screenshots/project-board.png)

---

### 🏃 Sprints & Product Backlog
Maintain and groom the agile backlog:
* Organize user stories under **Epics** and map them to custom sprint releases.
* Plan Sprints, configure goals, define start/end dates, and manage active sprinthood.

![Project Backlog](./screenshots/project-backlog.png)

---

### 🐞 Bug & Defect Tracking
A dedicated workflow for managing product defects:
* Categorize bugs by severity (Low → Critical).
* View assigned engineers, project sources, and move bug statuses from open to resolved.

![Project Bugs](./screenshots/project-bugs.png)

---

### 👥 Team Management
Organize user directories into functional team units (e.g. "Alpha Squad"). Mappings define a Team Lead, track headcount, and host team-wide standup guidelines with custom theme accents.

![Teams Page](./screenshots/teams.png)

---

### ⚙️ Role-Based Access Control (RBAC) & Users
Administrators have full visibility of workspace users and security roles:
* **Invite Drawers**: Create new users by issuing secure, tokenized registration invites.
* **Permissions Matrix**: View detailed resource action maps (`user:read`, `project:update`, etc.).
* **Custom Roles**: Build tailored roles to lock down directories or provide wildcard access.

![Users Page](./screenshots/users.png)

---

### 🔑 Permission Matrix Catalog
Inspect exactly what permissions are enabled for each role using the permission catalog.

![Roles Page](./screenshots/roles.png)

---

### 📇 CRM & Lead Directory
Manage leads, customers, and general contacts:
* Associate companies with specific active projects.
* Filter status lanes from Leads, Customers, Contacts, and Inactive clients.

![Contacts Page](./screenshots/contacts.png)

---

### 🎉 Peer Kudos Wall
Build internal culture with peer recognition kudos cards:
* Search for animated GIFs using the integrated **GIPHY API**.
* React with emojis, write custom kudos messages, and experience confetti celebrations upon sending!

![Kudos Page](./screenshots/kudos.png)

---

### 💬 Tech Talk Knowledge Base
An internal developer blog and wiki featuring:
* Rich-text editing with **TipTap**.
* **AI Post Generation**: Feed a prompt, size, and tone to generate educational blog posts via Google Gemini.
* **AI Q&A Assistant**: Query an AI assistant directly inside a post to answer questions about the text.

![Tech Talk Page](./screenshots/tech-talk.png)

---

### 🎨 Personal Customization & Preferences
Customize the application experience to match your personal workflow:
* Select between 5 harmony-curated color themes (Royal Indigo, Aurora Emerald, Sunset Rose, Ocean Breeze, Midnight Purple).
* Choose between 5 modern Google Fonts (Jakarta Sans, Outfit, Inter, Poppins, Sora).
* Configure channel-specific notification rules (Push, Email, In-app) for all workspace events.

![Profile Page](./screenshots/profile.png)
![Settings Page](./screenshots/settings.png)

---

## 🚀 Getting Started

### Prerequisites
* **Node.js**: version $\ge$ 20
* **MongoDB**: A running local instance or MongoDB Atlas URI
* **NPM**: package manager

### 1. Database & Backend Configuration
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Duplicate the `.env.example` file to `.env` and fill in your details:
   ```bash
   cp .env.example .env
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Seed and start the NestJS server in development watch mode:
   ```bash
   npm run start:dev
   ```
   *The server runs by default on **http://localhost:5000**. Interactive Swagger API documentation is available at **http://localhost:5000/api/docs**.*

### 2. Frontend Configuration
1. Navigate to the frontend directory:
   ```bash
   cd ../frontend
   ```
2. Duplicate the `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Start the Vite React development server:
   ```bash
   npm run dev
   ```
   *The client app boots on **http://localhost:7000**.*

---

## 🔑 Default Credentials

### Administrator
* **Email**: `admin@sprintiq.com`
* **Password**: `Admin@123`

*To seed test developers and mock workspace users, issue a `POST` request to `http://localhost:5000/seed/users` using the Swagger documentation.*

---

## 🔐 Security & RBAC Guarding
Every backend API route is secured behind global NestJS guards:
* `JwtAuthGuard` checks the authorization token.
* `PermissionsGuard` validates granular access rules.
* Mark routes as public using the `@Public()` metadata decorator, or enforce access requirements using `@RequirePermissions('resource:action')`.
