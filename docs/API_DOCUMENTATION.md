# SupportDesk — API Documentation

Complete REST API reference based directly on the implemented Express 5 routes and controllers in `server/`.

- **Local Base URL:** `http://localhost:5001/api` (port `5000` is occupied by AirPlay Receiver on macOS; default fallback in code is `5000` if `PORT` is unset)
- **Content Type:** `application/json`
- **Authentication:** `Authorization: Bearer <jwt_token>` for protected endpoints

---

## Common Error Format

All error responses return JSON with `success: false`:

```json
{
  "success": false,
  "message": "Human-readable error description."
}
```

Validation errors (`400`) also include an `errors` array:

```json
{
  "success": false,
  "message": "Title must be between 3 and 150 characters.",
  "errors": [
    { "field": "title", "message": "Title must be between 3 and 150 characters." }
  ]
}
```

| Status Code | Meaning |
| --- | --- |
| `200` | Request succeeded |
| `201` | Resource created |
| `400` | Validation failed, invalid ObjectId, or invalid assignment target |
| `401` | Missing, invalid, or expired JWT token; wrong login credentials |
| `403` | Authenticated but forbidden by role, ownership, or ticket-status rule |
| `404` | Route or resource not found |
| `409` | Conflict (e.g., duplicate email during registration) |
| `500` | Unexpected server error (stack trace hidden when `NODE_ENV=production`) |

---

## 1. Health Endpoint

### `GET /api/health`
- **Access:** Public
- **Description:** Returns API status and Mongoose connection state.
- **Response (`200`):**
```json
{
  "success": true,
  "status": "ok",
  "database": "connected",
  "timestamp": "2026-12-19T11:56:29.963Z"
}
```

---

## 2. Authentication APIs

### `POST /api/auth/register`
- **Access:** Public
- **Description:** Registers a new regular user. Any `role` supplied by the client is ignored — created accounts always have `role: "user"`.
- **Request Body:**
  - `name` (string, required, 2–80 chars)
  - `email` (string, required, valid email, normalized lowercase)
  - `password` (string, required, 6–128 chars)
- **Example Request:**
```json
{
  "name": "Alice User",
  "email": "alice@example.com",
  "password": "password123"
}
```
- **Response (`201`):**
```json
{
  "success": true,
  "message": "Account registered successfully.",
  "token": "<jwt_token>",
  "user": {
    "id": "6763f1a2c3b4d5e6f7a8b9c0",
    "name": "Alice User",
    "email": "alice@example.com",
    "role": "user",
    "createdAt": "2026-12-19T11:00:00.000Z",
    "updatedAt": "2026-12-19T11:00:00.000Z"
  }
}
```
- **Errors:** `400` validation failure, `409` duplicate email.

### `POST /api/auth/login`
- **Access:** Public
- **Description:** Authenticates an existing user or admin and issues a JWT (`JWT_EXPIRES_IN`, default `7d`).
- **Request Body:** `email`, `password`
- **Response (`200`):** Same shape as register (`success`, `message`, `token`, `user`).
- **Errors:** `400` validation failure, `401` invalid email or password.

### `GET /api/auth/me`
- **Access:** Authenticated (`user` or `admin`)
- **Description:** Returns the profile of the currently authenticated user (without password hash).
- **Response (`200`):**
```json
{
  "success": true,
  "user": {
    "id": "6763f1a2c3b4d5e6f7a8b9c0",
    "name": "Alice User",
    "email": "alice@example.com",
    "role": "user",
    "createdAt": "2026-12-19T11:00:00.000Z",
    "updatedAt": "2026-12-19T11:00:00.000Z"
  }
}
```
- **Errors:** `401` missing, invalid, or expired token.

---

## 3. Ticket APIs

Valid enums (defined in `server/utils/constants.js`):
- `category`: `"Technical Issue"`, `"Account Issue"`, `"Billing"`, `"General Inquiry"`
- `priority`: `"low"`, `"medium"`, `"high"`
- `status`: `"open"`, `"in-progress"`, `"resolved"`

### `POST /api/tickets`
- **Access:** Authenticated
- **Description:** Creates a ticket owned by `req.user._id` with initial `status: "open"`.
- **Request Body:**
  - `title` (string, required, 3–150 chars)
  - `description` (string, required, 10–3000 chars)
  - `category` (enum, required)
  - `priority` (enum, optional, default `"medium"`)
- **Response (`201`):**
```json
{
  "success": true,
  "message": "Ticket created successfully.",
  "ticket": {
    "_id": "6763f2b1c3b4d5e6f7a8b9c1",
    "title": "Cannot reset password",
    "description": "The reset password link returns a blank page on Chrome.",
    "category": "Account Issue",
    "priority": "medium",
    "status": "open",
    "createdBy": { "_id": "...", "name": "Alice User", "email": "alice@example.com", "role": "user" },
    "assignedTo": null,
    "createdAt": "...",
    "updatedAt": "..."
  }
}
```
- **Errors:** `400` validation failure, `401` unauthorized.

### `GET /api/tickets`
- **Access:** Authenticated
- **Description:** Lists tickets visible to the current user (regular users see only their own; admins see all), along with unscoped `stats` for the user's dashboard.
- **Query Parameters (all optional):**
  - `search` — case-insensitive match on `title` or `description`
  - `status` — `open` | `in-progress` | `resolved`
  - `priority` — `low` | `medium` | `high`
  - `category` — valid category value
  - `page` — integer `>= 1` (default `1`)
  - `limit` — integer `1–100` (default `10`)
- **Response (`200`):**
```json
{
  "success": true,
  "tickets": [],
  "stats": { "total": 2, "open": 1, "inProgress": 1, "resolved": 0 },
  "pagination": { "page": 1, "limit": 10, "total": 2, "totalPages": 1 }
}
```
- **Errors:** `400` invalid filter/pagination params, `401` unauthorized.

### `GET /api/tickets/:id`
- **Access:** Ticket owner or `admin`
- **Response (`200`):** `{ "success": true, "ticket": { ... } }`
- **Errors:** `400` invalid ObjectId, `401` unauthorized, `403` not owner/admin, `404` not found.

### `PUT /api/tickets/:id`
- **Access:** Ticket owner (**only while `status === "open"`**) or `admin`
- **Request Body (at least one field required):** `title`, `description`, `category`, `priority`
- **Response (`200`):** `{ "success": true, "message": "Ticket updated successfully.", "ticket": { ... } }`
- **Errors:** `400` invalid ID/body or no valid fields, `401` unauthorized, `403` non-owner or ticket is no longer `open`, `404` not found.

### `DELETE /api/tickets/:id`
- **Access:** Ticket owner (**only while `status === "open"`**) or `admin`
- **Description:** Deletes the ticket and cascades deletion to all associated comments.
- **Response (`200`):** `{ "success": true, "message": "Ticket deleted successfully." }`
- **Errors:** `400` invalid ID, `401` unauthorized, `403` non-owner or ticket is no longer `open`, `404` not found.

### `PATCH /api/tickets/:id/status`
- **Access:** `admin` only
- **Request Body:** `{ "status": "open" | "in-progress" | "resolved" }`
- **Response (`200`):** `{ "success": true, "message": "Ticket status updated.", "ticket": { ... } }`
- **Errors:** `400` invalid ID/status, `401` unauthorized, `403` not admin, `404` not found.

### `PATCH /api/tickets/:id/priority`
- **Access:** `admin` only
- **Request Body:** `{ "priority": "low" | "medium" | "high" }`
- **Response (`200`):** `{ "success": true, "message": "Ticket priority updated.", "ticket": { ... } }`
- **Errors:** `400` invalid ID/priority, `401` unauthorized, `403` not admin, `404` not found.

---

## 4. Comment APIs

### `GET /api/tickets/:id/comments`
- **Access:** Ticket owner or `admin`
- **Description:** Lists comments for the ticket sorted chronologically (`createdAt: 1`).
- **Response (`200`):**
```json
{
  "success": true,
  "comments": [
    {
      "_id": "...",
      "ticketId": "...",
      "userId": { "_id": "...", "name": "Support Admin", "email": "admin@example.com", "role": "admin" },
      "message": "Investigating this now and will update shortly.",
      "createdAt": "...",
      "updatedAt": "..."
    }
  ]
}
```
- **Errors:** `400` invalid ID, `401` unauthorized, `403` forbidden, `404` ticket not found.

### `POST /api/tickets/:id/comments`
- **Access:** Ticket owner or `admin` (allowed regardless of ticket status)
- **Request Body:** `{ "message": "Your reply (1–2000 chars, trimmed)" }`
- **Response (`201`):** `{ "success": true, "message": "Comment added successfully.", "comment": { ... } }`
- **Errors:** `400` invalid ID or empty/oversized message, `401` unauthorized, `403` forbidden, `404` ticket not found.

---

## 5. Admin APIs

All routes under `/api/admin` require both `protect` and `authorize('admin')`.

### `GET /api/admin/analytics`
- **Access:** `admin` only
- **Description:** Returns real-time counts aggregated directly from MongoDB.
- **Response (`200`):**
```json
{
  "success": true,
  "analytics": {
    "total": 10,
    "open": 4,
    "inProgress": 3,
    "resolved": 3,
    "unassigned": 2,
    "totalUsers": 5,
    "totalAdmins": 1,
    "byPriority": { "low": 2, "medium": 5, "high": 3 },
    "byCategory": [
      { "category": "Technical Issue", "count": 4 },
      { "category": "Billing", "count": 3 }
    ]
  }
}
```

### `GET /api/admin/tickets`
- **Access:** `admin` only
- **Query Parameters:** `search`, `status`, `priority`, `category`, `assignedTo` (ObjectId or `"unassigned"`), `page`, `limit`
- **Response (`200`):** `{ "success": true, "tickets": [...], "stats": { ... }, "pagination": { ... } }`

### `GET /api/admin/admins`
- **Access:** `admin` only
- **Description:** Returns administrator accounts (`name`, `email`, `role`) to populate the assignment dropdown in the UI.
- **Response (`200`):** `{ "success": true, "admins": [{ "_id": "...", "name": "...", "email": "...", "role": "admin" }] }`

### `PATCH /api/admin/tickets/:id/assign`
- **Access:** `admin` only
- **Request Body:** `{ "assignedTo": "<admin_user_id>" | null | "" }`
- **Validation:** Rejects IDs that do not belong to an existing user with `role === "admin"`. Passing `null` or `""` unassigns the ticket.
- **Response (`200`):** `{ "success": true, "message": "Ticket assigned successfully.", "ticket": { ... } }`
- **Errors:** `400` invalid ID or non-admin assignee, `401` unauthorized, `403` not admin, `404` ticket not found.
