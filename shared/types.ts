// Domain types shared between the Clearview server and client.

export type ClientType = 'individual' | 'corporate' | 'nonprofit';

export interface Client {
  id: number;
  name: string;
  email: string;
  phone: string;
  company: string;
  type: ClientType;
  notes: string;
  created_at: string;
}

// An Event is a booking / opportunity that moves through the sales pipeline.
export const EVENT_STAGES = [
  'inquiry',
  'proposal',
  'booked',
  'completed',
  'lost',
] as const;
export type EventStage = (typeof EVENT_STAGES)[number];

export const EVENT_TYPES = [
  'wedding',
  'corporate',
  'birthday',
  'gala',
  'conference',
  'private party',
  'other',
] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export const SERVICE_TYPES = [
  'catering',
  'photography',
  'videography',
  'dj / music',
  'florals',
  'venue',
  'planning',
  'rentals',
  'other',
] as const;
export type ServiceType = (typeof SERVICE_TYPES)[number];

export interface EventBooking {
  id: number;
  client_id: number;
  title: string;
  event_type: EventType;
  service_type: ServiceType;
  event_date: string | null; // ISO date (YYYY-MM-DD)
  venue: string;
  headcount: number | null;
  value: number; // quote / contract value in dollars
  stage: EventStage;
  notes: string;
  created_at: string;
}

export interface EventWithClient extends EventBooking {
  client_name: string;
}

export type TaskPriority = 'low' | 'medium' | 'high';

export interface Task {
  id: number;
  title: string;
  due_date: string | null;
  done: 0 | 1;
  priority: TaskPriority;
  event_id: number | null;
  created_at: string;
}

export interface TaskWithContext extends Task {
  event_title: string | null;
  client_name: string | null;
}

export const ACTIVITY_TYPES = [
  'note',
  'call',
  'email',
  'meeting',
  'site visit',
  'quote sent',
] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number];

export interface Activity {
  id: number;
  client_id: number;
  event_id: number | null;
  type: ActivityType;
  body: string;
  created_at: string;
}

export interface DashboardStats {
  totalClients: number;
  activePipelineValue: number;
  bookedValue: number;
  upcomingEvents: EventWithClient[];
  openTasks: number;
  overdueTasks: number;
  stageCounts: Record<EventStage, number>;
  recentActivity: (Activity & { client_name: string })[];
}
