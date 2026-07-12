import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import type { DashboardStats, EventStage } from '../../shared/types';
import { EmptyState, Spinner, StageBadge } from '../components/ui';
import { ACTIVITY_ICON, formatDate, formatDateTime, money, relativeDay } from '../lib/format';

const STAGE_ORDER: EventStage[] = ['inquiry', 'proposal', 'booked', 'completed', 'lost'];
const STAGE_COLOR: Record<EventStage, string> = {
  inquiry: 'var(--blue)',
  proposal: 'var(--amber)',
  booked: 'var(--green)',
  completed: 'var(--muted)',
  lost: 'var(--red)',
};

export function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.dashboard().then(setStats).catch((e) => setError(e.message));
  }, []);

  if (error) return <EmptyState icon="⚠️" title="Couldn't load dashboard" hint={error} />;
  if (!stats) return <Spinner />;

  const totalPipeline = STAGE_ORDER.reduce((s, k) => s + stats.stageCounts[k], 0);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Dashboard</h1>
          <div className="sub">Your bookings and follow-ups at a glance.</div>
        </div>
      </div>

      <div className="grid stat-grid" style={{ marginBottom: 16 }}>
        <div className="card stat">
          <div className="label">👥 Clients</div>
          <div className="value">{stats.totalClients}</div>
          <div className="foot">Total contacts</div>
        </div>
        <div className="card stat">
          <div className="label">🔥 Active pipeline</div>
          <div className="value">{money(stats.activePipelineValue)}</div>
          <div className="foot">Inquiries + proposals</div>
        </div>
        <div className="card stat">
          <div className="label">✅ Booked</div>
          <div className="value" style={{ color: 'var(--green)' }}>
            {money(stats.bookedValue)}
          </div>
          <div className="foot">Confirmed revenue</div>
        </div>
        <div className="card stat">
          <div className="label">🕑 Open tasks</div>
          <div className="value">{stats.openTasks}</div>
          <div className="foot">
            {stats.overdueTasks > 0 ? (
              <span className="overdue">{stats.overdueTasks} overdue</span>
            ) : (
              'All on track'
            )}
          </div>
        </div>
      </div>

      <div className="two-col">
        <div className="card card-pad">
          <div className="section-title">Upcoming events</div>
          {stats.upcomingEvents.length === 0 ? (
            <EmptyState icon="📅" title="No upcoming events" hint="Add a booking to see it here." />
          ) : (
            <table className="table">
              <tbody>
                {stats.upcomingEvents.map((e) => (
                  <tr key={e.id}>
                    <td>
                      <Link to={`/events/${e.id}`} className="link">
                        {e.title}
                      </Link>
                      <div className="t-meta">{e.client_name}</div>
                    </td>
                    <td className="muted">
                      {formatDate(e.event_date)}
                      {relativeDay(e.event_date) && (
                        <div className="t-meta">{relativeDay(e.event_date)}</div>
                      )}
                    </td>
                    <td>
                      <StageBadge stage={e.stage} />
                    </td>
                    <td className="mono-money" style={{ textAlign: 'right' }}>
                      {money(e.value)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div style={{ display: 'grid', gap: 16 }}>
          <div className="card card-pad">
            <div className="section-title">Pipeline breakdown</div>
            {totalPipeline === 0 ? (
              <div className="muted" style={{ fontSize: 13 }}>
                No events yet.
              </div>
            ) : (
              <div style={{ display: 'grid', gap: 11 }}>
                {STAGE_ORDER.map((s) => {
                  const count = stats.stageCounts[s];
                  const pct = totalPipeline ? (count / totalPipeline) * 100 : 0;
                  return (
                    <div key={s}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: 12.5,
                          marginBottom: 4,
                        }}
                      >
                        <span style={{ textTransform: 'capitalize', fontWeight: 550 }}>{s}</span>
                        <span className="muted">{count}</span>
                      </div>
                      <div
                        style={{
                          height: 7,
                          background: 'var(--surface-2)',
                          borderRadius: 999,
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            width: `${pct}%`,
                            height: '100%',
                            background: STAGE_COLOR[s],
                            borderRadius: 999,
                            transition: 'width .3s',
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="card card-pad">
            <div className="section-title">Recent activity</div>
            {stats.recentActivity.length === 0 ? (
              <div className="muted" style={{ fontSize: 13 }}>
                No activity logged yet.
              </div>
            ) : (
              <div>
                {stats.recentActivity.map((a) => (
                  <div className="activity-item" key={a.id}>
                    <div className="activity-icon">{ACTIVITY_ICON[a.type] ?? '•'}</div>
                    <div className="activity-body">
                      <div>{a.body || <span className="muted">({a.type})</span>}</div>
                      <div className="a-meta">
                        {a.client_name} · {formatDateTime(a.created_at)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
