import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, type EventDetail as EventDetailData } from '../api';
import { EVENT_STAGES, type EventStage, type TaskPriority } from '../../shared/types';
import { EmptyState, PriorityBadge, Spinner, StageBadge, useToast } from '../components/ui';
import { EventForm } from '../components/EventForm';
import { ACTIVITY_ICON, formatDate, formatDateTime, isOverdue, money, relativeDay } from '../lib/format';

export function EventDetail() {
  const { id } = useParams();
  const eventId = Number(id);
  const nav = useNavigate();
  const toast = useToast();
  const [data, setData] = useState<EventDetailData | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [editing, setEditing] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDue, setTaskDue] = useState('');
  const [taskPrio, setTaskPrio] = useState<TaskPriority>('medium');

  const load = () =>
    api
      .getEvent(eventId)
      .then(setData)
      .catch(() => setNotFound(true));

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId]);

  const setStage = async (stage: EventStage) => {
    setData((d) => (d ? { ...d, stage } : d));
    try {
      await api.updateEventStage(eventId, stage);
      toast(`Stage → ${stage}`);
    } catch (e) {
      toast((e as Error).message, 'err');
      load();
    }
  };

  const addTask = async () => {
    if (!taskTitle.trim()) return toast('Task needs a title', 'err');
    try {
      await api.createTask({
        title: taskTitle,
        due_date: taskDue || null,
        priority: taskPrio,
        event_id: eventId,
      });
      setTaskTitle('');
      setTaskDue('');
      toast('Task added');
      load();
    } catch (e) {
      toast((e as Error).message, 'err');
    }
  };

  const toggleTask = async (tid: number, done: boolean) => {
    await api.updateTask(tid, { done });
    load();
  };

  const remove = async () => {
    if (!confirm('Delete this event and its tasks?')) return;
    await api.deleteEvent(eventId);
    toast('Event deleted');
    nav('/pipeline');
  };

  if (notFound) return <EmptyState icon="🔍" title="Event not found" />;
  if (!data) return <Spinner />;

  return (
    <>
      <Link to="/pipeline" className="link" style={{ fontSize: 13 }}>
        ← Pipeline
      </Link>

      <div className="page-head" style={{ marginTop: 14 }}>
        <div>
          <h1 style={{ fontSize: 23 }}>{data.title}</h1>
          <div className="sub">
            <Link to={`/clients/${data.client_id}`} className="link">
              {data.client_name}
            </Link>{' '}
            · {data.event_type} · {data.service_type}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn" onClick={() => setEditing(true)}>
            Edit
          </button>
          <button className="btn btn-danger" onClick={remove}>
            Delete
          </button>
        </div>
      </div>

      <div className="two-col">
        <div style={{ display: 'grid', gap: 16 }}>
          <div className="card card-pad">
            <div className="section-title">Tasks</div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
              <input
                placeholder="Add a task…"
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addTask()}
                style={inputStyle(2)}
              />
              <input
                type="date"
                value={taskDue}
                onChange={(e) => setTaskDue(e.target.value)}
                style={inputStyle(1)}
              />
              <select
                value={taskPrio}
                onChange={(e) => setTaskPrio(e.target.value as TaskPriority)}
                style={inputStyle(1)}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
              <button className="btn btn-primary" onClick={addTask}>
                Add
              </button>
            </div>
            {data.tasks.length === 0 ? (
              <div className="muted" style={{ fontSize: 13 }}>
                No tasks for this event.
              </div>
            ) : (
              data.tasks.map((t) => (
                <div className={`task-row ${t.done ? 'done' : ''}`} key={t.id}>
                  <span
                    className={`chk ${t.done ? 'on' : ''}`}
                    onClick={() => toggleTask(t.id, !t.done)}
                  >
                    {t.done ? '✓' : ''}
                  </span>
                  <div style={{ flex: 1 }}>
                    <div className="t-title">{t.title}</div>
                    {t.due_date && (
                      <div className={`t-meta ${!t.done && isOverdue(t.due_date) ? 'overdue' : ''}`}>
                        Due {formatDate(t.due_date)}
                        {!t.done && relativeDay(t.due_date) ? ` · ${relativeDay(t.due_date)}` : ''}
                      </div>
                    )}
                  </div>
                  <PriorityBadge priority={t.priority} />
                </div>
              ))
            )}
          </div>

          <div className="card card-pad">
            <div className="section-title">Activity</div>
            {data.activities.length === 0 ? (
              <div className="muted" style={{ fontSize: 13 }}>
                No activity logged for this event.
              </div>
            ) : (
              data.activities.map((a) => (
                <div className="activity-item" key={a.id}>
                  <div className="activity-icon">{ACTIVITY_ICON[a.type] ?? '•'}</div>
                  <div className="activity-body">
                    <div>{a.body || <span className="muted">({a.type})</span>}</div>
                    <div className="a-meta">
                      <span style={{ textTransform: 'capitalize' }}>{a.type}</span> ·{' '}
                      {formatDateTime(a.created_at)}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card card-pad">
          <div className="section-title">Details</div>
          <div style={{ marginBottom: 16 }}>
            <div className="t-meta" style={{ marginBottom: 6 }}>
              STAGE
            </div>
            <select
              value={data.stage}
              onChange={(e) => setStage(e.target.value as EventStage)}
              style={{ ...inputStyle(1), width: '100%', textTransform: 'capitalize' }}
            >
              {EVENT_STAGES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <div style={{ marginTop: 8 }}>
              <StageBadge stage={data.stage} />
            </div>
          </div>
          <dl style={{ margin: 0, display: 'grid', gap: 13, fontSize: 13.5 }}>
            <Row label="Date" value={formatDate(data.event_date)} />
            <Row label="Venue" value={data.venue || '—'} />
            <Row label="Headcount" value={data.headcount != null ? String(data.headcount) : '—'} />
            <Row label="Value" value={money(data.value)} strong />
            <div>
              <div className="t-meta" style={{ marginBottom: 3 }}>
                NOTES
              </div>
              <div style={{ whiteSpace: 'pre-wrap' }}>
                {data.notes || <span className="muted">No notes.</span>}
              </div>
            </div>
          </dl>
        </div>
      </div>

      {editing && (
        <EventForm
          existing={data}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            load();
          }}
        />
      )}
    </>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div>
      <div className="t-meta" style={{ marginBottom: 3 }}>
        {label.toUpperCase()}
      </div>
      <div style={{ fontWeight: strong ? 700 : 400 }}>{value}</div>
    </div>
  );
}

function inputStyle(flex: number): React.CSSProperties {
  return {
    flex,
    minWidth: flex > 1 ? 160 : 110,
    padding: '9px 11px',
    border: '1px solid var(--border)',
    borderRadius: 9,
    fontSize: 13.5,
    fontFamily: 'inherit',
  };
}
