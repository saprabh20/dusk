# Dusk

Dusk is a full-stack Kanban app built with React, Express, Supabase, Zustand, TailwindCSS, and `dnd-kit`.

It was built to feel closer to a real product than a simple todo app. The app supports task management, drag and drop, comments, activity tracking, assignees, labels, filters, analytics, and a task detail drawer.

## Tech stack

Frontend:
- React
- Vite
- TailwindCSS
- Zustand
- `dnd-kit`

Backend:
- Node.js
- Express

Database and auth:
- Supabase
- Postgres
- Row Level Security
- OAuth (Google, GitHub) and email magic-link sign-in via Supabase Auth

## Features

- Kanban board with `To Do`, `In Progress`, `In Review`, and `Done`
- Drag and drop with optimistic updates
- Create, edit, and delete tasks
- Task detail drawer
- Comments
- Activity log
- Team members / assignees
- Labels
- Search
- Filters for priority, assignee, and label
- Due date states
- Small analytics summary
- Mobile-friendly board layout

## Project structure

```text
.
├── client
│   ├── public
│   ├── src
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   └── vite.config.js
├── server
│   ├── src
│   └── package.json
├── supabase
│   └── schema.sql
└── README.md
```

## Supabase setup

1. Create a Supabase project (or restore a paused one).
2. Open **SQL Editor** and run all of `supabase/schema.sql`. It is safe to run again on an existing database: it upgrades the security policies in place.
3. **Authentication → URL Configuration**
   - Site URL: `http://127.0.0.1:5173` (your deployed URL in production)
   - Redirect URLs: add `http://127.0.0.1:5173/**`, `http://localhost:5173/**` and your deployed URL followed by `/**`
4. **Authentication → Providers**
   - **Email** is on by default and powers the magic-link sign-in.
   - **Google**: create an OAuth client in Google Cloud Console, set its redirect URI to `https://<project-ref>.supabase.co/auth/v1/callback`, then paste the client ID and secret into Supabase.
   - **GitHub**: create an OAuth App under GitHub → Settings → Developer settings, set the callback URL to the same `.../auth/v1/callback`, then paste the client ID and secret into Supabase.
   - Turn **Anonymous Sign-Ins off**. The app no longer uses them, and the API and database both reject guest sessions.
5. Copy the project URL and anon key into `client/.env` and `server/.env`.

## Backend setup

```bash
cd server
npm install
cp .env.example .env
```

Set these values in `server/.env`:

```env
PORT=4000
CLIENT_URL=http://127.0.0.1:5173
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_ANON_KEY=your-anon-key
```

Start the server:

```bash
npm run dev
```

## Frontend setup

```bash
cd client
npm install
cp .env.example .env
```

Set these values in `client/.env`:

```env
VITE_API_URL=http://127.0.0.1:4000/api
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

Start the frontend:

```bash
npm run dev
```

Open:

`http://127.0.0.1:5173`

## Useful scripts

Frontend:

```bash
npm run dev
npm run build
```

Backend:

```bash
npm run dev
npm start
```

## API routes

Tasks:
- `GET /api/tasks`
- `POST /api/tasks`
- `PATCH /api/tasks/:id`
- `DELETE /api/tasks/:id`

Comments:
- `GET /api/comments/:taskId`
- `POST /api/comments`

Extra:
- `GET /api/bootstrap`
- `GET /api/tasks/:id`
- `POST /api/team-members`
- `DELETE /api/team-members/:id`
- `POST /api/labels`
- `DELETE /api/labels/:id`

## Deploying the app

The easiest setup is:

- frontend on Vercel
- backend on Render
- database and auth on Supabase

### Frontend on Vercel

1. Push this repo to GitHub.
2. Import the repo into Vercel.
3. Set the root directory to `client`.
4. Add these environment variables:

```env
VITE_API_URL=https://your-backend-url.onrender.com/api
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

5. Build command: `npm run build`
6. Output directory: `dist`

### Backend on Render

1. Create a new Web Service on Render.
2. Connect the same GitHub repo.
3. Set the root directory to `server`.
4. Add these environment variables:

```env
PORT=4000
NODE_ENV=production
CLIENT_URL=https://your-frontend-url.vercel.app
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_ANON_KEY=your-anon-key
```

5. Build command: `npm install`
6. Start command: `npm start`

After both are deployed:
- update `CLIENT_URL` in Render if your frontend URL changes
- make sure `VITE_API_URL` points to your deployed backend

## Security notes

- Sign-in is OAuth (Google / GitHub) or an email magic link, using the PKCE flow. Anonymous guest sessions are refused by both the API and the database.
- Row Level Security is on for every table. Each row belongs to one user, and linking rows (comments, assignees, labels) may only point at rows owned by the same user.
- The API validates every request body (types, lengths, enums, UUIDs, colours), hides internal error details, rate-limits requests, and sends hardened security headers via `helmet`.
- The frontend only ever holds the Supabase anon key. The backend never uses a service-role key, so every query runs as the signed-in user.
- `client/vercel.json` rewrites deep links such as `/board` to the app and adds basic security headers.
