# Dusk

**Plan by day · finish by dusk.**

Dusk is a full-stack Kanban board for small teams. It pairs a calm, art-directed interface with a production-minded backend: OAuth sign-in, row-level security on every table, validated and rate-limited APIs, and optimistic UI updates throughout.

**Live:** https://dusk-rust.vercel.app

---

## Contents

- [Overview](#overview)
- [Features](#features)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Scripts](#scripts)
- [Security](#security)
- [Documentation](#documentation)
- [Known Gaps](#known-gaps)

---

## Overview

Dusk is three pieces:

| Piece | What it does | Hosted on |
|---|---|---|
| **Client** (`client/`) | React single-page app: landing page, sign-in, and the board | Vercel |
| **API** (`server/`) | Express JSON API that validates requests and talks to Postgres *as the signed-in user* | Render |
| **Database + Auth** (`supabase/`) | Postgres with Row Level Security, plus Supabase Auth (Google, GitHub, email magic link) | Supabase |

The browser signs in directly with Supabase Auth and receives a JWT. Every API call carries that JWT; the API forwards it to Postgres, so **Row Level Security decides what each user can see and change**. The API never uses a service-role key.

---

## Features

### Board
- Four columns: **To Do**, **In Progress**, **In Review**, **Done**
- Drag and drop between columns (mouse, touch and keyboard) with optimistic updates and automatic rollback on failure
- Per-column "add task" shortcuts and an empty-board welcome state

### Tasks
- Title, notes, priority (low / medium / high), due date, column
- Assignees (team members) and colour-coded labels
- Task detail drawer with inline editing, comments and an automatic activity log
- Delete with confirmation

### Organisation
- Team members and labels with a colour palette, managed from the top bar
- Search across titles, notes and label names (debounced)
- Filters for priority, assignee and label, with one-click clear
- Live stats: total, done, due soon (≤ 3 days), overdue, and a progress bar

### Accounts
- Sign in with **Google**, **GitHub** or an **email magic link** (PKCE flow)
- Each user's board is private to them, enforced by the database

### Design
- Dark "dusk" theme: drifting aurora gradients, film grain, Instrument Serif + Geist type
- Responsive from phones to wide desktops; respects `prefers-reduced-motion`

---

## Architecture

```text
┌──────────────────────┐   1. OAuth / magic link (PKCE)   ┌──────────────────────┐
│  Browser (React SPA) │ ───────────────────────────────▶ │    Supabase Auth     │
│  Vercel              │ ◀─────────────── JWT ─────────── │                      │
└──────────┬───────────┘                                  └──────────────────────┘
           │ 2. fetch /api/*  (Authorization: Bearer <JWT>)
           ▼
┌──────────────────────┐   3. verify JWT, validate body   ┌──────────────────────┐
│  Express API         │ ───────────────────────────────▶ │  Postgres + RLS      │
│  Render              │   queries run AS the user (JWT)  │  Supabase            │
└──────────────────────┘ ◀─────────── rows ────────────── └──────────────────────┘
```

Read **[docs/architecture.md](docs/architecture.md)** for the full request lifecycle and design decisions.

---

## Tech Stack

| Layer | Technology |
|---|---|
| UI | React 18, React Router 7, Vite 6 |
| Styling | Tailwind CSS 3, custom design tokens, Google Fonts (Instrument Serif, Geist, Geist Mono) |
| State | Zustand 5 (single store with optimistic updates) |
| Drag and drop | `@dnd-kit/core` + `@dnd-kit/sortable` |
| Dates / icons | `date-fns`, `lucide-react` |
| API | Node.js, Express 4, `helmet`, `express-rate-limit`, `cors` |
| Database | Supabase Postgres with Row Level Security |
| Auth | Supabase Auth: Google OAuth, GitHub OAuth, email magic link (PKCE) |
| Hosting | Vercel (client), Render (API), Supabase (DB + auth) |

---

## Project Structure

```text
dusk/
├── client/                    React SPA (deployed to Vercel)
│   ├── public/favicon.svg
│   ├── src/
│   │   ├── App.jsx            Routes and route guards
│   │   ├── main.jsx           Router + AuthProvider bootstrap
│   │   ├── index.css          Tailwind layers and design-system classes
│   │   ├── auth/              AuthProvider (session, sign-in, sign-out)
│   │   ├── lib/               Supabase browser client
│   │   ├── pages/             Landing, SignIn, BoardPage
│   │   ├── components/        Board, cards, drawer, modals, UI primitives
│   │   ├── store/             Zustand store (all board state + API calls)
│   │   ├── services/          Fetch wrapper for the Express API
│   │   ├── hooks/             useDebounce
│   │   └── utils/             constants, dates, env checks
│   ├── tailwind.config.js     Colours, fonts, shadows, animations
│   └── vercel.json            SPA rewrites + security headers
├── server/                    Express API (deployed to Render)
│   └── src/
│       ├── index.js           Starts the HTTP server
│       ├── app.js             Middleware chain and route mounting
│       ├── config/env.js      Environment loading
│       ├── middleware/        auth, validation, error handling
│       ├── routes/            URL → controller mapping
│       ├── controllers/       HTTP layer (parse → call service → respond)
│       └── services/          Supabase queries and business rules
├── supabase/schema.sql        Tables, constraints, RLS policies, indexes (re-runnable)
├── docs/                      Developer documentation
└── CLAUDE.md                  Rules for AI coding assistants
```

---

## Getting Started

### Prerequisites

- **Node.js 20 or newer** (React Router 7 and `node --watch` require it)
- A free **Supabase** project
- Optional: Google and/or GitHub OAuth apps (the email magic link works without them)

### 1. Install

```bash
git clone https://github.com/saprabh20/dusk.git
cd dusk
npm install --prefix server
npm install --prefix client
```

### 2. Set up Supabase

1. In the Supabase **SQL Editor**, run the whole of [`supabase/schema.sql`](supabase/schema.sql).
2. In **Authentication → URL Configuration**, add `http://127.0.0.1:5173/**` and `http://localhost:5173/**` to **Redirect URLs**.
3. In **Authentication → Sign In / Providers**, keep **Email** on, optionally enable **Google** / **GitHub**, and turn **anonymous sign-ins off**.

Step-by-step provider setup is in **[docs/authentication.md](docs/authentication.md)**.

### 3. Configure environment

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Fill in your Supabase URL and anon key in both files (see [Environment Variables](#environment-variables)).

### 4. Run

In two terminals:

```bash
npm run dev --prefix server     # API on http://127.0.0.1:4000
```

```bash
npm run dev --prefix client     # App on http://127.0.0.1:5173
```

Open **http://127.0.0.1:5173**, sign in, and you land on your board.

> Use `127.0.0.1` rather than `localhost` consistently. Sign-in stores a PKCE verifier per origin, so starting on one and returning to the other fails.

---

## Environment Variables

### `client/.env`

| Variable | Example | Notes |
|---|---|---|
| `VITE_API_URL` | `http://127.0.0.1:4000/api` | Must end in `/api`. Public (built into the JS bundle). |
| `VITE_SUPABASE_URL` | `https://<ref>.supabase.co` | Public. |
| `VITE_SUPABASE_ANON_KEY` | `eyJ…` | Public by design; data is protected by RLS, not by hiding this key. |

### `server/.env`

| Variable | Example | Notes |
|---|---|---|
| `PORT` | `4000` | Render sets this automatically in production. |
| `CLIENT_URL` | `http://127.0.0.1:5173,http://localhost:5173` | Comma-separated CORS allow-list. No trailing slash. |
| `SUPABASE_URL` | `https://<ref>.supabase.co` | Required. |
| `SUPABASE_ANON_KEY` | `eyJ…` | Required. The server deliberately has **no** service-role key. |
| `NODE_ENV` | `production` | Set in production so rate limiting sees real client IPs behind the proxy. |

`.env` files are git-ignored. Never commit them.

---

## Scripts

| Where | Command | What it does |
|---|---|---|
| `client/` | `npm run dev` | Vite dev server with hot reload on `127.0.0.1:5173` |
| `client/` | `npm run build` | Production build into `client/dist` |
| `client/` | `npm run preview` | Serve the production build on `127.0.0.1:4173` |
| `server/` | `npm run dev` | API with `node --watch` auto-restart |
| `server/` | `npm start` | API without watching (used in production) |

---

## Security

Highlights (full detail in **[docs/security.md](docs/security.md)**):

- **Row Level Security** on all seven tables; rows that reference other rows (comments, assignees, labels, activity) may only point at rows owned by the same user.
- **No guests:** anonymous sessions are refused by the API *and* by the database policies.
- **Validated input:** every request body is type-, length- and format-checked before it reaches the database; the database enforces the same limits as `CHECK` constraints.
- **Safe errors:** clients get generic messages; database details stay in server logs.
- **Rate limits:** 600 requests / 15 min per IP overall, 60 writes / min per IP.
- **Headers:** `helmet` on the API; a strict Content-Security-Policy plus `nosniff` / `DENY` framing / referrer and permissions policies on the client.
- **Dependencies:** `npm audit` reports 0 known vulnerabilities in client and server.

---

## Documentation

| Document | Read it when you want to… |
|---|---|
| [docs/architecture.md](docs/architecture.md) | Understand how the pieces fit and why they were built this way |
| [docs/api.md](docs/api.md) | Call or change an API endpoint |
| [docs/database-schema.md](docs/database-schema.md) | Change tables, constraints or RLS policies |
| [docs/authentication.md](docs/authentication.md) | Set up or debug Google, GitHub or magic-link sign-in |
| [docs/frontend.md](docs/frontend.md) | Work on the UI, state store, routing or design system |
| [docs/security.md](docs/security.md) | Review the threat model and every mitigation |
| [docs/deployment.md](docs/deployment.md) | Deploy to Vercel + Render + Supabase |
| [docs/smoke-test.md](docs/smoke-test.md) | Verify a deployment before sharing it |
| [docs/requirements.md](docs/requirements.md) | See what the product must and must not do |
| [CLAUDE.md](CLAUDE.md) | Give an AI coding assistant the project's rules |

---

## Known Gaps

Honest list of what is not done yet:

- **No automated tests** and no ESLint config in the client. Verification is manual (see [docs/smoke-test.md](docs/smoke-test.md)).
- **Single-user boards.** "Team members" are names you assign work to, not other accounts; there is no sharing or invitations.
- **No ordering within a column.** Cards are sorted newest-first; dragging changes the column only.
- **Rate limiting is per API instance and in memory.** It resets on restart and is not shared across multiple instances.
- **Render free tier sleeps** after ~15 minutes idle; the first request afterwards takes 30–60 seconds.
- `clsx` and `@dnd-kit/modifiers` are installed but no longer used.
