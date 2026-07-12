import { useEffect, useState } from 'react';
import { Modal, useToast } from './ui';
import { api } from '../api';
import {
  EVENT_STAGES,
  EVENT_TYPES,
  SERVICE_TYPES,
  type Client,
  type EventBooking,
  type EventWithClient,
} from '../../shared/types';

export function EventForm({
  existing,
  lockedClientId,
  onClose,
  onSaved,
}: {
  existing?: EventBooking | null;
  lockedClientId?: number;
  onClose: () => void;
  onSaved: (e: EventWithClient) => void;
}) {
  const toast = useToast();
  const [clients, setClients] = useState<Client[]>([]);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    client_id: String(existing?.client_id ?? lockedClientId ?? ''),
    title: existing?.title ?? '',
    event_type: existing?.event_type ?? 'wedding',
    service_type: existing?.service_type ?? 'catering',
    event_date: existing?.event_date ?? '',
    venue: existing?.venue ?? '',
    headcount: existing?.headcount != null ? String(existing.headcount) : '',
    value: existing?.value != null ? String(existing.value) : '',
    stage: existing?.stage ?? 'inquiry',
    notes: existing?.notes ?? '',
  });

  useEffect(() => {
    api.listClients().then(setClients).catch(() => {});
  }, []);

  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    if (!form.client_id) return toast('Choose a client', 'err');
    if (!form.title.trim()) return toast('Title is required', 'err');
    setSaving(true);
    const payload = {
      ...form,
      client_id: Number(form.client_id),
      headcount: form.headcount === '' ? null : Number(form.headcount),
      value: form.value === '' ? 0 : Number(form.value),
      event_date: form.event_date || null,
    };
    try {
      const saved = existing
        ? await api.updateEvent(existing.id, payload)
        : await api.createEvent(payload);
      toast(existing ? 'Event updated' : 'Event created');
      onSaved(saved);
    } catch (e) {
      toast((e as Error).message, 'err');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={existing ? 'Edit event' : 'New event'}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={submit} disabled={saving}>
            {saving ? 'Saving…' : existing ? 'Save changes' : 'Create event'}
          </button>
        </>
      }
    >
      <div className="field">
        <label>Event title *</label>
        <input
          value={form.title}
          autoFocus
          onChange={(e) => set('title', e.target.value)}
          placeholder="e.g. Ellison Wedding Reception"
        />
      </div>
      <div className="field">
        <label>Client *</label>
        <select
          value={form.client_id}
          onChange={(e) => set('client_id', e.target.value)}
          disabled={!!lockedClientId}
        >
          <option value="">Select a client…</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
              {c.company ? ` · ${c.company}` : ''}
            </option>
          ))}
        </select>
      </div>
      <div className="field-row">
        <div className="field">
          <label>Event type</label>
          <select value={form.event_type} onChange={(e) => set('event_type', e.target.value)}>
            {EVENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Service</label>
          <select value={form.service_type} onChange={(e) => set('service_type', e.target.value)}>
            {SERVICE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="field-row">
        <div className="field">
          <label>Event date</label>
          <input
            type="date"
            value={form.event_date ?? ''}
            onChange={(e) => set('event_date', e.target.value)}
          />
        </div>
        <div className="field">
          <label>Stage</label>
          <select value={form.stage} onChange={(e) => set('stage', e.target.value)}>
            {EVENT_STAGES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="field">
        <label>Venue</label>
        <input value={form.venue} onChange={(e) => set('venue', e.target.value)} />
      </div>
      <div className="field-row">
        <div className="field">
          <label>Headcount</label>
          <input
            type="number"
            min="0"
            value={form.headcount}
            onChange={(e) => set('headcount', e.target.value)}
          />
        </div>
        <div className="field">
          <label>Quote / value ($)</label>
          <input
            type="number"
            min="0"
            step="100"
            value={form.value}
            onChange={(e) => set('value', e.target.value)}
          />
        </div>
      </div>
      <div className="field">
        <label>Notes</label>
        <textarea value={form.notes} onChange={(e) => set('notes', e.target.value)} />
      </div>
    </Modal>
  );
}
