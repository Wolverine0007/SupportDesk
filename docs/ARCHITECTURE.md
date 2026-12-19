# SupportDesk — System Architecture

This document describes the actual implemented architecture of **SupportDesk**, a MERN-stack ticket management system.

## 1. High-Level Architecture

```mermaid
flowchart LR
    Browser["User / Admin Browser"] --> React["React 19 + Vite SPA (client/)"]
    React --> Axios["Axios Client (src/services/api.js)"]
    Axios -->|"HTTP/JSON + Bearer JWT"| Express["Express 5 REST API (server/)"]
    Express --> Middleware["Middleware Layer (CORS, JSON, Auth, RBAC, Validation)"]
    Middleware --> Controllers["Controllers (MVC Business Logic)"]
    Controllers --> Models["Mongoose 9 Models (User, Ticket, Comment)"]
    Models --> Mongo["MongoDB Atlas"]
```

### Layer Responsibilities

| Layer | Location | Responsibility |
| --- | --- | --- |
| **Presentation (Frontend)** | `client/src/pages/`, `client/src/components/` | Role-aware UI, forms, tables, badges, responsive layout, loading/empty/error states |
| **State & Routing** | `client/src/context/AuthContext.jsx`, `client/src/App.jsx`, `ProtectedRoute.jsx` | Session restore via `GET /api/auth/me`, auth actions, route guards, role redirects |
| **API Service** | `client/src/services/api.js` | Centralized Axios instance (`VITE_API_URL`), Bearer token header injection, 401 session-expiration handling |
| **HTTP Entry & Middleware** | `server/app.js`, `server/middleware/` | CORS allowlist, JSON body parsing (`1mb` limit), JWT verification, role checks, `express-validator` formatting, 404 & centralized error handling |
| **Controllers** | `server/controllers/` | Request orchestration, ownership checks, business rules (`open`-only user edits/deletes), pagination, MongoDB aggregations |
| **Models (Data Layer)** | `server/models/` | Schema validation, password hashing pre-save hook, ObjectId references, timestamps, query indexes |
| **Database** | MongoDB Atlas | Persistent document storage for `users`, `tickets`, and `comments` |

---

## 2. Frontend Architecture

```text
client/src/
├── main.jsx                   # React root + Bootstrap 5 CSS + index.css
├── App.jsx                    # BrowserRouter, AuthProvider, route tree, AppShell
├── index.css                  # Design tokens, layout shell, badges, tables, responsive rules
├── context/AuthContext.jsx    # user, loading, isAdmin, login, register, logout, 401 listener
├── services/api.js            # Axios instance, interceptors, authAPI, ticketAPI, adminAPI
├── components/
│   ├── ProtectedRoute.jsx     # Redirects unauthenticated or unauthorized-role users
│   ├── Sidebar.jsx            # Role-specific navigation + mobile drawer
│   ├── Navbar.jsx             # Current user display, role badge, logout, mobile toggle
│   ├── TicketTable.jsx        # Reusable table with optional requester/assignee columns
│   ├── StatusBadge.jsx        # StatusBadge and PriorityBadge components
│   ├── Loading.jsx            # Inline and full-page spinner state
│   └── ErrorMessage.jsx       # Dismissible alert component
└── pages/
    ├── Login.jsx              # Email/password login + session-expired notice
    ├── Register.jsx           # Public user registration (always role=user on backend)
    ├── UserDashboard.jsx      # User stats cards + recent 5 tickets
    ├── MyTickets.jsx          # Search, status/priority filter, paginated ticket list
    ├── CreateTicket.jsx       # Validated ticket submission form
    ├── TicketDetails.jsx      # Ticket view, edit/delete (open only for users), admin controls, comments
    ├── AdminDashboard.jsx     # Analytics cards, priority/category breakdowns, all-ticket management
    └── NotFound.jsx           # 404 fallback page
```

### Vite Configuration Note
`client/vite.config.js` configures `resolve: { dedupe: ['react', 'react-dom'] }` to prevent duplicate React instances when packages exist in parent directories.

---

## 3. Backend MVC Architecture

```text
server/
├── server.js                  # Loads dotenv, validates JWT_SECRET, connects DB, listens on PORT
├── app.js                     # Configures CORS, JSON parser, health endpoint, routes, 404 & error handlers
├── config/db.js               # Mongoose connection (rejects missing/placeholder MONGODB_URI)
├── utils/
│   ├── constants.js           # Shared enums: categories, priorities, statuses, roles
│   └── generateToken.js       # JWT sign/verify helpers (rejects missing/placeholder JWT_SECRET)
├── models/
│   ├── User.js                # name, email (unique), password (select: false, bcrypt), role
│   ├── Ticket.js              # title, description, category, priority, status, createdBy, assignedTo
│   └── Comment.js             # ticketId, userId, message
├── middleware/
│   ├── authMiddleware.js      # protect: verifies Bearer JWT and loads current User
│   ├── roleMiddleware.js      # authorize(...roles): returns 403 if role not permitted
│   ├── validateMiddleware.js  # Formats express-validator failures as 400 JSON
│   ├── notFoundMiddleware.js  # Returns 404 JSON for unmatched routes
│   └── errorMiddleware.js     # Maps CastError, duplicate key (11000), ValidationError, JWT errors
├── controllers/
│   ├── authController.js      # register, login, getMe
│   ├── ticketController.js    # create, list, getById, update, delete, status/priority patch
│   ├── commentController.js   # getComments, addComment
│   └── adminController.js     # getAnalytics, getAllTickets, getAdminUsers, assignTicket
├── routes/
│   ├── authRoutes.js          # /api/auth/*
│   ├── ticketRoutes.js        # /api/tickets/* (mounts commentRoutes at /:id/comments)
│   ├── commentRoutes.js       # mergeParams router for comments
│   └── adminRoutes.js         # /api/admin/* (protected + authorize('admin'))
├── scripts/seedAdmin.js       # Idempotent admin account creator driven by ADMIN_* env vars
└── tests/api.test.js          # 17 integration tests against an isolated TEST_MONGODB_URI
```

---

## 4. Authentication Flow

```mermaid
sequenceDiagram
    participant U as Browser (React)
    participant A as Axios (api.js)
    participant E as Express API
    participant DB as MongoDB Atlas

    U->>A: Submit login or register form
    A->>E: POST /api/auth/login (or /register)
    E->>DB: Query or create User (bcrypt hash / compare)
    DB-->>E: User document (role forced to "user" on register)
    E-->>A: 200/201 { token (JWT), user (safe fields) }
    A-->>U: Save token in localStorage ("supportdesk_token")

    Note over U,E: Subsequent requests & page refresh
    U->>A: Call protected API / load app
    A->>E: Request with Authorization: Bearer <token>
    E->>E: Verify JWT signature & expiration
    E->>DB: User.findById(decoded.id)
    DB-->>E: User document
    E-->>A: 200 data (or 401 if missing/invalid/expired)
    A-->>U: On 401, clear token and dispatch "supportdesk:unauthorized"
```

---

## 5. Authorization & Access Control Flow

All permissions are enforced on the **backend** — frontend checks (`ProtectedRoute`, hiding admin panels) are for UX only.

```mermaid
flowchart TD
    Req["Incoming API Request"] --> Protect{"Valid Bearer JWT?"}
    Protect -- "No" --> R401["401 Unauthorized"]
    Protect -- "Yes" --> RoleCheck{"Route requires admin?"}
    RoleCheck -- "Yes & role !== admin" --> R403A["403 Forbidden"]
    RoleCheck -- "No, or role === admin" --> OwnerCheck{"Ticket / Comment route?"}
    OwnerCheck -- "No" --> Allow["Proceed to Controller"]
    OwnerCheck -- "Yes" --> IsAdmin{"role === admin?"}
    IsAdmin -- "Yes" --> Allow
    IsAdmin -- "No" --> IsOwner{"ticket.createdBy === req.user._id?"}
    IsOwner -- "No" --> R403B["403 Forbidden"]
    IsOwner -- "Yes" --> ActionCheck{"PUT or DELETE?"}
    ActionCheck -- "No (GET / Comment)" --> Allow
    ActionCheck -- "Yes & status === open" --> Allow
    ActionCheck -- "Yes & status !== open" --> R403C["403 Forbidden (only open tickets)"]
```

---

## 6. Database Relationships

```mermaid
erDiagram
    USER ||--o{ TICKET : "creates (createdBy)"
    USER ||--o{ TICKET : "assigned to (assignedTo)"
    USER ||--o{ COMMENT : "authors (userId)"
    TICKET ||--o{ COMMENT : "contains (ticketId)"

    USER {
        ObjectId _id PK
        string name
        string email UK
        string password "hashed, select: false"
        string role "user | admin"
        date createdAt
        date updatedAt
    }

    TICKET {
        ObjectId _id PK
        string title
        string description
        string category "Technical Issue | Account Issue | Billing | General Inquiry"
        string priority "low | medium | high"
        string status "open | in-progress | resolved"
        ObjectId createdBy FK
        ObjectId assignedTo FK "nullable"
        date createdAt
        date updatedAt
    }

    COMMENT {
        ObjectId _id PK
        ObjectId ticketId FK
        ObjectId userId FK
        string message
        date createdAt
        date updatedAt
    }
```

### Indexes
- `users.email`: unique index created via `unique: true`
- `tickets`: `{ createdBy: 1, createdAt: -1 }`, `{ status: 1, priority: 1 }`, `{ assignedTo: 1 }`
- `comments`: `{ ticketId: 1, createdAt: 1 }`
