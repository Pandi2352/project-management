# Project Overview

## Product Name

**SprintIQ** — a Jira-like Project Management System.

## Goal

Build a project management tool (similar to a simplified Jira) for a **single
company / internal use**. The focus is on the core project management workflow:
projects, sprints, stories, tasks, bugs, boards, and reports.

Multi-tenancy (Organizations, Billing, Subscriptions) is **intentionally out of
scope** for the first version. It can be layered on later to turn this into a
multi-company SaaS product.

## Scope Decision: Single Company vs. SaaS

| Aspect            | Single Company (chosen)          | SaaS / Multi-Tenant (future)          |
| ----------------- | -------------------------------- | ------------------------------------- |
| Top-level entity  | Projects                         | Organization → Projects               |
| Data isolation    | Not required                     | Required (per-tenant isolation)       |
| Billing           | None                             | Subscriptions, payments               |
| Complexity        | Lower — ship the core fast       | Higher — infra + tenant management    |
| Best for          | Learning, internal tools, MVP    | Commercial multi-company product      |

> **Why single company first?** It keeps the project simple, lets us focus on
> the actual project management features, and is more than enough to demonstrate
> senior-level React + NestJS skills. Organization / Multi-Tenant / Billing can
> be added in a later phase without rewriting the core.

## Core Workflow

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

## Board Columns

```
Backlog → To Do → In Progress → Code Review → QA → Done
```

## Application Layout (Sidebar)

```
Dashboard

Projects
  ├─ Overview
  ├─ Backlog
  ├─ Board
  ├─ Sprints
  ├─ Releases
  ├─ Reports

Tasks
Bugs
Wiki
Calendar
Team
Notifications
Settings
```

## What This Project Demonstrates

This scope alone produces a portfolio-grade application with:

- 60–80 screens
- 150+ APIs
- Drag & Drop Kanban board
- Role-Based Access Control (RBAC)
- Real-time notifications
- File uploads
- Reports & dashboards

Equivalent to a simplified version of Jira — enough to demonstrate
senior-level **React + NestJS** capability.

## Phased Roadmap

- **Phase 1 (MVP)** — Authentication, Users, Roles, Projects, Backlog, Epics,
  Stories, Tasks, Subtasks, Bugs, Sprints, Board, Comments, Attachments,
  Notifications, Time Tracking, Reports, Activity Logs, Settings.
- **Phase 2** — Advanced features: Time Tracking, Work Logs, Story Points,
  Velocity, Burndown, Roadmap, Releases, Dependencies.
- **Phase 3** — Team Management: Teams, Capacity Planning, Leave Calendar,
  Workload Management.
- **Phase 4** — Knowledge Hub: Project Wiki, Meeting Notes, Documents,
  Architecture Docs.
- **Future** — Organization, Multi-Tenant, Billing, Subscriptions, AI modules.

## Related Documents

- [Module List](./modules-list.md) — full catalogue of 100 modules.
- [Core Modules](./core-modules.md) — the MVP modules to build first.
- [Tech Stack](./techstack.md) — frontend, backend, and infrastructure choices.
- [Sprint-wise Plan](./sprint-wise-plan.md) — delivery plan broken into sprints.
