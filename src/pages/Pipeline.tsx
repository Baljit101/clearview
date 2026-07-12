import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { EVENT_STAGES, type EventStage, type EventWithClient } from '../../shared/types';
import { Spinner, useToast } from '../components/ui';
import { EventForm } from '../components/EventForm';
import { formatDate, money, relativeDay } from '../lib/format';

const STAGE_LABEL: Record<EventStage, string> = {
  inquiry: 'Inquiry',
  proposal: 'Proposal',
  booked: 'Booked',
  completed: 'Completed',
  lost: 'Lost',
};

export function Pipeline() {
  const nav = useNavigate();
  const toast = useToast();
  const [events, setEvents] = useState<EventWithClient[] | null>(null);
  const [dragId, setDragId] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState<EventStage | null>(null);
  const [adding, setAdding] = useState(false);

  const load = () => api.listEvents().then(setEvents).catch(() => setEvents([]));
  useEffect(() => {
    load();
  }, []);

  const byStage = useMemo(() => {
    const map: Record<EventStage, EventWithClient[]> = {
      inquiry: [],
      proposal: [],
      booked: [],
      completed: [],
      lost: [],
    };
    for (const e of events ?? []) map[e.stage]?.push(e);
    return map;
  }, [events]);

  const drop = async (stage: EventStage) => {
    setDragOver(null);
    const id = dragId;
    setDragId(null);
    if (id == null) return;
    const ev = events?.find((e) => e.id === id);
    if (!ev || ev.stage === stage) return;
    // optimistic update
    setEvents((prev) => prev?.map((e) => (e.id === id ? { ...e, stage } : e)) ?? prev);
    try {
      await api.updateEventStage(id, stage);
      toast(`Moved to ${STAGE_LABEL[stage]}`);
    } catch (e) {
      toast((e as Error).message, 'err');
      load();
    }
  };

  const totalValue = (events ?? []).reduce((s, e) => s + e.value, 0);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Pipeline</h1>
          <div className="sub">
            {events?.length ?? 0} events · {money(totalValue)} total value. Drag cards between
            stages.
          </div>
        </div>
        <button className="btn btn-primary" onClick={() => setAdding(true)}>
          ＋ New event
        </button>
      </div>

      {events === null ? (
        <Spinner />
      ) : (
        <div className="pipeline">
          {EVENT_STAGES.map((stage) => {
            const list = byStage[stage];
            const colValue = list.reduce((s, e) => s + e.value, 0);
            return (
              <div
                key={stage}
                className={`pipe-col ${dragOver === stage ? 'drag-over' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(stage);
                }}
                onDragLeave={() => setDragOver((s) => (s === stage ? null : s))}
                onDrop={() => drop(stage)}
              >
                <div className="pipe-col-head">
                  <span>{STAGE_LABEL[stage]}</span>
                  <span className="count">{list.length}</span>
                </div>
                {colValue > 0 && (
                  <div className="muted" style={{ fontSize: 11.5, padding: '0 6px 8px' }}>
                    {money(colValue)}
                  </div>
                )}
                {list.map((e) => (
                  <div
                    key={e.id}
                    className="pipe-card"
                    draggable
                    onDragStart={() => setDragId(e.id)}
                    onDragEnd={() => {
                      setDragId(null);
                      setDragOver(null);
                    }}
                    onClick={() => nav(`/events/${e.id}`)}
                  >
                    <div className="pc-title">{e.title}</div>
                    <div className="pc-meta">
                      <span>{e.client_name}</span>
                      {e.venue && <span>📍 {e.venue}</span>}
                    </div>
                    <div className="pc-foot">
                      <span className="muted" style={{ fontSize: 11.5 }}>
                        {e.event_date ? formatDate(e.event_date) : 'No date'}
                        {relativeDay(e.event_date) ? ` · ${relativeDay(e.event_date)}` : ''}
                      </span>
                      <span className="mono-money" style={{ fontSize: 12.5 }}>
                        {money(e.value)}
                      </span>
                    </div>
                  </div>
                ))}
                {list.length === 0 && (
                  <div className="muted" style={{ fontSize: 12, textAlign: 'center', padding: 14 }}>
                    Drop here
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {adding && (
        <EventForm
          onClose={() => setAdding(false)}
          onSaved={() => {
            setAdding(false);
            load();
          }}
        />
      )}
    </>
  );
}
