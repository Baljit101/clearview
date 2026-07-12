import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { EventStage, TaskPriority } from '../../shared/types';

// -------------------------------------------------------------- Toasts ---
type Toast = { id: number; message: string; kind: 'ok' | 'err' };
const ToastCtx = createContext<(message: string, kind?: 'ok' | 'err') => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const notify = useCallback((message: string, kind: 'ok' | 'err' = 'ok') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2800);
  }, []);
  return (
    <ToastCtx.Provider value={notify}>
      {children}
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.kind === 'err' ? 'err' : ''}`}>
          {t.message}
        </div>
      ))}
    </ToastCtx.Provider>
  );
}

// --------------------------------------------------------------- Modal ---
export function Modal({
  title,
  onClose,
  children,
  footer,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

// -------------------------------------------------------------- Badges ---
const STAGE_LABEL: Record<EventStage, string> = {
  inquiry: 'Inquiry',
  proposal: 'Proposal',
  booked: 'Booked',
  completed: 'Completed',
  lost: 'Lost',
};

export function StageBadge({ stage }: { stage: EventStage }) {
  return (
    <span className={`badge stage-${stage}`}>
      <span className="badge-dot" />
      {STAGE_LABEL[stage] ?? stage}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  return <span className={`badge prio-${priority}`}>{priority}</span>;
}

// ------------------------------------------------------------- Spinner ---
export function Spinner() {
  return <div className="spinner" />;
}

export function EmptyState({ icon, title, hint }: { icon: string; title: string; hint?: string }) {
  return (
    <div className="empty">
      <div className="big">{icon}</div>
      <div style={{ fontWeight: 600, color: 'var(--text)' }}>{title}</div>
      {hint && <div style={{ marginTop: 4 }}>{hint}</div>}
    </div>
  );
}
