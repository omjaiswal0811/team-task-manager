# Team Task Manager

A full-stack web app for managing projects, tasks, and team members with role-based access control. Built with the MERN stack and deployed on Railway as a single service.

🔗 **Live demo:** _(your Railway URL after deployment)_
🎥 **Demo video:** _(your video link)_

## Features

- 🔐 Email/password authentication with JWT
- 📁 Create projects and invite team members
- ✅ Create tasks, assign them, set due dates, track status (todo / in progress / done)
- 👥 Per-project role-based access — admins manage members and settings; members can update their assigned tasks
- 📊 Dashboard with your tasks, overdue items, and team-wide stats
- 🚀 Deployed as a single Railway service (Express serves both `/api/*` and the React build)

## Tech stack

- **Frontend:** React 18 + Vite + React Router + Axios
- **Backend:** Node.js + Express + Mongoose
- **Database:** MongoDB (Atlas free tier)
- **Auth:** JWT stored in localStorage
- **Deployment:** Railway (single service)

## Local setup

### Prerequisites

- Node.js 18 or higher
- A free MongoDB Atlas cluster — sign up at https://cloud.mongodb.com

### 1. Clone and install

```bash
git clone https://github.com/yourname/team-task-manager.git
cd team-task-manager
npm run install:all
```

### 2. Create your MongoDB Atlas database

1. Go to https://cloud.mongodb.com and create a free account
2. Create a new **M0 (free) cluster** — pick the region closest to you
3. Under **Database Access**, create a user with a password
4. Under **Network Access**, click "Add IP" → "Allow access from anywhere" (`0.0.0.0/0`)
5. Click "Connect" → "Drivers" and copy your connection string. It looks like:
   ```
   mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
6. Replace `USER` and `PASSWORD` and add a database name (e.g. `/taskmanager`) before the `?`

### 3. Configure environment

Create `server/.env`:

```
MONGODB_URI=mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/taskmanager?retryWrites=true&w=majority
JWT_SECRET=replace-with-a-long-random-string
PORT=5000
NODE_ENV=development
```

To generate a strong JWT secret:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### 4. Run in development

Open two terminals.

```bash
# Terminal 1 — backend on port 5000
npm run dev:server

# Terminal 2 — frontend on port 5173 (proxies /api to backend)
npm run dev:client
```

Visit http://localhost:5173

## Project structure

```
team-task-manager/
├── package.json         # Root build/start scripts (Railway uses these)
├── railway.json         # Railway deployment config
├── server/
│   ├── package.json
│   ├── .env.example
│   └── src/
│       ├── server.js    # Entry — connects DB, starts Express
│       ├── app.js       # Express config and route mounting
│       ├── config/db.js
│       ├── models/      # User.js, Project.js, Task.js
│       ├── middleware/  # auth, projectAccess, requireAdmin, errorHandler
│       └── routes/      # auth, projects, tasks, dashboard
└── client/
    ├── package.json
    ├── vite.config.js
    ├── index.html
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── styles.css
        ├── api/client.js          # Axios + JWT interceptor
        ├── context/AuthContext.jsx
        ├── components/            # Navbar, ProtectedRoute
        └── pages/                 # Login, Signup, Dashboard, ProjectList, ProjectDetail
```

## Role-based access control

Roles are **per-project**, not global. The user who creates a project is automatically its admin. Admins can promote other members to admin.

| Action | Admin | Member |
|---|---|---|
| View project | ✓ | ✓ |
| Create tasks | ✓ | ✓ |
| Update any task | ✓ | ✗ |
| Update own assigned task status | ✓ | ✓ |
| Delete tasks | ✓ | ✗ |
| Edit project info | ✓ | ✗ |
| Delete project | ✓ | ✗ |
| Add/remove members | ✓ | ✗ |

Implemented as composable middleware: `auth` → `projectAccess` → `requireAdmin`.

## API endpoints

All endpoints (except `/auth/signup` and `/auth/login`) require `Authorization: Bearer <token>` header.

### Auth
- `POST /api/auth/signup` — `{ name, email, password }` → `{ token, user }`
- `POST /api/auth/login` — `{ email, password }` → `{ token, user }`
- `GET /api/auth/me` — Returns the current user
- `POST /api/auth/logout` — Client-side token deletion (no server state)

### Projects
- `GET /api/projects` — List projects the user is a member of
- `POST /api/projects` — Create project, creator becomes admin
- `GET /api/projects/:id` — Get project details + your role
- `PATCH /api/projects/:id` — Update project (admin only)
- `DELETE /api/projects/:id` — Delete project and all its tasks (admin only)
- `POST /api/projects/:id/members` — Add member by email (admin only)
- `DELETE /api/projects/:id/members/:userId` — Remove member (admin only)

### Tasks
- `GET /api/projects/:id/tasks` — List tasks in a project (member)
- `POST /api/projects/:id/tasks` — Create task (member)
- `PATCH /api/tasks/:id` — Update task (admin can edit anything; assignee can update status)
- `DELETE /api/tasks/:id` — Delete task (admin only)

### Dashboard
- `GET /api/dashboard` — Aggregated stats + your tasks across all projects

## Deployment on Railway

### 1. Push your code to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOURNAME/team-task-manager.git
git push -u origin main
```

### 2. Deploy on Railway

1. Sign up at https://railway.app
2. Click **New Project** → **Deploy from GitHub repo** and pick your repository
3. Railway auto-detects Node.js and uses `npm run build` then `npm start`
4. Click on the deployed service, go to the **Variables** tab, and add:
   - `MONGODB_URI` — your Atlas connection string
   - `JWT_SECRET` — your secret (use the generator from setup step 3)
   - `NODE_ENV` — `production`
5. Go to **Settings** → **Networking** → **Generate Domain**
6. Wait for the deploy to finish (~2-3 minutes), then visit your URL

### 3. Verify deployment

- Open `https://your-app.up.railway.app/api/health` — should return `{ "ok": true, "time": "..." }`
- Open the root URL — you should see the login page

### Common deployment issues

**Build fails with "module not found"**: Check that `npm run install:all` works locally first.

**Server crashes on start**: Check Railway logs. Usually missing `MONGODB_URI` or `JWT_SECRET`.

**Mongo connection times out**: In Atlas → Network Access, make sure `0.0.0.0/0` is allowed.

**Frontend loads but API returns 404**: The catch-all route may be intercepting `/api/*`. The regex in `app.js` (`/^(?!\/api).*/`) is what prevents this — don't change it.

## Demo flow

A good 2-5 minute demo video walks through:

1. **Sign up** as User A (Alice)
2. **Create a project** called "Marketing Q4" — Alice is now admin
3. **Create a few tasks** with different statuses and due dates
4. **Open incognito**, sign up as User B (Bob)
5. Back in Alice's session, **add Bob** as a member by email
6. **Assign Bob** one of the tasks
7. Switch to Bob's session, **change the task status** to "in progress"
8. **Verify** Bob cannot delete the project or other members' tasks (RBAC working)
9. **Show the dashboard** with aggregate stats and your assigned tasks

## License

MIT
