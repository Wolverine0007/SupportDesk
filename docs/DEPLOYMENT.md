# SupportDesk — Deployment Guide

> **Current Status:** Not yet deployed. Live frontend and backend URLs are pending deployment to Vercel and Render.

---

## 1. MongoDB Atlas Configuration

1. Log in to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) and create (or reuse) an M0 cluster.
2. Under **Database Access**, create a dedicated database user with **Read and write to any database** permissions.
3. Under **Network Access**, allow outbound connections from Render (for Render free/shared instances, you may need `0.0.0.0/0` paired with a strong random database password).
4. Under **Connect → Drivers**, copy the SRV connection string and add a database name before `?`:
   ```text
   mongodb+srv://<db_user>:<url_encoded_password>@<cluster-host>/supportdesk?retryWrites=true&w=majority
   ```
   - Remove literal `<` and `>` angle brackets around the password.
   - URL-encode special characters (`@`, `#`, `:`, `/`, `?`, `&`).
   - Store the real URI **only** in `server/.env` (local) or Render environment variables (production).

---

## 2. Backend Deployment (Render)

1. Push the repository to GitHub (`https://github.com/Wolverine0007/SupportDesk`).
2. In Render, create a new **Web Service** connected to this repository.
3. Configure service settings:
   - **Root Directory:** `server`
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
4. Configure **Environment Variables** in Render:

| Variable | Example / Description |
| --- | --- |
| `NODE_ENV` | `production` |
| `MONGODB_URI` | Your MongoDB Atlas SRV string (with `/supportdesk`) |
| `JWT_SECRET` | Strong random secret (e.g., 32+ random bytes) |
| `JWT_EXPIRES_IN` | Optional, defaults to `7d` |
| `CLIENT_URL` | Exact deployed Vercel URL, e.g. `https://support-desk.vercel.app` (comma-separated for multiple origins) |
| `ADMIN_NAME` | Initial admin display name (for seeding) |
| `ADMIN_EMAIL` | Initial admin email (for seeding) |
| `ADMIN_PASSWORD` | Strong password (8+ chars, for seeding) |

> `PORT` is injected automatically by Render and read via `process.env.PORT`.

5. **Seed the production admin account** once via the Render **Shell**:
   ```bash
   npm run seed:admin
   ```
   You may remove `ADMIN_PASSWORD` from Render environment variables afterward.

---

## 3. Frontend Deployment (Vercel)

1. In Vercel, click **Add New → Project** and import `Wolverine0007/SupportDesk`.
2. Configure build settings:
   - **Root Directory:** `client`
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Configure **Environment Variable**:
   - `VITE_API_URL` = `https://<your-render-service>.onrender.com/api`
   - Ensure there is **no** trailing slash mismatch and **never** point production builds to `localhost`.
4. **SPA Routing Fallback:** `client/vercel.json` is already included in the repository:
   ```json
   {
     "rewrites": [
       { "source": "/(.*)", "destination": "/index.html" }
     ]
   }
   ```
   This prevents `404` errors when refreshing nested React Router URLs such as `/dashboard`, `/admin`, or `/tickets/:id`.

---

## 4. CORS Verification

In `server/app.js`, allowed origins are parsed from `CLIENT_URL` (comma-separated, trailing slashes stripped):
- Requests with no `Origin` header (curl, Postman, health checks) are allowed.
- Browser requests from origins **not** listed in `CLIENT_URL` receive `403`.
- After deploying Vercel, update `CLIENT_URL` on Render to match the exact Vercel production domain (and redeploy/restart Render).

---

## 5. Production Build Check (Local)

```bash
cd client
npm install
npm run build
npm run preview
```

---

## 6. Post-Deployment Verification Checklist

- [ ] `GET https://<render-url>/api/health` returns `200` with `"database": "connected"`
- [ ] Vercel frontend loads without console or CORS errors
- [ ] User registration creates a `user` account and redirects to `/dashboard`
- [ ] Seeded admin login redirects to `/admin`
- [ ] Refreshing `/dashboard`, `/admin`, and `/tickets/<id>` works without Vercel `404`
- [ ] Creating a ticket, updating status/priority, assigning an admin, and adding comments persist across reloads
- [ ] No secrets appear in the GitHub repository or browser network responses
- [ ] Update live URLs in `README.md` once verified
