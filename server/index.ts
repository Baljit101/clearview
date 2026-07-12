import express, { type Request, type Response, type NextFunction } from 'express';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { db } from './db.ts';
import type {
  DashboardStats,
  EventStage,
  EventBooking,
} from '../shared/types.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json());

const api = express.Router();

/** Wrap a handler so thrown errors become 500s instead of crashing the process. */
function h(fn: (req: Request, res: Response) => void) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      fn(req, res);
    } catch (err) {
      next(err);
    }
  };
}

const num = (v: unknown): number | null => {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
const str = (v: unknown): string => (v == null ? '' : String(v)).trim();

// ---------------------------------------------------------------- Clients ---
api.get(
  '/clients',
  h((req, res) => {
    const q = str(req.query.q).toLowerCase();
    let rows = db
      .prepare('SELECT * FROM clients ORDER BY name COLLATE NOCASE')
      .all() as any[];
    if (q) {
      rows = rows.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.company.toLowerCase().includes(q),
      );
    }
    res.json(rows);
  }),
);

api.get(
  '/clients/:id',
  h((req, res) => {
    const id = Number(req.params.id);
    const client = db.prepare('SELECT * FROM clients WHERE id = ?').get(id);
    if (!client) return void res.status(404).json({ error: 'Client not found' });
    const events = db
      .prepare('SELECT * FROM events WHERE client_id = ? ORDER BY COALESCE(event_date, created_at) DESC')
      .all(id);
    const activities = db
      .prepare('SELECT * FROM activities WHERE client_id = ? ORDER BY created_at DESC')
      .all(id);
    res.json({ ...client, events, activities });
  }),
);

api.post(
  '/clients',
  h((req, res) => {
    const b = req.body ?? {};
    if (!str(b.name)) return void res.status(400).json({ error: 'Name is required' });
    const info = db
      .prepare(
        `INSERT INTO clients (name, email, phone, company, type, notes)
         VALUES (@name, @email, @phone, @company, @type, @notes)`,
      )
      .run({
        name: str(b.name),
        email: str(b.email),
        phone: str(b.phone),
        company: str(b.company),
        type: str(b.type) || 'individual',
        notes: str(b.notes),
      });
    res.status(201).json(db.prepare('SELECT * FROM clients WHERE id = ?').get(info.lastInsertRowid));
  }),
);

api.put(
  '/clients/:id',
  h((req, res) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM clients WHERE id = ?').get(id) as any;
    if (!existing) return void res.status(404).json({ error: 'Client not found' });
    const b = req.body ?? {};
    db.prepare(
      `UPDATE clients SET name=@name, email=@email, phone=@phone,
       company=@company, type=@type, notes=@notes WHERE id=@id`,
    ).run({
      id,
      name: str(b.name) || existing.name,
      email: str(b.email),
      phone: str(b.phone),
      company: str(b.company),
      type: str(b.type) || existing.type,
      notes: str(b.notes),
    });
    res.json(db.prepare('SELECT * FROM clients WHERE id = ?').get(id));
  }),
);

api.delete(
  '/clients/:id',
  h((req, res) => {
    db.prepare('DELETE FROM clients WHERE id = ?').run(Number(req.params.id));
    res.status(204).end();
  }),
);

// ----------------------------------------------------------------- Events ---
const selectEventsWithClient = `
  SELECT e.*, c.name AS client_name
  FROM events e JOIN clients c ON c.id = e.client_id`;

api.get(
  '/events',
  h((req, res) => {
    const stage = str(req.query.stage);
    let sql = selectEventsWithClient;
    const params: any[] = [];
    if (stage) {
      sql += ' WHERE e.stage = ?';
      params.push(stage);
    }
    sql += ` ORDER BY CASE WHEN e.event_date IS NULL THEN 1 ELSE 0 END, e.event_date ASC`;
    res.json(db.prepare(sql).all(...params));
  }),
);

api.get(
  '/events/:id',
  h((req, res) => {
    const id = Number(req.params.id);
    const event = db.prepare(`${selectEventsWithClient} WHERE e.id = ?`).get(id);
    if (!event) return void res.status(404).json({ error: 'Event not found' });
    const tasks = db.prepare('SELECT * FROM tasks WHERE event_id = ? ORDER BY done, due_date').all(id);
    const activities = db
      .prepare('SELECT * FROM activities WHERE event_id = ? ORDER BY created_at DESC')
      .all(id);
    res.json({ ...event, tasks, activities });
  }),
);

function eventPayload(b: any) {
  return {
    client_id: num(b.client_id),
    title: str(b.title),
    event_type: str(b.event_type) || 'other',
    service_type: str(b.service_type) || 'other',
    event_date: str(b.event_date) || null,
    venue: str(b.venue),
    headcount: num(b.headcount),
    value: num(b.value) ?? 0,
    stage: (str(b.stage) || 'inquiry') as EventStage,
    notes: str(b.notes),
  };
}

api.post(
  '/events',
  h((req, res) => {
    const p = eventPayload(req.body ?? {});
    if (!p.client_id) return void res.status(400).json({ error: 'A client is required' });
    if (!p.title) return void res.status(400).json({ error: 'A title is required' });
    const info = db
      .prepare(
        `INSERT INTO events (client_id, title, event_type, service_type, event_date,
          venue, headcount, value, stage, notes)
         VALUES (@client_id, @title, @event_type, @service_type, @event_date,
          @venue, @headcount, @value, @stage, @notes)`,
      )
      .run(p);
    res.status(201).json(db.prepare(`${selectEventsWithClient} WHERE e.id = ?`).get(info.lastInsertRowid));
  }),
);

api.put(
  '/events/:id',
  h((req, res) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM events WHERE id = ?').get(id) as EventBooking;
    if (!existing) return void res.status(404).json({ error: 'Event not found' });
    const p = eventPayload({ ...existing, ...req.body });
    db.prepare(
      `UPDATE events SET client_id=@client_id, title=@title, event_type=@event_type,
       service_type=@service_type, event_date=@event_date, venue=@venue,
       headcount=@headcount, value=@value, stage=@stage, notes=@notes WHERE id=@id`,
    ).run({ ...p, id });
    res.json(db.prepare(`${selectEventsWithClient} WHERE e.id = ?`).get(id));
  }),
);

// Lightweight stage update — used by the pipeline board drag/drop.
api.patch(
  '/events/:id/stage',
  h((req, res) => {
    const id = Number(req.params.id);
    const stage = str(req.body?.stage);
    const info = db.prepare('UPDATE events SET stage = ? WHERE id = ?').run(stage, id);
    if (info.changes === 0) return void res.status(404).json({ error: 'Event not found' });
    res.json(db.prepare(`${selectEventsWithClient} WHERE e.id = ?`).get(id));
  }),
);

api.delete(
  '/events/:id',
  h((req, res) => {
    db.prepare('DELETE FROM events WHERE id = ?').run(Number(req.params.id));
    res.status(204).end();
  }),
);

// ------------------------------------------------------------------ Tasks ---
const selectTasks = `
  SELECT t.*, e.title AS event_title, c.name AS client_name
  FROM tasks t
  LEFT JOIN events e ON e.id = t.event_id
  LEFT JOIN clients c ON c.id = e.client_id`;

api.get(
  '/tasks',
  h((req, res) => {
    const filter = str(req.query.filter);
    let sql = selectTasks;
    if (filter === 'open') sql += ' WHERE t.done = 0';
    sql += ` ORDER BY t.done ASC,
      CASE WHEN t.due_date IS NULL THEN 1 ELSE 0 END, t.due_date ASC`;
    res.json(db.prepare(sql).all());
  }),
);

api.post(
  '/tasks',
  h((req, res) => {
    const b = req.body ?? {};
    if (!str(b.title)) return void res.status(400).json({ error: 'A title is required' });
    const info = db
      .prepare(
        `INSERT INTO tasks (title, due_date, priority, event_id, done)
         VALUES (@title, @due_date, @priority, @event_id, 0)`,
      )
      .run({
        title: str(b.title),
        due_date: str(b.due_date) || null,
        priority: str(b.priority) || 'medium',
        event_id: num(b.event_id),
      });
    res.status(201).json(db.prepare(`${selectTasks} WHERE t.id = ?`).get(info.lastInsertRowid));
  }),
);

api.put(
  '/tasks/:id',
  h((req, res) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id) as any;
    if (!existing) return void res.status(404).json({ error: 'Task not found' });
    const b = req.body ?? {};
    db.prepare(
      `UPDATE tasks SET title=@title, due_date=@due_date, priority=@priority,
       done=@done, event_id=@event_id WHERE id=@id`,
    ).run({
      id,
      title: str(b.title) || existing.title,
      due_date: b.due_date === undefined ? existing.due_date : str(b.due_date) || null,
      priority: str(b.priority) || existing.priority,
      done: b.done === undefined ? existing.done : b.done ? 1 : 0,
      event_id: b.event_id === undefined ? existing.event_id : num(b.event_id),
    });
    res.json(db.prepare(`${selectTasks} WHERE t.id = ?`).get(id));
  }),
);

api.delete(
  '/tasks/:id',
  h((req, res) => {
    db.prepare('DELETE FROM tasks WHERE id = ?').run(Number(req.params.id));
    res.status(204).end();
  }),
);

// ------------------------------------------------------------- Activities ---
api.post(
  '/activities',
  h((req, res) => {
    const b = req.body ?? {};
    const client_id = num(b.client_id);
    if (!client_id) return void res.status(400).json({ error: 'A client is required' });
    const info = db
      .prepare(
        `INSERT INTO activities (client_id, event_id, type, body)
         VALUES (@client_id, @event_id, @type, @body)`,
      )
      .run({
        client_id,
        event_id: num(b.event_id),
        type: str(b.type) || 'note',
        body: str(b.body),
      });
    res.status(201).json(db.prepare('SELECT * FROM activities WHERE id = ?').get(info.lastInsertRowid));
  }),
);

api.delete(
  '/activities/:id',
  h((req, res) => {
    db.prepare('DELETE FROM activities WHERE id = ?').run(Number(req.params.id));
    res.status(204).end();
  }),
);

// -------------------------------------------------------------- Dashboard ---
api.get(
  '/dashboard',
  h((_req, res) => {
    const totalClients = (db.prepare('SELECT COUNT(*) n FROM clients').get() as any).n;
    const activePipelineValue = (
      db
        .prepare(`SELECT COALESCE(SUM(value),0) v FROM events WHERE stage IN ('inquiry','proposal')`)
        .get() as any
    ).v;
    const bookedValue = (
      db.prepare(`SELECT COALESCE(SUM(value),0) v FROM events WHERE stage = 'booked'`).get() as any
    ).v;

    const upcomingEvents = db
      .prepare(
        `${selectEventsWithClient}
         WHERE e.event_date >= date('now') AND e.stage IN ('booked','proposal','inquiry')
         ORDER BY e.event_date ASC LIMIT 6`,
      )
      .all();

    const openTasks = (db.prepare('SELECT COUNT(*) n FROM tasks WHERE done = 0').get() as any).n;
    const overdueTasks = (
      db
        .prepare(`SELECT COUNT(*) n FROM tasks WHERE done = 0 AND due_date IS NOT NULL AND due_date < date('now')`)
        .get() as any
    ).n;

    const stageRows = db
      .prepare('SELECT stage, COUNT(*) n FROM events GROUP BY stage')
      .all() as { stage: EventStage; n: number }[];
    const stageCounts = { inquiry: 0, proposal: 0, booked: 0, completed: 0, lost: 0 };
    for (const r of stageRows) stageCounts[r.stage] = r.n;

    const recentActivity = db
      .prepare(
        `SELECT a.*, c.name AS client_name FROM activities a
         JOIN clients c ON c.id = a.client_id
         ORDER BY a.created_at DESC LIMIT 8`,
      )
      .all();

    const stats: DashboardStats = {
      totalClients,
      activePipelineValue,
      bookedValue,
      upcomingEvents: upcomingEvents as any,
      openTasks,
      overdueTasks,
      stageCounts,
      recentActivity: recentActivity as any,
    };
    res.json(stats);
  }),
);

app.use('/api', api);

// Error handler.
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  res.status(500).json({ error: err?.message ?? 'Internal server error' });
});

// In production, serve the built client.
if (process.env.NODE_ENV === 'production') {
  const dist = resolve(__dirname, '../dist');
  if (existsSync(dist)) {
    app.use(express.static(dist));
    app.get('*', (_req, res) => res.sendFile(resolve(dist, 'index.html')));
  }
}

const PORT = Number(process.env.PORT ?? 4000);
app.listen(PORT, () => {
  console.log(`Clearview API listening on http://localhost:${PORT}`);
});
