# Frontend — Dusk

The client is a React 18 single-page app built with Vite 6, styled with Tailwind 3, with board state in one Zustand store.

---

## Routes

| Path | Component | Guard | Notes |
|---|---|---|---|
| `/` | `pages/Landing.jsx` | none | Marketing page; always reachable |
| `/signin` | `pages/SignIn.jsx` | `RedirectIfSignedIn` | Signed-in users go straight to `/board` |
| `/board` | `pages/BoardPage.jsx` (lazy) | `RequireAuth` | OAuth / magic links return here |
| `*` | — | — | Redirects to `/` |

`vercel.json` rewrites every path to `index.html`, so refreshing `/board` works in production.

If any `VITE_*` variable is missing, `App` renders a **Configuration required** screen instead of the routes (`utils/env.js` → `lib/supabase.js` → `envError`).

---

## Component Map

```text
App
├─ Landing
│   ├─ Aurora (background)  Logo  BoardPreview (static mini board)
│   └─ marquee · features · flow · CTA
├─ SignIn
│   └─ provider buttons (Google, GitHub) · magic-link form · "check your inbox" state
└─ BoardPage
    ├─ Navbar          greeting, stats, progress, "New task", members/labels, UserMenu (sign out)
    ├─ FiltersBar      debounced search, priority/assignee/label filters, clear
    ├─ Board           DndContext, DragOverlay, filtering, empty states
    │   └─ Column ×4   droppable, per-column "add" button
    │       └─ TaskCard  sortable/draggable card, opens the drawer
    ├─ TaskDrawer (lazy)   inline edit, assignees, labels, comments, activity, delete
    ├─ CreateTaskModal     full create form
    ├─ QuickCreateModal    add team member / label (name + swatch)
    └─ ToastStack
```

### UI primitives (`components/ui/`)

| Component | Purpose |
|---|---|
| `Aurora` | Fixed drifting gradient blobs + grain. `intensity="soft"` for quieter pages |
| `Logo`, `LogoMark` | Sunset mark. Uses `useId()` for unique SVG gradient ids so two logos on one page never share (and break) a gradient |
| `ModalShell`, `useEscape` | Portal dialog: Escape and backdrop close, body scroll lock, focus moves in on open and back on close |
| `Pill` | Coloured chip for labels/assignees; colour passed through `safeColor` |
| `ToastStack` | Success/error toasts driven by the store |

---

## State: `store/useTaskStore.js`

One Zustand store holds everything the board needs.

### State

```js
{
  tasks, teamMembers, labels, analytics,
  selectedTaskId, selectedTaskDetail,              // drawer
  filters: { search, priority, assignee, label },  // 'all' = no filter
  loading: { bootstrap, taskDetail }, bootstrapError,
  toasts,
  isCreateModalOpen, createTaskStatus, isMemberModalOpen, isLabelModalOpen,
}
```

### Actions

| Group | Actions |
|---|---|
| Lifecycle | `fetchBootstrap`, `reset` (called on sign-out) |
| Tasks | `createTask`, `updateTask`, `moveTask`, `deleteTask` |
| Drawer | `openTask`, `closeTask`, `createComment` |
| Members/labels | `createMember`, `createLabel`, `deleteMember`, `deleteLabel` |
| UI | `setFilters`, `clearFilters`, `open/close{Create,Member,Label}Modal`, `addToast`, `dismissToast` |

### The optimistic pattern

```js
updateTask: async (taskId, updates) => {
  const previousTasks = get().tasks;                 // 1. snapshot
  commit({ tasks: replaceTask(previousTasks, optimisticTask) }); // 2. optimistic write
  try {
    const data = await api.updateTask(taskId, updates);          // 3. API
    commit((s) => ({ tasks: replaceTask(s.tasks, data.task) }));  // 4a. reconcile
  } catch (error) {
    commit({ tasks: previousTasks });                             // 4b. roll back
    toastError('Could not update task', error);
  }
}
```

`commit()` is a wrapper around `set()` that **always recomputes analytics** from the next state. Use it for anything that changes tasks, members or labels.

Temporary items (new tasks, new comments) get ids `temp-<uuid>` and `optimistic: true`. Actions ignore `temp-` ids so you cannot open, edit or drag an unsaved card.

Deleting a member or label also strips it from every task, the open drawer and any active filter — and restores all of those on failure.

### Analytics

`buildAnalytics(tasks, members, labels)` counts total, completed, **overdue** (`dueDate < today`, not done) and **due soon** (today … today+3, not done), using `todayKey()` in the browser's time zone.

---

## Drag and Drop

`components/Board/Board.jsx`:

- Sensors: `MouseSensor` (6px distance), `TouchSensor` (160 ms press, 6px tolerance — so scrolling still works on phones), `KeyboardSensor` (space to pick up, arrows to move, space to drop).
- Collision detection: `pointerWithin`, falling back to `rectIntersection`. **Do not** switch back to `closestCorners` — it failed to detect drops on empty or tall columns.
- `DragOverlay` renders a tilted copy of the card while dragging.
- On drop, if the target column differs, `moveTask(id, status)` is called. Order within a column is not stored.

---

## Filtering

`FiltersBar` debounces the search box by 200 ms (`hooks/useDebounce.js`) before writing to `filters.search`. `Board` memoises `applyFilters(tasks, filters)` and groups the result by column. Search matches title, description and label names (case-insensitive).

---

## API Client: `services/api.js`

- `request(path, options)` prefixes `VITE_API_URL`, adds `Authorization: Bearer <token>` from `getToken()`, sets JSON headers.
- Non-2xx → throws `Error(body.message)`; `401` also calls `onUnauthorized()` (local sign-out).
- Network failure → "Could not reach the server. Is the API running?" (in production, the Render free instance may be waking up).
- `setAuthHandlers({ getToken, onUnauthorized })` is called once by `AuthProvider`, which keeps `api.js` free of React.

---

## Dates: `utils/date.js`

| Function | Returns |
|---|---|
| `todayKey()` | `'YYYY-MM-DD'` in local time |
| `formatDateLabel(v)` | `Today`, `Tomorrow`, or `Dec 5` |
| `formatRelativeTime(v)` | `3 minutes ago` |
| `daysUntil(v)` | calendar days from today |
| `getDueDateState(v, status)` | `{ label, tone, isOverdue }` for card colouring |

All date-only values go through `parseISO` (local midnight). See docs/architecture.md for why.

---

## Design System

### Tokens (`tailwind.config.js`)

| Token | Values |
|---|---|
| Fonts | `font-sans` Geist · `font-display` Instrument Serif · `font-mono` Geist Mono |
| `night-*` | 950 `#06050b` → 700 `#1c182c` (backgrounds) |
| `mist-*` | 50 `#f4f1fb` → 500 `#766f8f` (text) |
| `dusk-*` | coral `#ff8a5b`, rose `#ff5fa2`, violet `#8b7bff` (accents) |
| `status-*` | todo `#a99cff`, progress `#5cc8ff`, review `#ffb454`, done `#4ade9b` |
| Shadows | `shadow-glow`, `shadow-lift`, `shadow-card` |
| Animations | `floatIn`, `drift`, `driftSlow`, `bob`, `marquee`, `shimmer` |

### Component classes (`index.css`)

| Class | Use |
|---|---|
| `glass`, `glass-strong` | Frosted panels |
| `field` | Inputs, selects, textareas |
| `btn-primary`, `btn-ghost`, `btn-icon` | Buttons |
| `eyebrow` | Small uppercase mono labels |
| `text-dusk` | Animated coral→rose→violet gradient text (loops seamlessly) |
| `grain` | Film-grain overlay |

`@media (prefers-reduced-motion: reduce)` turns off the decorative animations.

### Constants (`utils/constants.js`)

`STATUS_COLUMNS` (id, title, hint, colour), `PRIORITIES`, `SWATCHES` (8 palette colours), `LIMITS`, and `safeColor(value, fallback)` — the only way user colours reach `style=`.

---

## Recipes

### Add a field to tasks

1. Column + constraint in `schema.sql`; run it.
2. Server: `parseTaskCreate` / `parseTaskUpdate`, `taskSelect` and `normalizeTask` in `taskService.js`.
3. Client: `CreateTaskModal`, `TaskDrawer`, `TaskCard` as needed; optimistic object in `createTask`.
4. Update `docs/api.md` and `docs/database-schema.md`.

### Add a page

1. Create `pages/NewPage.jsx`; default-export and `lazy()` it if it is heavy.
2. Add a `<Route>` in `App.jsx`, wrapped in `RequireAuth` if private.
3. Add `<Aurora />` for the background so it matches the other pages.

### Add a toast

```js
useTaskStore.getState().addToast({ tone: 'success', title: 'Saved', description: 'Optional detail' });
```
