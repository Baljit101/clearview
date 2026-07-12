import type {
  Activity,
  Client,
  DashboardStats,
  EventBooking,
  EventWithClient,
  Task,
  TaskWithContext,
} from '../shared/types';

const BASE = '/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(BASE + path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.error) message = body.error;
    } catch {
      /* ignore */
    }
    throw new Error(message);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export type ClientDetail = Client & {
  events: EventBooking[];
  activities: Activity[];
};

export type EventDetail = EventWithClient & {
  tasks: Task[];
  activities: Activity[];
};

export const api = {
  dashboard: () => request<DashboardStats>('/dashboard'),

  listClients: (q = '') => request<Client[]>(`/clients${q ? `?q=${encodeURIComponent(q)}` : ''}`),
  getClient: (id: number) => request<ClientDetail>(`/clients/${id}`),
  createClient: (data: Partial<Client>) =>
    request<Client>('/clients', { method: 'POST', body: JSON.stringify(data) }),
  updateClient: (id: number, data: Partial<Client>) =>
    request<Client>(`/clients/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteClient: (id: number) => request<void>(`/clients/${id}`, { method: 'DELETE' }),

  listEvents: (stage = '') =>
    request<EventWithClient[]>(`/events${stage ? `?stage=${stage}` : ''}`),
  getEvent: (id: number) => request<EventDetail>(`/events/${id}`),
  createEvent: (data: Partial<EventBooking>) =>
    request<EventWithClient>('/events', { method: 'POST', body: JSON.stringify(data) }),
  updateEvent: (id: number, data: Partial<EventBooking>) =>
    request<EventWithClient>(`/events/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  updateEventStage: (id: number, stage: string) =>
    request<EventWithClient>(`/events/${id}/stage`, {
      method: 'PATCH',
      body: JSON.stringify({ stage }),
    }),
  deleteEvent: (id: number) => request<void>(`/events/${id}`, { method: 'DELETE' }),

  listTasks: (filter = '') =>
    request<TaskWithContext[]>(`/tasks${filter ? `?filter=${filter}` : ''}`),
  createTask: (data: Partial<Task>) =>
    request<TaskWithContext>('/tasks', { method: 'POST', body: JSON.stringify(data) }),
  updateTask: (id: number, data: Partial<Omit<Task, 'done'>> & { done?: boolean | 0 | 1 }) =>
    request<TaskWithContext>(`/tasks/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteTask: (id: number) => request<void>(`/tasks/${id}`, { method: 'DELETE' }),

  createActivity: (data: Partial<Activity>) =>
    request<Activity>('/activities', { method: 'POST', body: JSON.stringify(data) }),
  deleteActivity: (id: number) => request<void>(`/activities/${id}`, { method: 'DELETE' }),
};
