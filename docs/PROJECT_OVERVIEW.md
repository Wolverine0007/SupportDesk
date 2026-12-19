# SupportDesk — Project Overview

## 1. Problem Statement
Customer and internal support inquiries handled via scattered emails or chat messages suffer from lost context, unclear ownership, inconsistent prioritization, and limited visibility into resolution status.

## 2. Project Objectives
- Provide a clean, reliable web portal where users can submit and track support requests.
- Give administrators a single dashboard to monitor, prioritize, assign, and resolve tickets.
- Enforce strict authentication and role-based authorization on the backend API.
- Keep scope focused, readable, and easy to deploy and explain during a technical assessment.

## 3. User Roles

| Role | Description | Provisioning |
| --- | --- | --- |
| `user` | Submits support tickets, tracks status, searches/filters own tickets, edits/deletes own `open` tickets, and posts comments on own tickets | Public registration (`POST /api/auth/register`) |
| `admin` | Views all tickets and live analytics, updates status and priority, assigns tickets to admins, replies to any ticket, and deletes tickets when required | Environment-driven seed script (`npm run seed:admin`) |

## 4. Functional Requirements (Implemented)

- **Authentication:** Register, login, logout, current-user restore (`GET /api/auth/me`), bcrypt password hashing, JWT verification with missing/invalid/expired handling.
- **User Dashboard:** MongoDB-backed counts (`total`, `open`, `inProgress`, `resolved`) and recent tickets list.
- **Ticket Lifecycle:** Create (`title`, `description`, `category`, `priority`), view, search, filter by status/priority, paginate, edit/delete (user: `open` only; admin: any status).
- **Admin Dashboard:** Live analytics (counts, unassigned active, customers, priority & category breakdowns), full ticket table, status/priority updates, admin assignment.
- **Comments:** Chronological conversation thread per ticket displaying author name, role badge, message, and timestamp.
- **Validation & UX:** Client- and server-side validation, loading/empty/error/success states, inline delete confirmation, responsive sidebar drawer.

### Ticket Enumerations
- **Categories:** `Technical Issue`, `Account Issue`, `Billing`, `General Inquiry`
- **Priorities:** `low`, `medium`, `high`
- **Statuses:** `open`, `in-progress`, `resolved`

## 5. Non-Functional Requirements

- **Security:** Backend RBAC (`protect` + `authorize('admin')`), forced `role: "user"` on public signup, `select: false` password hashes, ObjectId checks, environment-based CORS, no stack traces in production.
- **Maintainability:** Clear MVC backend separation and reusable React components with centralized Axios configuration.
- **Reliability:** Consistent JSON response shapes, centralized 404/error middleware, explicit rejection of placeholder credentials.
- **Performance:** Compound MongoDB indexes on `Ticket` and `Comment`, unique index on `User.email`, server-side pagination.
- **Responsiveness:** Bootstrap 5 grid + custom CSS responsive breakpoints for desktop, tablet, and mobile.

## 6. Main Application Workflows

### User Flow
1. Register a new account (or log in) → redirected to `/dashboard`.
2. View summary counts and recent tickets.
3. Click **New Ticket** → submit validated form → redirected to `/tickets/:id`.
4. Edit or delete the ticket while its status remains `open`.
5. Filter and search requests on `/tickets` (`My Tickets`).
6. Exchange replies with support admins inside the ticket conversation thread.

### Admin Flow
1. Log in with seeded admin account → redirected to `/admin`.
2. Inspect ticket totals, unassigned active count, priority distribution, and category distribution.
3. Search and filter all customer tickets across the platform.
4. Open a ticket → assign to an administrator, update priority, transition status (`open` → `in-progress` → `resolved`), and post a staff reply.

## 7. Scope Boundaries & Limitations
Intentionally excluded to keep the project focused:
- Real-time chat / WebSockets
- Email notifications and password-reset emails
- File attachments / uploads
- Payments / billing integration
- Microservices architecture
- Automated frontend E2E tests (backend integration suite is implemented in `server/tests/api.test.js`)
