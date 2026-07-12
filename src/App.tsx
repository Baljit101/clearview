import { NavLink, Route, Routes } from 'react-router-dom';
import { ToastProvider } from './components/ui';
import { Dashboard } from './pages/Dashboard';
import { Clients } from './pages/Clients';
import { ClientDetail } from './pages/ClientDetail';
import { Pipeline } from './pages/Pipeline';
import { EventDetail } from './pages/EventDetail';
import { Tasks } from './pages/Tasks';

const NAV = [
  { to: '/', label: 'Dashboard', icon: '◫', end: true },
  { to: '/pipeline', label: 'Pipeline', icon: '⑃', end: false },
  { to: '/clients', label: 'Clients', icon: '☺', end: false },
  { to: '/tasks', label: 'Tasks', icon: '✓', end: false },
];

function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-logo">◮</div>
        <div>
          <div className="brand-name">Clearview</div>
          <div className="brand-tag">Event Vendor CRM</div>
        </div>
      </div>
      {NAV.map((n) => (
        <NavLink
          key={n.to}
          to={n.to}
          end={n.end}
          className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
        >
          <span className="ico">{n.icon}</span>
          {n.label}
        </NavLink>
      ))}
      <div className="sidebar-foot">
        Clearview keeps every inquiry, booking, and follow-up in one place — so no
        event slips through the cracks.
      </div>
    </aside>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <div className="app">
        <Sidebar />
        <main className="main">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/pipeline" element={<Pipeline />} />
            <Route path="/clients" element={<Clients />} />
            <Route path="/clients/:id" element={<ClientDetail />} />
            <Route path="/events/:id" element={<EventDetail />} />
            <Route path="/tasks" element={<Tasks />} />
          </Routes>
        </main>
      </div>
    </ToastProvider>
  );
}
