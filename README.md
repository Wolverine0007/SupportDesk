# SupportDesk — Ticket Management System

A full-stack MERN support-ticket management application that enables users to submit, track, and discuss support requests while giving administrators a centralized dashboard to prioritize, assign, and resolve tickets.

**Repository:** https://github.com/Wolverine0007/SupportDesk  
**Author:** Sanket Banate

---

## Documentation Index

| Document | Description |
| --- | --- |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System architecture, MVC breakdown, auth/RBAC flows, and Mermaid diagrams |
| [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md) | Complete REST API reference with request/response examples and status codes |
| [docs/TESTING.md](docs/TESTING.md) | Automated integration test results, build/lint results, and pending manual tests |
| [docs/AI_DEVELOPMENT.md](docs/AI_DEVELOPMENT.md) | Code0 VS Code extension development activity log (honestly marked pending) |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | MongoDB Atlas, Render, and Vercel deployment guide and checklist |
| [docs/PROJECT_OVERVIEW.md](docs/PROJECT_OVERVIEW.md) | Problem statement, objectives, roles, requirements, and workflows |

---

## A. Project Introduction

- **Project Name:** SupportDesk
- **Short Description:** A responsive full-stack ticket management portal built with MongoDB, Express.js, React (Vite), and Node.js.
- **Problem Statement:** Support requests tracked through scattered emails or chat threads quickly lose context, lack clear ownership, and give requesters no visibility into progress.
- **Proposed Solution:** A centralized web application with JWT authentication, strict backend role-based access control (`user` and `admin`), structured ticket lifecycles (`open` → `in-progress` → `resolved`), threaded comments, and MongoDB-backed dashboards.
- **Project Objectives:**
  - Provide simple, reliable ticket creation, tracking, and commenting for users.
  - Give administrators live visibility, filtering, assignment, and resolution controls.
  - Enforce all authorization and validation rules securely on the backend.
  - Maintain a clean, readable, deployment-ready MERN codebase.

---

## B. Features

Only actually implemented features are listed below:

- **User Registration & Login:** Validated forms, duplicate email rejection, normalized lowercase email storage.
- **JWT Authentication:** Signed JWTs issued on register/login, attached via Axios interceptor, verified on protected endpoints, with session restoration via `GET /api/auth/me` and 401 expiration handling.
- **Password Hashing:** `bcryptjs` hashing via Mongoose pre-save hook; password hashes excluded by default (`select: false`).
- **Role-Based Access Control (RBAC):** `user` and `admin` roles enforced on the backend via `protect` + `authorize('admin')`. Public registration always creates `role: "user"`.
- **User Dashboard:** Live MongoDB counts (`total`, `open`, `inProgress`, `resolved`) and recent tickets table.
- **Admin Dashboard:** Live MongoDB analytics (totals, unassigned active count, customer count, priority and category breakdowns) plus full ticket management table.
- **Ticket Creation:** Form and API supporting `title`, `description`, `category`, and `priority` (`status` defaults to `open`).
- **Ticket Management:** View details, edit or delete own tickets **only while `status === "open"`** (admins may edit/delete any status; deletion cascades to comments).
- **Ticket Status & Priority Management:** Admin-only `PATCH` endpoints to update status (`open`, `in-progress`, `resolved`) and priority (`low`, `medium`, `high`).
- **Ticket Assignment:** Admin-only assignment/unassignment validated against existing `admin` users (`GET /api/admin/admins` populates the dropdown).
- **Comments & Replies:** Chronological threaded conversation on authorized tickets displaying author name, role badge, message, and timestamp.
- **Search & Filtering:** Server-side search (title/description), status/priority filters, and pagination.
- **Input Validation & Error Handling:** Client-side form validation, server-side `express-validator` rules, MongoDB ObjectId checks, centralized `404` and error middleware, and UI loading/empty/success/error states with inline delete confirmation.

---

## C. Technology Stack

| Category | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 8, React Router DOM 7, Axios, Bootstrap 5, React Icons |
| **Backend** | Node.js (v20), Express 5, Mongoose 9, `cors`, `dotenv` |
| **Database** | MongoDB / MongoDB Atlas |
| **Authentication & Security** | `jsonwebtoken` (JWT), `bcryptjs`, `express-validator`, environment-configured CORS |
| **Development Tools** | Nodemon, Oxlint, Git & GitHub, Node built-in `assert` & `fetch` integration test runner |
| **Deployment Platforms (Planned)** | Vercel (Frontend), Render (Backend), MongoDB Atlas (Database) |

---

## D. Application Architecture

Requests flow from the React SPA through a centralized Axios client to the Express 5 REST API, where middleware verifies identity, role, and input before controllers query MongoDB Atlas via Mongoose models.

```mermaid
flowchart LR
    React["React 19 Frontend (client/)"] --> Axios["Axios Client (services/api.js)"]
    Axios -->|"HTTP/JSON + Bearer JWT"| Express["Express 5 REST API (server/)"]
    Express --> Middleware["Middleware (CORS, Auth, RBAC, Validation)"]
    Middleware --> Controllers["Controllers (Business Logic)"]
    Controllers --> Mongoose["Mongoose 9 Models"]
    Mongoose --> Atlas["MongoDB Atlas"]
```

- **Frontend (`client/`):** Role-aware routing (`ProtectedRoute`), `AuthContext` session state, reusable components (`TicketTable`, `StatusBadge`, `Sidebar`, `Navbar`), and centralized API helpers.
- **Middleware (`server/middleware/`):** Restricts CORS origins via `CLIENT_URL`, verifies Bearer JWTs, enforces role permissions, validates request bodies/params/queries, and handles `404` and unexpected errors without leaking production stack traces.
- **Controllers (`server/controllers/`):** Enforce ownership rules, ticket status transition rules, admin assignment checks, search/filter/pagination, and aggregation queries.
- **Models (`server/models/`):** Define schema validation, password hashing hooks, ObjectId references, timestamps, and query indexes.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for sequence and authorization flowcharts.

---

## E. Project Folder Structure

```text
SupportDesk/
├── client/                        # React + Vite frontend
│   ├── public/                    # Static public assets
│   ├── src/
│   │   ├── assets/                # Images & SVG assets
│   │   ├── components/            # Reusable UI components
│   │   │   ├── ErrorMessage.jsx
│   │   │   ├── Loading.jsx
│   │   │   ├── Navbar.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   ├── StatusBadge.jsx
│   │   │   └── TicketTable.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx    # Auth state & 401 session handler
│   │   ├── pages/                 # Route-level pages (User & Admin)
│   │   │   ├── AdminDashboard.jsx
│   │   │   ├── CreateTicket.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── MyTickets.jsx
│   │   │   ├── NotFound.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── TicketDetails.jsx
│   │   │   └── UserDashboard.jsx
│   │   ├── services/
│   │   │   └── api.js             # Centralized Axios configuration
│   │   ├── App.jsx                # Route definitions & layout shell
│   │   ├── index.css              # Theme tokens & responsive styles
│   │   └── main.jsx               # App entry point (Bootstrap + CSS)
│   ├── .env.example
│   ├── package.json
│   ├── vercel.json                # SPA rewrite fallback for Vercel
│   └── vite.config.js             # Vite config with React dedupe
├── server/                        # Express + Mongoose backend
│   ├── config/db.js               # MongoDB Atlas connection
│   ├── controllers/               # Route business logic
│   ├── middleware/                # Auth, RBAC, validation, 404, errors
│   ├── models/                    # User, Ticket, Comment schemas
│   ├── routes/                    # Express routers (/auth, /tickets, /admin)
│   ├── scripts/seedAdmin.js       # Idempotent admin seeding script
│   ├── tests/api.test.js          # Automated API integration tests (17 cases)
│   ├── utils/                     # Shared constants & JWT helpers
│   ├── .env.example
│   ├── app.js                     # Express app setup
│   ├── package.json
│   └── server.js                  # Entry point & server startup
├── docs/                          # Project documentation
│   ├── ARCHITECTURE.md
│   ├── API_DOCUMENTATION.md
│   ├── TESTING.md
│   ├── AI_DEVELOPMENT.md
│   ├── DEPLOYMENT.md
│   ├── PROJECT_OVERVIEW.md
│   └── screenshots/               # Placeholder folder for app screenshots
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

---

## F. Database Design

Three Mongoose collections with timestamps, validation, ObjectId references, and targeted indexes:

```mermaid
erDiagram
    USER ||--o{ TICKET : "creates"
    USER ||--o{ TICKET : "assigned to"
    USER ||--o{ COMMENT : "authors"
    TICKET ||--o{ COMMENT : "contains"

    USER {
        ObjectId _id PK
        string name
        string email UK
        string password "bcrypt, select: false"
        string role "user | admin"
    }

    TICKET {
        ObjectId _id PK
        string title
        string description
        string category
        string priority "low | medium | high"
        string status "open | in-progress | resolved"
        ObjectId createdBy FK
        ObjectId assignedTo FK "nullable"
    }

    COMMENT {
        ObjectId _id PK
        ObjectId ticketId FK
        ObjectId userId FK
        string message
    }
```

- **User:** `name` (2–80 chars), `email` (unique, normalized lowercase, validated), `password` (min 6 chars, hashed, `select: false`), `role` (`user` | `admin`, default `user`).
- **Ticket:** `title` (3–150 chars), `description` (10–3000 chars), `category` (`Technical Issue` | `Account Issue` | `Billing` | `General Inquiry`), `priority` (`low` | `medium` | `high`), `status` (`open` | `in-progress` | `resolved`), `createdBy` (`User` ref), `assignedTo` (optional `User` ref). Indexed on `{ createdBy: 1, createdAt: -1 }`, `{ status: 1, priority: 1 }`, `{ assignedTo: 1 }`.
- **Comment:** `ticketId` (`Ticket` ref), `userId` (`User` ref), `message` (1–2000 chars, trimmed). Indexed on `{ ticketId: 1, createdAt: 1 }`.

---

## G. API Documentation

Full request/response examples and error formats are documented in [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md).

### Health
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server and MongoDB connection status |

### Authentication
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new regular `user` (ignores supplied `role`) |
| `POST` | `/api/auth/login` | Public | Authenticate user/admin and return JWT |
| `GET` | `/api/auth/me` | JWT | Get authenticated user profile |

### Tickets
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/tickets` | JWT | Create a new support ticket |
| `GET` | `/api/tickets` | JWT | List visible tickets (`search`, `status`, `priority`, `category`, `page`, `limit`) + `stats` |
| `GET` | `/api/tickets/:id` | Owner / Admin | Get single authorized ticket |
| `PUT` | `/api/tickets/:id` | Owner (`open` only) / Admin | Update ticket fields |
| `DELETE` | `/api/tickets/:id` | Owner (`open` only) / Admin | Delete ticket and cascade-delete comments |
| `PATCH` | `/api/tickets/:id/status` | Admin | Update ticket status |
| `PATCH` | `/api/tickets/:id/priority` | Admin | Update ticket priority |

### Comments
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/tickets/:id/comments` | Owner / Admin | List ticket comments chronologically |
| `POST` | `/api/tickets/:id/comments` | Owner / Admin | Add a validated comment |

### Admin
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/admin/analytics` | Admin | Live ticket, priority, category, and user counts |
| `GET` | `/api/admin/tickets` | Admin | List/filter/paginate all tickets |
| `GET` | `/api/admin/admins` | Admin | List admin accounts for assignment dropdown |
| `PATCH` | `/api/admin/tickets/:id/assign` | Admin | Assign or unassign a ticket to an admin |

---

## H. Installation and Setup

### 1. Prerequisites
- Node.js 18+ (tested with Node v20)
- npm 9+
- MongoDB Atlas cluster (or local MongoDB server)

### 2. Clone the Repository
```bash
git clone https://github.com/Wolverine0007/SupportDesk.git
cd SupportDesk
```

### 3. Install Backend Dependencies
```bash
cd server
npm install
```

### 4. Install Frontend Dependencies
```bash
cd ../client
npm install
```

### 5. Configure Environment Variables
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```
Fill in your real values inside `server/.env` and `client/.env` (never commit `.env` files).

### 6. Configure MongoDB Atlas
Create a cluster and database user in MongoDB Atlas, allow your IP in **Network Access**, and copy the SRV connection string into `MONGODB_URI` in `server/.env` (with `/supportdesk` before `?` and no angle brackets around the password).

### 7. Seed the Administrator Account
```bash
cd server
npm run seed:admin
```

### 8. Start the Backend Server
```bash
cd server
npm run dev
```
(Or `npm start` for production mode.)

### 9. Start the Frontend App
```bash
cd client
npm run dev
```
Open `http://localhost:5173`.

> **macOS note:** AirPlay Receiver uses port `5000` by default. If you encounter `403 Forbidden` on `localhost:5000`, set `PORT=5001` in `server/.env` and `VITE_API_URL=http://localhost:5001/api` in `client/.env`.

---

## I. Environment Variables

### Backend (`server/.env.example`)
```env
PORT=5000
MONGODB_URI=
JWT_SECRET=
NODE_ENV=development
CLIENT_URL=http://localhost:5173
ADMIN_NAME=
ADMIN_EMAIL=
ADMIN_PASSWORD=
```

### Frontend (`client/.env.example`)
```env
VITE_API_URL=http://localhost:5000/api
```

---

## J. Testing

Full test cases and execution details are documented in [docs/TESTING.md](docs/TESTING.md).

### Actually Executed & Verified
- **Backend Integration Suite (`server/tests/api.test.js`):** **17/17 passed** against an isolated local MongoDB database (health check, 404 handling, register validation, forced `role: "user"`, duplicate email rejection, login success/failure, missing/invalid/expired JWT, ticket CRUD, search/filter, cross-user 403 isolation, admin RBAC 403, ObjectId 400/404, comment validation/creation, admin analytics/status/priority/assign/reply, post-`in-progress` edit/delete denial).
- **Admin Seed Script (`npm run seed:admin`):** Verified idempotent on local test DB and successfully connected & seeded admin in MongoDB Atlas.
- **Live Health & CORS Check:** Verified `GET /api/health` returns `"database": "connected"` and CORS preflight allows `http://localhost:5173`.
- **Frontend Build & Lint:** `cd client && npm run build` succeeded (`105 modules`, `223ms`); `cd client && npm run lint` passed with `0 errors` (`1` minor Fast Refresh warning in `AuthContext.jsx`).

### Run Tests Yourself
```bash
# Backend API integration tests (ALWAYS use an isolated test DB URI — drops DB!)
cd server
TEST_MONGODB_URI=mongodb://127.0.0.1:27017/supportdesk_test npm test

# Frontend build & lint
cd client
npm run build
npm run lint
```

### Not Yet Performed
- Automated browser E2E testing and live deployed-environment verification (pending deployment).
- Manual Postman collection walkthrough (automated equivalent runs via `server/tests/api.test.js`).

---

## K. Screenshots and Demonstration

Screenshots have not been captured yet. Add genuine screenshots to `docs/screenshots/` and link them below:

| Screen | File (Pending) |
| --- | --- |
| Login Page | `docs/screenshots/login.png` — _Pending_ |
| Registration Page | `docs/screenshots/register.png` — _Pending_ |
| User Dashboard | `docs/screenshots/user-dashboard.png` — _Pending_ |
| Create Ticket Page | `docs/screenshots/create-ticket.png` — _Pending_ |
| Ticket Details & Comments | `docs/screenshots/ticket-details.png` — _Pending_ |
| Admin Dashboard | `docs/screenshots/admin-dashboard.png` — _Pending_ |
| Admin Ticket Management | `docs/screenshots/admin-ticket-management.png` — _Pending_ |

---

## L. Deployment

**Current Status:** Not yet deployed. Full instructions are in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

- **Frontend (Vercel):** Root directory `client`, build `npm run build`, output `dist`, env `VITE_API_URL`. `client/vercel.json` is included for React Router refresh fallback.
- **Backend (Render):** Root directory `server`, build `npm install`, start `npm start`, health path `/api/health`, env `NODE_ENV`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL`, and `ADMIN_*` for initial seeding.
- **Database:** MongoDB Atlas SRV connection stored only in Render environment variables.
- **Live Application URL:** _Pending deployment_
- **Live Backend API URL:** _Pending deployment_

---

## M. Known Limitations and Future Improvements

### Current Limitations
- No real-time updates (users refresh or reopen tickets to see new replies).
- No email notifications or password-reset flows.
- No file/image attachments on tickets or comments.
- JWT is stored in `localStorage` without refresh-token rotation or revocation lists.
- Code0 VS Code extension activity entries in [docs/AI_DEVELOPMENT.md](docs/AI_DEVELOPMENT.md) are pending author verification.
- Deployment to Render and Vercel is configured but not yet published.

### Possible Future Improvements
- Email notifications on ticket creation, status changes, and replies.
- Real-time updates via WebSockets (Socket.IO).
- File attachments backed by cloud object storage.
- SLA tracking, ticket assignment history, and richer analytics charts.
- `HttpOnly` cookie-based session handling with refresh tokens.

---

## N. Author and Project Information

- **Author:** Sanket Banate
- **Project:** SupportDesk — Ticket Management System
- **Repository:** https://github.com/Wolverine0007/SupportDesk
