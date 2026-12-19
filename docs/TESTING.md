# SupportDesk — Testing & Verification Report

This document accurately distinguishes between **tests actually executed and verified** and **tests not yet performed**.

---

## 1. Testing Strategy

1. **Automated Backend Integration Tests (`server/tests/api.test.js`):** Spins up the real Express app with Node's built-in `http` + `fetch` + `assert/strict` against an **isolated** MongoDB test database (`TEST_MONGODB_URI`). Drops the test database before and after running.
2. **Admin Seed Idempotency Test:** Runs `server/scripts/seedAdmin.js` twice against the same database to confirm creation and safe re-execution.
3. **Live Atlas Connectivity & Health Check:** Runs `seedAdmin.js` and `GET /api/health` against the configured MongoDB Atlas cluster.
4. **Frontend Build & Lint Checks:** Verifies `vite build` and `oxlint` pass cleanly from `client/`.
5. **Manual UI / Postman Testing:** Interactive walkthrough across user and admin flows.

---

## 2. Executed Tests & Actual Results

### A. Automated Backend Integration Suite (`17 / 17 Passed`)
- **Command:** `cd server && TEST_MONGODB_URI=mongodb://127.0.0.1:27099/supportdesk_test node tests/api.test.js`
- **Environment:** Node.js v20.20.2, isolated temporary local `mongod` instance (cleaned up after completion).

| # | Test Case | Expected Result | Actual Result |
| --- | --- | --- | --- |
| 1 | `GET /api/health` | `200`, `status: "ok"`, `database: "connected"` | PASS |
| 2 | Unknown route (`GET /api/does-not-exist`) | `404`, `success: false` JSON | PASS |
| 3 | Register with invalid fields | `400`, validation error | PASS |
| 4 | Register User A while sending `role: "admin"` | `201`, forced `role: "user"`, lowercase email, no password returned | PASS |
| 5 | Register duplicate email | `409` conflict | PASS |
| 6 | Register User B | `201` created | PASS |
| 7 | Login wrong password & valid password | `401` on wrong password, `200` on valid password without password hash | PASS |
| 8 | `/api/auth/me` missing, invalid, expired, and valid JWT | `401` (missing/invalid/expired), `200` (valid) | PASS |
| 9 | Create tickets & reject invalid ticket fields | `400` invalid, `201` valid (`status: "open"`) | PASS |
| 10 | User A search/filter own tickets; User B lists tickets | User A gets 1 match (`stats.total: 2`); User B gets 0 | PASS |
| 11 | User A edits and deletes own `open` ticket | `200` edit, `200` delete | PASS |
| 12 | User B attempts GET, PUT, DELETE, GET/POST comments on User A ticket | All denied with `403` | PASS |
| 13 | Regular user attempts `/api/admin/*` and status/priority patches | All denied with `403` | PASS |
| 14 | Invalid ObjectId and nonexistent valid ObjectId | `400` invalid, `404` missing | PASS |
| 15 | Reject whitespace-only comment; create valid comment | `400` empty, `201` valid with `role` and no password hash | PASS |
| 16 | Admin views all tickets, analytics, rejects non-admin assignment, assigns self, updates status/priority, posts reply | `400` non-admin assign; `200`/`201` on all admin actions; accurate analytics | PASS |
| 17 | Owner attempts edit/delete after ticket is `in-progress`; posts comment | `403` edit/delete, `201` comment allowed | PASS |

### B. Admin Seed Script Verification (`Passed`)
- Executed twice against an isolated local MongoDB test DB:
  - Run 1: `Admin account created successfully for testadmin@example.com.`
  - Run 2: `Admin account (testadmin@example.com) already exists. No changes made.`
- Executed once against the configured MongoDB Atlas cluster:
  - Connected to Atlas shard and created the configured admin account successfully.

### C. Live Local Backend & CORS Verification (`Passed`)
- `GET http://localhost:5001/api/health` returned `{"success":true,"status":"ok","database":"connected",...}`
- `OPTIONS http://localhost:5001/api/auth/login` with `Origin: http://localhost:5173` returned `204 No Content` with `Access-Control-Allow-Origin: http://localhost:5173`
- Note: macOS AirPlay Receiver occupies port `5000` (returns `403 Forbidden`), so local dev uses `PORT=5001`.

### D. Frontend Build, Dependency Fix & Lint (`Passed`)
- **Duplicate React fix:** Installed `axios`, `bootstrap`, `react-icons`, and `react-router-dom` directly inside `client/node_modules/` and added `resolve: { dedupe: ['react', 'react-dom'] }` in `client/vite.config.js` to resolve the blank white screen caused by two bundled React instances.
- **`cd client && npm run build`:** Passed (`105 modules transformed`, `dist/` built cleanly in `223ms`).
- **`cd client && npm run lint` (`oxlint`):** Passed with `0 errors` and `1 warning` (Fast Refresh hint on `useAuth` exported alongside `AuthProvider` in `AuthContext.jsx`).

---

## 3. Tests Not Yet Performed (Manual Verification Pending)

The following checks have **not** been executed in an automated browser or live deployed environment yet:

| Area | Pending Check |
| --- | --- |
| **Interactive Browser UI** | Full walkthrough in Chrome: register, login, logout, page-refresh session persistence, role redirects, create/edit/delete ticket, inline delete confirmation, search/filter/pagination, comment thread, admin controls |
| **Responsive Layout** | Visual verification on mobile (`< 576px`), tablet (`< 992px` sidebar drawer), and desktop viewports |
| **Postman Collection** | Manual verification using Postman against local/deployed API (automated equivalent covered by `server/tests/api.test.js`) |
| **Deployed Environments** | Smoke tests against live Render backend URL and live Vercel frontend URL (deployment not yet completed) |

---

## 4. Known Issues / Caveats Observed During Testing

- **macOS Port 5000 Conflict:** AirPlay Receiver binds port `5000` by default on macOS. Use `PORT=5001` (and `VITE_API_URL=http://localhost:5001/api`) locally or disable AirPlay Receiver.
- **Root `package.json` Cleanup:** The root `package.json` still contains frontend packages from initial setup. All required frontend dependencies are now properly declared and installed in `client/package.json`, so `client/` works independently.
