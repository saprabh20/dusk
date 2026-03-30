# Next Play Task Board

Next Play Task Board is a full-stack Kanban app built with React, Express, Supabase, Zustand, TailwindCSS, and `dnd-kit`.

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
- Anonymous auth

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

1. Create a new Supabase project.
2. Open the SQL editor.
3. Run `supabase/schema.sql`.
4. Go to `Authentication` -> `Providers`.
5. Enable `Anonymous Sign-Ins`.
6. Copy your project URL and anon key.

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
CLIENT_URL=https://your-frontend-url.vercel.app
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_ANON_KEY=your-anon-key
```

5. Build command: `npm install`
6. Start command: `npm start`

After both are deployed:
- update `CLIENT_URL` in Render if your frontend URL changes
- make sure `VITE_API_URL` points to your deployed backend

## Notes

- The frontend uses only the Supabase anon key.
- RLS is enabled on all tables.
- The backend does not use a service role key.
- The app signs users in anonymously and scopes data through `auth.uid()`.
