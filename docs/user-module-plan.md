# User Module — Plan

Planning document for the **User & Access** module of SprintIQ. This is the
foundation module: authentication, users, roles, permissions, and invitations.
Build this **before** wiring ownership/role visibility into Projects.

> Tech: NestJS + Mongoose + Swagger (backend), React + TS + Tailwind (frontend),
> JWT auth, bcrypt password hashing.

---

## 1. Decision: how do people get accounts?

**No public self-signup.** Access is **invite-only** (correct for an internal,
single-company tool). Below are the realistic options; the recommended one is
the flow you described.

| Option | Flow | Pros | Cons |
| ------ | ---- | ---- | ---- |
| **A. Invite + set password (RECOMMENDED)** | Admin invites by email → invitee opens tokenized link → sets name + password → logs in | Secure, standard B2B flow, clean separation of invite vs login | One extra screen (accept-invite) |
| B. Magic link / passwordless | Invite link logs them straight in; no password | Fewest steps | Weak for repeat logins; email becomes the only key |
| C. Temp password emailed | Admin creates user, system emails a temp password, must change on first login | Simple to build | Password travels in email (insecure); extra "force change" logic |

**Recommendation: Option A** — exactly the flow you proposed. It is the
industry-standard invite flow (Jira, Linear, GitHub orgs all work this way).

### The flow (Option A)

```
┌─────────────┐
│ Admin / PM  │  POST /invitations  { email, roleId }
└──────┬──────┘
       │  create invite (status=PENDING, token hashed, expires in 72h)
       ▼
   ✉  Email sent  →  link: /accept-invite?token=XXXX
       │
       ▼
┌──────────────┐
│   Invitee    │  GET /invitations/verify?token=XXXX   (validate, show email)
│ opens link   │  POST /invitations/accept { token, name, password }
└──────┬───────┘
       │  → create User (status=ACTIVE), invite status=ACCEPTED
       ▼
┌──────────────┐
│   Invitee    │  POST /auth/login { email, password }
│   logs in    │  → access token (JWT ~15m) + refresh token (~7d)
└──────────────┘
```

### Bootstrap problem (important)

If sign-up is invite-only, **who sends the first invite?** → On first startup,
**seed one SUPER_ADMIN** from env vars (`SEED_ADMIN_EMAIL`,
`SEED_ADMIN_PASSWORD`). That admin then invites everyone else.

---

## 2. Feature sub-modules (build list)

The "User module" is really **six** cohesive sub-modules:

| # | Sub-module | Responsibility |
| - | ---------- | -------------- |
| 1 | **Authentication** | Login, logout, token refresh, current user (`me`), forgot/reset password |
| 2 | **Invitations** | Create/send invite, verify token, accept invite, resend, revoke, list pending |
| 3 | **Users** | List (search + pagination + filters), view, update, activate/deactivate, delete, stats |
| 4 | **Roles** | Named roles (Admin, Manager, Team Lead, Developer, QA…) — CRUD |
| 5 | **Permissions** | Catalogue of `resource:action` permissions; assigned to roles |
| 6 | **Profile / Account** | A user's own profile: view/update, change password, avatar |

---

## 3. Roles & Permissions (RBAC)

### Seeded roles

| Role key | Label | Typical access |
| -------- | ----- | -------------- |
| `SUPER_ADMIN` | Super Admin (CEO/Owner) | Everything, incl. managing admins |
| `ADMIN` | Admin | Manage users, roles, all projects |
| `MANAGER` | Manager | See all projects, manage teams/projects |
| `TEAM_LEAD` | Team Lead | Manage own team's projects |
| `DEVELOPER` | Developer | See assigned / own projects |
| `QA` | QA | See assigned / own projects |
| `VIEWER` | Viewer | Read-only |

> This is where the earlier "CEO/manager see all, lead/developer see my
> projects" requirement gets implemented — as **permissions**, not hard-coded.

### Permission model

Permissions are simple `resource:action` strings, grouped by resource:

```
user:invite   user:read   user:update   user:delete
role:read     role:manage
project:create project:read:all  project:read:own  project:update  project:delete
```

- A **Role** holds a list of permission keys.
- A guard (`PermissionsGuard`) checks the current user's role permissions.
- `project:read:all` vs `project:read:own` is what drives "see all" vs "see my
  projects" — Projects list will read these to scope its query.

---

## 4. Data model (MongoDB collections)

| Collection | Key fields |
| ---------- | ---------- |
| `users` | `name`, `email` (unique, lowercase), `passwordHash`, `role` (key/ref), `status` (`ACTIVE` / `INVITED` / `DISABLED`), `avatarUrl?`, `lastLoginAt?`, timestamps |
| `roles` | `key` (unique), `name`, `description`, `permissions: string[]`, `isSystem` (block deletion of seeded roles) |
| `invitations` | `email`, `roleId/roleKey`, `tokenHash`, `status` (`PENDING`/`ACCEPTED`/`REVOKED`/`EXPIRED`), `invitedBy`, `expiresAt`, `acceptedAt?` |
| `permissions` *(optional)* | `key`, `description`, `group` — can also be a static config file instead of a collection |

Notes:
- Store **only the hash** of invite & reset tokens (never the raw token).
- `passwordHash` via **bcrypt**; never returned by any API (`select: false`).
- Refresh tokens: start simple (stateless JWT). Optional later: a
  `refresh_tokens` collection for revocation / rotation.

---

## 5. API endpoints (grouped by sub-module)

### Auth — `/auth`
| Method | Path | Auth | Purpose |
| ------ | ---- | ---- | ------- |
| POST | `/auth/login` | public | email + password → access + refresh token |
| POST | `/auth/logout` | user | invalidate refresh token / clear cookie |
| POST | `/auth/refresh` | refresh token | issue new access token |
| GET | `/auth/me` | user | current user + role + permissions |
| POST | `/auth/forgot-password` | public | send reset link |
| POST | `/auth/reset-password` | public (token) | set new password via token |

### Invitations — `/invitations`
| Method | Path | Auth | Purpose |
| ------ | ---- | ---- | ------- |
| POST | `/invitations` | `user:invite` | create + email an invite |
| GET | `/invitations` | `user:read` | list pending/all invites (paginated) |
| POST | `/invitations/:id/resend` | `user:invite` | resend email (new token) |
| DELETE | `/invitations/:id` | `user:invite` | revoke a pending invite |
| GET | `/invitations/verify` | public | `?token=` → validate, return invitee email |
| POST | `/invitations/accept` | public | `{ token, name, password }` → create user |

### Users — `/users`
| Method | Path | Auth | Purpose |
| ------ | ---- | ---- | ------- |
| GET | `/users` | `user:read` | list — search, filter (role/status), **pagination** |
| GET | `/users/stats` | `user:read` | counts for cards (total, active, pending, by role) |
| GET | `/users/:id` | `user:read` | single user |
| PATCH | `/users/:id` | `user:update` | update role / profile |
| PATCH | `/users/:id/status` | `user:update` | activate / deactivate |
| DELETE | `/users/:id` | `user:delete` | soft-delete / disable |

### Roles & Permissions — `/roles`, `/permissions`
| Method | Path | Auth | Purpose |
| ------ | ---- | ---- | ------- |
| GET | `/roles` | `role:read` | list roles + their permissions |
| POST | `/roles` | `role:manage` | create role |
| PATCH | `/roles/:id` | `role:manage` | update role / permissions |
| DELETE | `/roles/:id` | `role:manage` | delete (non-system only) |
| GET | `/permissions` | `role:read` | full permission catalogue (grouped) |

### Profile — `/profile`
| Method | Path | Auth | Purpose |
| ------ | ---- | ---- | ------- |
| GET | `/profile` | user | own profile (alias of `/auth/me`) |
| PATCH | `/profile` | user | update own name/avatar |
| POST | `/profile/change-password` | user | current + new password |

---

## 6. Security checklist

- [ ] Passwords hashed with **bcrypt**; `passwordHash` never serialized.
- [ ] **JWT access token** short-lived (~15 min) + **refresh token** (~7 days).
- [ ] Decide token transport: **httpOnly cookie** (safer) vs `Authorization` header.
- [ ] Invite/reset tokens: random ≥32 bytes, **store hash only**, expire (72h / 1h).
- [ ] Guards: `JwtAuthGuard` (global) + `@Public()` decorator for open routes + `PermissionsGuard`.
- [ ] Generic auth errors ("Invalid email or password") — no user enumeration.
- [ ] Rate-limit login & accept endpoints (later, via `@nestjs/throttler`).

---

## 7. Build order (phased)

**Phase 1 — Auth core**
- `users` + `roles` schemas, seed roles + SUPER_ADMIN from env.
- `POST /auth/login`, `GET /auth/me`, `POST /auth/logout`.
- JWT module + `JwtAuthGuard` (global) + `@Public()` + `@CurrentUser()`.

**Phase 2 — Invitations**
- `invitations` schema, create/verify/accept/resend/revoke.
- Email sending — **dev: log the invite link to console**; real SMTP later.

**Phase 3 — Users & Roles management**
- `/users` CRUD + `/users/stats` + pagination/search/filter.
- `/roles` CRUD + `/permissions` catalogue + `PermissionsGuard`.

**Phase 4 — Frontend**
- Pages: `/login`, `/accept-invite`, `/forgot-password`, `/reset-password`.
- Auth store/context + axios interceptor (attach token, refresh on 401).
- Users list (cards + table + pagination, reusing the Projects patterns),
  Invite drawer, edit-role/status, Roles screen.

**Phase 5 — Hardening**
- Forgot/reset password, refresh-token rotation, throttling.
- Wire `project:read:all` vs `project:read:own` into the Projects list.

---

## 8. Frontend pages & flows

| Page | Notes |
| ---- | ----- |
| `/login` | email + password, field validation, error toast |
| `/accept-invite?token=` | verify token → set name + password → redirect to login |
| `/forgot-password`, `/reset-password?token=` | reset flow |
| `/users` | stats cards + paginated table (reuse Projects UI patterns) + Invite drawer |
| `/roles` | roles list + permission checkboxes |
| `/profile` | own profile + change password (lives under Settings) |
| Route guards | redirect unauthenticated → `/login`; gate routes by permission |

---

## 9. Decisions to confirm before building

1. **Email**: real SMTP now, or **dev mode = log invite link to console** for now? (Recommend: dev log now, SMTP later.)
2. **Token transport**: httpOnly cookie (more secure) or `Authorization: Bearer` header in localStorage (simpler)? (Recommend: header for MVP, cookie later.)
3. **Roles**: fully editable in the UI, or **fixed seeded roles** for the MVP with editable permissions later? (Recommend: seeded + read-only for MVP.)
4. **Refresh tokens**: implement now or **Phase 5**? (Recommend: simple access token now; refresh in Phase 5.)

---

## 10. Related docs

- [Overview](./overview.md) · [Core Modules](./core-modules.md) ·
  [Module List](./modules-list.md) · [Tech Stack](./techstack.md) ·
  [Sprint-wise Plan](./sprint-wise-plan.md)
