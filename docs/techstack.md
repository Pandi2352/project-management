# Technology Stack

The stack is **TypeScript end-to-end** — React on the frontend, NestJS on the
backend, with MongoDB as the database and Swagger for API documentation.

## Frontend

| Technology     | Purpose                                  |
| -------------- | ---------------------------------------- |
| React          | UI library                               |
| TypeScript     | Type-safe application code               |
| TailwindCSS    | Utility-first styling                    |
| TanStack Query | Server-state management / data fetching  |
| Zustand        | Client-state management                  |
| DnD Kit        | Drag & drop for the Kanban board         |
| React Router   | Routing / navigation                     |

## Backend

| Technology | Purpose                                       |
| ---------- | --------------------------------------------- |
| NestJS     | Backend framework                             |
| TypeScript | Type-safe server code                         |
| MongoDB    | Primary database (document store)             |
| Mongoose   | ODM — schemas, models, validation             |
| Swagger    | API documentation (`@nestjs/swagger`)         |
| JWT        | Authentication tokens                         |
| Redis      | Caching, sessions, queues backing store       |
| BullMQ     | Background jobs / scheduled tasks             |

## Storage

| Technology      | Purpose                  |
| --------------- | ------------------------ |
| MinIO or AWS S3 | File / attachment storage |

## Realtime

| Technology | Purpose                              |
| ---------- | ------------------------------------ |
| Socket.IO  | Real-time notifications & board sync |

## Database Choice: MongoDB

This project uses **MongoDB** with **Mongoose** as the ODM.

- Flexible document schema fits evolving project/task structures.
- Embedded documents and references model the hierarchy (epic → story → task).
- Mongoose provides schema validation, hooks, and TypeScript typings.
- Indexes on `projectId`, `sprintId`, `assigneeId`, and `status` keep board and
  backlog queries fast.

## API Documentation: Swagger

- Use `@nestjs/swagger` to auto-generate OpenAPI docs from controllers & DTOs.
- Decorate DTOs with `@ApiProperty()` and controllers with `@ApiTags()`,
  `@ApiOperation()`, `@ApiResponse()`.
- Swagger UI served at `/api/docs`.

## Project Structure (suggested)

```
project-management/
├── backend/          # NestJS API
│   └── src/
│       ├── auth/
│       ├── users/
│       ├── roles/
│       ├── projects/
│       ├── epics/
│       ├── stories/
│       ├── tasks/
│       ├── bugs/
│       ├── sprints/
│       ├── comments/
│       ├── attachments/
│       ├── notifications/
│       └── common/   # guards, interceptors, decorators
├── frontend/         # React + TS + Tailwind app
└── docs/             # project documentation (this folder)
```
