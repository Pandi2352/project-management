# Core Modules (MVP — Build First)

These are the modules to build first. They form a complete, working
project-management product on their own. Build these before any advanced,
automation, integration, or AI modules.

## MVP Module List

1. Dashboard
2. Users
3. Roles
4. Teams
5. Projects
6. Backlog
7. Epics
8. Stories
9. Tasks
10. Subtasks
11. Bugs
12. Sprints
13. Board
14. Comments
15. Attachments
16. Notifications
17. Time Tracking
18. Reports
19. Activity Logs
20. Settings

## Module Details

### 1. Authentication
- Login
- Forgot Password
- Profile
- Change Password

### 2. User Management
- Employees / Users
- Roles
- Permissions (RBAC)

### 3. Project Management
- Create Project
- Project Members
- Project Settings

### 4. Backlog
- Epics
- Stories
- Tasks
- Bugs

### 5. Sprint Management
- Create Sprint
- Start Sprint
- Close Sprint
- Sprint Goal

### 6. Board
- Columns: Backlog → To Do → In Progress → Code Review → QA → Done
- Drag & Drop (Kanban)

### 7. Collaboration
- Comments
- Mentions
- Attachments

### 8. Dashboard
- My Tasks
- My Bugs
- Sprint Progress
- Recent Activities

## Data Model (Collections)

MongoDB collections for the MVP. Around **20–25 collections** is enough.

| # | Collection      | Purpose                                       |
| - | --------------- | --------------------------------------------- |
| 1 | `users`         | Application users / employees                 |
| 2 | `roles`         | Named roles (Admin, Manager, Developer, QA)   |
| 3 | `permissions`   | Granular permissions assigned to roles        |
| 4 | `projects`      | Projects                                      |
| 5 | `project_members` | User ↔ project membership + project role    |
| 6 | `epics`         | Large bodies of work within a project         |
| 7 | `stories`       | User stories under epics                      |
| 8 | `tasks`         | Tasks (and subtasks via parent reference)     |
| 9 | `bugs`          | Bug / defect records                          |
| 10| `sprints`       | Sprints with start/end dates and goal         |
| 11| `sprint_items`  | Stories/tasks assigned to a sprint            |
| 12| `comments`      | Comments on stories/tasks/bugs (with mentions)|
| 13| `attachments`   | Uploaded files linked to entities             |
| 14| `activity_logs` | Audit / activity timeline                     |
| 15| `work_logs`     | Time tracking entries                         |
| 16| `notifications` | User notifications                            |

> Subtasks are modeled inside `tasks` using a `parentTaskId` reference rather
> than a separate collection.

## Real Company Workflow

```
Project Created
      ↓
Epic Created
      ↓
Story Created
      ↓
Sprint Created
      ↓
Story Added To Sprint
      ↓
Developer Creates Tasks
      ↓
Development
      ↓
Code Review
      ↓
QA Testing
      ↓
Done
      ↓
Sprint Closed
```
