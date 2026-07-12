import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, type ClientDetail as ClientDetailData } from '../api';
import { ACTIVITY_TYPES, type ActivityType } from '../../shared/types';
import { EmptyState, Spinner, StageBadge, useToast } from '../components/ui';
import { ClientForm } from '../components/ClientForm';
import { EventForm } from '../components/EventForm';
import { ACTIVITY_ICON, formatDate, formatDateTime, initials, money } from '../lib/format';

const TYPE_LABEL: Record<string, string> = {
  individual: 'Individual',
  corporate: 'Corporate client',
  nonprofit: 'Nonprofit',
};

export function ClientDetail() {
  const { id } = useParams();
  const clientId = Number(id);
  const nav = useNavigate();
  const toast = useToast();
  const [data, setData] = useState<ClientDetailData | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [editing, setEditing] = useState(false);
  const [addingEvent, setAddingEvent] = useState(false);
  const [actType, setActType] = useState<ActivityType>('note');
  const [actBody, setActBody] = useState('');

  const load = () =>
    api
      .getClient(clientId)
      .then(setData)
      .catch(() => setNotFound(true));

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId]);

  const logActivity = async () => {
    if (!actBody.trim() && actType === 'note') return toast('Write something first', 'err');
    try {
      await api.createActivity({ client_id: clientId, type: actType, body: actBody });
      setActBody('');
      toast('Activity logged');
      load();
    } catch (e) {
      toast((e as Error).message, 'err');
    }
  };

  const removeClient = async () => {
    if (!confirm('Delete this client and all their events? This cannot be undone.')) return;
    await api.deleteClient(clientId);
    toast('Client deleted');
    nav('/clients');
  };

  if (notFound) return <EmptyState icon="🔍" title="Client not found" />;
  if (!data) return <Spinner />;

  return (
    <>
      <Link to="/clients" className="link" style={{ fontSize: 13 }}>
        ← Clients
      </Link>

      <div className="detail-head" style={{ marginTop: 14 }}>
        <div className="avatar">{initials(data.name)}</div>
        <div style={{ flex: 1 }}>
          <h1 style={{ fontSize: 23 }}>{data.name}</h1>
          <div className="sub muted">
            {TYPE_LABEL[data.type] ?? data.type}
            {data.company ? ` · ${data.company}` : ''}
          </div>
        </div>
        <button className="btn" onClick={() => setEditing(true)}>
          Edit
        </button>
        <button className="btn btn-danger" onClick={removeClient}>
          Delete
        </button>
      </div>

      <div className="two-col">
        <div style={{ display: 'grid', gap: 16 }}>
          <div className="card card-pad">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div className="section-title" style={{ margin: 0 }}>
                Events ({data.events.length})
              </div>
              <button className="btn btn-sm btn-primary" onClick={() => setAddingEvent(true)}>
                ＋ Event
              </button>
            </div>
            {data.events.length === 0 ? (
              <EmptyState icon="📅" title="No events yet" hint="Add this client's first booking." />
            ) : (
              <table className="table" style={{ marginTop: 8 }}>
                <tbody>
                  {data.events.map((e) => (
                    <tr key={e.id} className="row-link" onClick={() => nav(`/events/${e.id}`)}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{e.title}</div>
                        <div className="t-meta">
                          {e.event_type} · {e.service_type}
                        </div>
                      </td>
                      <td className="muted">{formatDate(e.event_date)}</td>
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

          <div className="card card-pad">
            <div className="section-title">Log activity</div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
              <select
                value={actType}
                onChange={(e) => setActType(e.target.value as ActivityType)}
                style={{
                  padding: '9px 11px',
                  border: '1px solid var(--border)',
                  borderRadius: 9,
                  fontSize: 13.5,
                  fontFamily: 'inherit',
                  textTransform: 'capitalize',
                }}
              >
                {ACTIVITY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <input
                placeholder="What happened? (e.g. Left voicemail about tasting)"
                value={actBody}
                onChange={(e) => setActBody(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && logActivity()}
                style={{
                  flex: 1,
                  padding: '9px 11px',
                  border: '1px solid var(--border)',
                  borderRadius: 9,
                  fontSize: 13.5,
                  fontFamily: 'inherit',
                }}
              />
              <button className="btn btn-primary" onClick={logActivity}>
                Log
              </button>
            </div>
            {data.activities.length === 0 ? (
              <div className="muted" style={{ fontSize: 13 }}>
                No activity yet.
              </div>
            ) : (
              <div>
                {data.activities.map((a) => (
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
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card card-pad">
          <div className="section-title">Contact</div>
          <dl style={{ margin: 0, display: 'grid', gap: 12, fontSize: 13.5 }}>
            <Detail label="Email" value={data.email} link={data.email && `mailto:${data.email}`} />
            <Detail label="Phone" value={data.phone} link={data.phone && `tel:${data.phone}`} />
            <Detail label="Company" value={data.company} />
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
        <ClientForm
          existing={data}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            load();
          }}
        />
      )}
      {addingEvent && (
        <EventForm
          lockedClientId={clientId}
          onClose={() => setAddingEvent(false)}
          onSaved={() => {
            setAddingEvent(false);
            load();
          }}
        />
      )}
    </>
  );
}

function Detail({
  label,
  value,
  link,
}: {
  label: string;
  value: string;
  link?: string | false;
}) {
  return (
    <div>
      <div className="t-meta" style={{ marginBottom: 3 }}>
        {label.toUpperCase()}
      </div>
      {value ? (
        link ? (
          <a href={link} className="link">
            {value}
          </a>
        ) : (
          <div>{value}</div>
        )
      ) : (
        <span className="muted">—</span>
      )}
    </div>
  );
}
