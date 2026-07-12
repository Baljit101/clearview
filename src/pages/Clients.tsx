import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import type { Client } from '../../shared/types';
import { EmptyState, Spinner } from '../components/ui';
import { ClientForm } from '../components/ClientForm';
import { initials } from '../lib/format';

const TYPE_LABEL: Record<string, string> = {
  individual: 'Individual',
  corporate: 'Corporate',
  nonprofit: 'Nonprofit',
};

export function Clients() {
  const nav = useNavigate();
  const [clients, setClients] = useState<Client[] | null>(null);
  const [q, setQ] = useState('');
  const [showForm, setShowForm] = useState(false);

  const load = () => api.listClients().then(setClients).catch(() => setClients([]));
  useEffect(() => {
    load();
  }, []);

  const filtered = (clients ?? []).filter((c) => {
    const s = q.toLowerCase();
    return (
      !s ||
      c.name.toLowerCase().includes(s) ||
      c.email.toLowerCase().includes(s) ||
      c.company.toLowerCase().includes(s)
    );
  });

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Clients</h1>
          <div className="sub">{clients?.length ?? 0} contacts in your book.</div>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>
          ＋ New client
        </button>
      </div>

      <div className="toolbar">
        <div className="search">
          <span className="search-ico">⌕</span>
          <input
            placeholder="Search by name, email, or company…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      </div>

      <div className="card">
        {clients === null ? (
          <Spinner />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="☺"
            title={q ? 'No matching clients' : 'No clients yet'}
            hint={q ? 'Try a different search.' : 'Add your first client to get started.'}
          />
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Type</th>
                <th>Email</th>
                <th>Phone</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.id} className="row-link" onClick={() => nav(`/clients/${c.id}`)}>
                  <td>
                    <div className="client-cell">
                      <div className="avatar">{initials(c.name)}</div>
                      <div>
                        <div style={{ fontWeight: 600 }}>{c.name}</div>
                        {c.company && <div className="t-meta">{c.company}</div>}
                      </div>
                    </div>
                  </td>
                  <td className="muted">{TYPE_LABEL[c.type] ?? c.type}</td>
                  <td className="muted">{c.email || '—'}</td>
                  <td className="muted">{c.phone || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showForm && (
        <ClientForm
          onClose={() => setShowForm(false)}
          onSaved={(c) => {
            setShowForm(false);
            nav(`/clients/${c.id}`);
          }}
        />
      )}
    </>
  );
}
