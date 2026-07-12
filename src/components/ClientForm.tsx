import { useState } from 'react';
import { Modal, useToast } from './ui';
import { api } from '../api';
import type { Client, ClientType } from '../../shared/types';

const TYPES: ClientType[] = ['individual', 'corporate', 'nonprofit'];

export function ClientForm({
  existing,
  onClose,
  onSaved,
}: {
  existing?: Client | null;
  onClose: () => void;
  onSaved: (c: Client) => void;
}) {
  const toast = useToast();
  const [form, setForm] = useState({
    name: existing?.name ?? '',
    email: existing?.email ?? '',
    phone: existing?.phone ?? '',
    company: existing?.company ?? '',
    type: existing?.type ?? ('individual' as ClientType),
    notes: existing?.notes ?? '',
  });
  const [saving, setSaving] = useState(false);

  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    if (!form.name.trim()) return toast('Name is required', 'err');
    setSaving(true);
    try {
      const saved = existing
        ? await api.updateClient(existing.id, form)
        : await api.createClient(form);
      toast(existing ? 'Client updated' : 'Client added');
      onSaved(saved);
    } catch (e) {
      toast((e as Error).message, 'err');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={existing ? 'Edit client' : 'New client'}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={submit} disabled={saving}>
            {saving ? 'Saving…' : existing ? 'Save changes' : 'Add client'}
          </button>
        </>
      }
    >
      <div className="field">
        <label>Name *</label>
        <input
          value={form.name}
          autoFocus
          onChange={(e) => set('name', e.target.value)}
          placeholder="e.g. Maya & Jordan Ellison"
        />
      </div>
      <div className="field-row">
        <div className="field">
          <label>Email</label>
          <input value={form.email} onChange={(e) => set('email', e.target.value)} />
        </div>
        <div className="field">
          <label>Phone</label>
          <input value={form.phone} onChange={(e) => set('phone', e.target.value)} />
        </div>
      </div>
      <div className="field-row">
        <div className="field">
          <label>Company / Org</label>
          <input value={form.company} onChange={(e) => set('company', e.target.value)} />
        </div>
        <div className="field">
          <label>Type</label>
          <select value={form.type} onChange={(e) => set('type', e.target.value)}>
            {TYPES.map((t) => (
              <option key={t} value={t}>
                {t[0].toUpperCase() + t.slice(1)}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="field">
        <label>Notes</label>
        <textarea
          value={form.notes}
          onChange={(e) => set('notes', e.target.value)}
          placeholder="Preferences, referral source, dietary needs…"
        />
      </div>
    </Modal>
  );
}
