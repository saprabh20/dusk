# Requirements — Dusk

What the product must do, what it must never do, and what is deliberately out of scope. Status: ✅ done · 🟡 partial · ⬜ not started.

---

## Product Goal

A calm, beautiful Kanban board where one person plans their work by day and finishes it by dusk: quick to sign into, instant to use, private by default.

## Users

| Persona | Needs |
|---|---|
| Solo builder / student | Track personal projects without a heavy tool |
| Small-team lead | Assign work to named teammates, label it, see what's overdue |
| Developer reading this repo | A clear, secure reference full-stack app |

---

## Functional Requirements

### Accounts

| ID | Requirement | Status |
|---|---|---|
| F1 | Sign in with Google | ✅ |
| F2 | Sign in with GitHub | ✅ |
| F3 | Sign in with an email magic link | ✅ |
| F4 | Stay signed in across reloads; tokens refresh silently | ✅ |
| F5 | Sign out from the board | ✅ |
| F6 | Show a clear message when a provider is not configured | ✅ |

### Board

| ID | Requirement | Status |
|---|---|---|
| F7 | Four fixed columns: To Do, In Progress, In Review, Done | ✅ |
| F8 | Drag cards between columns with mouse, touch and keyboard | ✅ |
| F9 | Changes appear instantly and roll back on failure | ✅ |
| F10 | Reorder cards within a column | ⬜ |
| F11 | Custom columns | ⬜ |

### Tasks

| ID | Requirement | Status |
|---|---|---|
| F12 | Create with title (required), notes, priority, due date, column, assignees, labels | ✅ |
| F13 | Edit every field from a detail drawer | ✅ |
| F14 | Delete with confirmation | ✅ |
| F15 | Comments on a task | ✅ |
| F16 | Automatic activity log of changes | ✅ |

### Organisation

| ID | Requirement | Status |
|---|---|---|
| F17 | Create/delete team members and labels with colours | ✅ |
| F18 | Search by title, notes, label | ✅ |
| F19 | Filter by priority, assignee, label | ✅ |
| F20 | Stats: total, done, due soon, overdue, progress | ✅ |

### Pages

| ID | Requirement | Status |
|---|---|---|
| F21 | Public landing page | ✅ |
| F22 | Dedicated sign-in page | ✅ |

---

## Non-Functional Requirements

| ID | Requirement | Status |
|---|---|---|
| N1 | Each user's data is visible only to them, enforced by the database | ✅ |
| N2 | No guest/anonymous access | ✅ |
| N3 | All input validated with limits matching the database | ✅ |
| N4 | Errors never expose internal details | ✅ |
| N5 | API rate-limited | 🟡 in-memory, per instance |
| N6 | Security headers on client and API | 🟡 client has no CSP yet |
| N7 | Due dates correct in every time zone | ✅ |
| N8 | Responsive from 360 px phones to wide desktops | ✅ |
| N9 | Respects `prefers-reduced-motion` | ✅ |
| N10 | Keyboard-accessible drag and drop and dialogs | ✅ |
| N11 | Board code not loaded on landing/sign-in pages | ✅ |
| N12 | Zero known vulnerabilities in dependencies | ✅ at time of writing |
| N13 | Automated tests | ⬜ |
| N14 | First API response under 1 s when warm | 🟡 cold starts on Render free tier |

---

## Must Never

- Expose one user's data to another.
- Store or require a Supabase service-role key.
- Put secrets in the repository or the browser bundle.
- Redirect after sign-in to a URL supplied by the request.
- Render user-supplied HTML.

---

## Out of Scope (for now)

- Shared boards, invitations, real multi-user teams
- Real-time sync between tabs/devices
- Attachments and file uploads
- Notifications and email reminders
- Mobile apps

## Roadmap Candidates

1. Automated tests (API + RLS isolation) and ESLint config
2. Client Content-Security-Policy
3. In-column ordering (`position` column)
4. Shared boards with invitations (needs new RLS model)
5. Real-time updates via Supabase Realtime
