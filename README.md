# Clearview — CRM for Event Vendors

A lightweight CRM built for event vendors — caterers, photographers, DJs,
florists, planners, and rental companies — to keep every inquiry, booking, and
follow-up in one place so no event slips through the cracks.

![Dashboard](docs/dashboard.png)

## What it does

- **Dashboard** — active pipeline value, confirmed (booked) revenue, upcoming
  events, open/overdue tasks, a pipeline breakdown, and a recent-activity feed.
- **Pipeline** — a drag-and-drop kanban board moving each event through
  `Inquiry → Proposal → Booked → Completed / Lost`, with per-stage totals.
- **Clients** — a searchable contact book (individuals, corporate, nonprofit)
  with a per-client history of events and a logged activity timeline
  (calls, emails, meetings, site visits, quotes).
- **Events** — bookings with type (wedding, corporate, gala…), service
  (catering, photography, DJ…), date, venue, headcount, and quote value, plus
  per-event tasks and activity.
- **Tasks** — due dates, priorities, and overdue tracking across all events.

## Tech stack

| Layer    | Choice                                             |
| -------- | -------------------------------------------------- |
| Frontend | React 18 + TypeScript + Vite, React Router         |
| Backend  | Express + better-sqlite3 (single-file SQLite DB)   |
| Styling  | Hand-rolled CSS design system (no UI framework)    |

The domain model is shared between client and server via `shared/types.ts`.

## Getting started

```bash
npm install       # install dependencies
npm run seed      # (optional) load realistic demo data
npm run dev       # start API (:4000) + Vite dev server (:5173)
```

Open http://localhost:5173. The Vite dev server proxies `/api` to the backend.

### Production

```bash
npm run build     # typecheck + bundle the client into dist/
npm start         # serve the built app + API from http://localhost:4000
```

### Useful scripts

| Script              | Purpose                                        |
| ------------------- | ---------------------------------------------- |
| `npm run dev`       | Run client and server together (hot reload)    |
| `npm run build`     | Typecheck and build the production bundle       |
| `npm start`         | Serve the built client + API (port 4000)        |
| `npm run seed`      | Reset and load demo clients/events/tasks        |
| `npm run typecheck` | TypeScript check with no emit                   |

## Data

SQLite lives at `data/clearview.db` (git-ignored, created on first run). Schema
is defined and migrated on startup in `server/db.ts`; deletes cascade
(removing a client removes its events, tasks, and activities).

## API overview

REST under `/api`:

- `GET  /dashboard` — aggregated stats for the home screen
- `clients` — `GET` (with `?q=` search), `GET /:id`, `POST`, `PUT /:id`, `DELETE /:id`
- `events` — `GET` (with `?stage=`), `GET /:id`, `POST`, `PUT /:id`, `PATCH /:id/stage`, `DELETE /:id`
- `tasks` — `GET` (with `?filter=open`), `POST`, `PUT /:id`, `DELETE /:id`
- `activities` — `POST`, `DELETE /:id`

## Project layout

```
server/        Express API, SQLite schema, seed script
shared/        Domain types shared by client and server
src/
  pages/       Dashboard, Pipeline, Clients, ClientDetail, EventDetail, Tasks
  components/   Reusable UI (Modal, badges, toasts) and forms
  lib/         Formatting helpers
```
