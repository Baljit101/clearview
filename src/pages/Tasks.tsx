import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import type { TaskWithContext } from '../../shared/types';
import { EmptyState, PriorityBadge, Spinner, useToast } from '../components/ui';
import { formatDate, isOverdue, relativeDay } from '../lib/format';

type Filter = 'open' | 'all';

export function Tasks() {
  const nav = useNavigate();
  const toast = useToast();
  const [tasks, setTasks] = useState<TaskWithContext[] | null>(null);
  const [filter, setFilter] = useState<Filter>('open');

  const load = (f: Filter) =>
    api.listTasks(f === 'open' ? 'open' : '').then(setTasks).catch(() => setTasks([]));
  useEffect(() => {
    load(filter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const toggle = async (t: TaskWithContext) => {
    // optimistic
    setTasks((prev) =>
      prev?.map((x) => (x.id === t.id ? { ...x, done: (t.done ? 0 : 1) as 0 | 1 } : x)) ?? prev,
    );
    try {
      await api.updateTask(t.id, { done: !t.done });
      if (filter === 'open') load(filter);
    } catch (e) {
      toast((e as Error).message, 'err');
      load(filter);
    }
  };

  const remove = async (t: TaskWithContext) => {
    await api.deleteTask(t.id);
    load(filter);
  };

  const openCount = (tasks ?? []).filter((t) => !t.done).length;
  const overdueCount = (tasks ?? []).filter((t) => !t.done && isOverdue(t.due_date)).length;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Tasks</h1>
          <div className="sub">
            {openCount} open
            {overdueCount > 0 && (
              <>
                {' · '}
                <span className="overdue">{overdueCount} overdue</span>
              </>
            )}
          </div>
        </div>
        <div className="tabs">
          <button
            className={`tab ${filter === 'open' ? 'active' : ''}`}
            onClick={() => setFilter('open')}
          >
            Open
          </button>
          <button
            className={`tab ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            All
          </button>
        </div>
      </div>

      <div className="card card-pad">
        {tasks === null ? (
          <Spinner />
        ) : tasks.length === 0 ? (
          <EmptyState
            icon="✓"
            title={filter === 'open' ? 'All caught up!' : 'No tasks yet'}
            hint={
              filter === 'open'
                ? 'No open tasks. Nice work.'
                : 'Add tasks from any event to track your to-dos.'
            }
          />
        ) : (
          tasks.map((t) => (
            <div className={`task-row ${t.done ? 'done' : ''}`} key={t.id}>
              <span className={`chk ${t.done ? 'on' : ''}`} onClick={() => toggle(t)}>
                {t.done ? '✓' : ''}
              </span>
              <div style={{ flex: 1 }}>
                <div className="t-title">{t.title}</div>
                <div className="t-meta">
                  {t.event_title ? (
                    <span
                      className="link"
                      onClick={() => t.event_id && nav(`/events/${t.event_id}`)}
                    >
                      {t.event_title}
                    </span>
                  ) : (
                    'No event'
                  )}
                  {t.client_name ? ` · ${t.client_name}` : ''}
                  {t.due_date && (
                    <>
                      {' · '}
                      <span className={!t.done && isOverdue(t.due_date) ? 'overdue' : ''}>
                        Due {formatDate(t.due_date)}
                        {!t.done && relativeDay(t.due_date) ? ` (${relativeDay(t.due_date)})` : ''}
                      </span>
                    </>
                  )}
                </div>
              </div>
              <PriorityBadge priority={t.priority} />
              <button
                className="icon-btn"
                title="Delete task"
                onClick={() => remove(t)}
                style={{ fontSize: 15 }}
              >
                🗑
              </button>
            </div>
          ))
        )}
      </div>
    </>
  );
}
