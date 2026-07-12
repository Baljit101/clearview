import { db } from './db.ts';

// Reset tables so re-seeding is idempotent.
db.exec('DELETE FROM activities; DELETE FROM tasks; DELETE FROM events; DELETE FROM clients;');
db.exec("DELETE FROM sqlite_sequence WHERE name IN ('activities','tasks','events','clients');");

const iso = (offsetDays: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
};

const insertClient = db.prepare(
  `INSERT INTO clients (name, email, phone, company, type, notes)
   VALUES (@name, @email, @phone, @company, @type, @notes)`,
);
const insertEvent = db.prepare(
  `INSERT INTO events (client_id, title, event_type, service_type, event_date, venue, headcount, value, stage, notes)
   VALUES (@client_id, @title, @event_type, @service_type, @event_date, @venue, @headcount, @value, @stage, @notes)`,
);
const insertTask = db.prepare(
  `INSERT INTO tasks (title, due_date, priority, event_id, done) VALUES (@title, @due_date, @priority, @event_id, @done)`,
);
const insertActivity = db.prepare(
  `INSERT INTO activities (client_id, event_id, type, body) VALUES (@client_id, @event_id, @type, @body)`,
);

const clients = [
  { name: 'Maya & Jordan Ellison', email: 'maya.ellison@gmail.com', phone: '(415) 555-0182', company: '', type: 'individual', notes: 'Referred by The Grand Oak venue. Prefers text over calls.' },
  { name: 'Priya Nair', email: 'priya@northstartech.io', phone: '(408) 555-0143', company: 'Northstar Tech', type: 'corporate', notes: 'Runs quarterly all-hands + annual holiday party.' },
  { name: 'The Okafor Family', email: 'chidi.okafor@outlook.com', phone: '(510) 555-0110', company: '', type: 'individual', notes: 'Milestone 50th birthday. Budget-conscious.' },
  { name: 'Sofia Restrepo', email: 'sofia@brightpathfoundation.org', phone: '(628) 555-0176', company: 'Brightpath Foundation', type: 'nonprofit', notes: 'Annual fundraising gala. Needs itemized invoice for board.' },
  { name: 'Daniel Kim', email: 'dan.kim@gmail.com', phone: '(650) 555-0199', company: '', type: 'individual', notes: 'Engagement party then wedding — two-event client.' },
];

const clientIds = clients.map((c) => Number(insertClient.run(c).lastInsertRowid));

const events = [
  { client_id: clientIds[0], title: 'Ellison Wedding Reception', event_type: 'wedding', service_type: 'catering', event_date: iso(74), venue: 'The Grand Oak, Napa', headcount: 140, value: 18500, stage: 'booked', notes: 'Plated dinner, 3 courses. Vegan + GF options for 12.' },
  { client_id: clientIds[1], title: 'Northstar Holiday Party', event_type: 'corporate', service_type: 'catering', event_date: iso(41), venue: 'SF Design Center', headcount: 220, value: 27000, stage: 'proposal', notes: 'Sent proposal 6/28. Awaiting VP sign-off.' },
  { client_id: clientIds[1], title: 'Northstar Q3 All-Hands Lunch', event_type: 'corporate', service_type: 'catering', event_date: iso(12), venue: 'Northstar HQ', headcount: 90, value: 4200, stage: 'booked', notes: 'Buffet, dietary tags required on labels.' },
  { client_id: clientIds[2], title: "Chidi's 50th Birthday", event_type: 'birthday', service_type: 'catering', event_date: iso(28), venue: 'Private residence, Oakland', headcount: 60, value: 5600, stage: 'inquiry', notes: 'First call done. Wants a taco + grill station concept.' },
  { client_id: clientIds[3], title: 'Brightpath Fundraising Gala', event_type: 'gala', service_type: 'catering', event_date: iso(96), venue: 'City Club, SF', headcount: 300, value: 42000, stage: 'proposal', notes: 'Passed apps + plated main. Wine pairing add-on discussed.' },
  { client_id: clientIds[4], title: 'Kim Engagement Party', event_type: 'private party', service_type: 'catering', event_date: iso(-20), venue: 'Backyard, Palo Alto', headcount: 45, value: 3800, stage: 'completed', notes: 'Went great — client thrilled. Follow up re: wedding.' },
  { client_id: clientIds[4], title: 'Kim Wedding (tentative)', event_type: 'wedding', service_type: 'catering', event_date: iso(210), venue: 'TBD', headcount: 160, value: 22000, stage: 'inquiry', notes: 'Loved the engagement party. Date not locked.' },
];

const eventIds = events.map((e) => Number(insertEvent.run(e).lastInsertRowid));

const tasks = [
  { title: 'Send final menu tasting invite', due_date: iso(-2), priority: 'high', event_id: eventIds[0], done: 0 },
  { title: 'Follow up on Northstar proposal', due_date: iso(1), priority: 'high', event_id: eventIds[1], done: 0 },
  { title: 'Confirm rental order for all-hands', due_date: iso(4), priority: 'medium', event_id: eventIds[2], done: 0 },
  { title: 'Draft taco/grill station quote', due_date: iso(3), priority: 'medium', event_id: eventIds[3], done: 0 },
  { title: 'Book wine pairing sommelier', due_date: iso(20), priority: 'low', event_id: eventIds[4], done: 0 },
  { title: 'Send thank-you + wedding info packet', due_date: iso(-1), priority: 'medium', event_id: eventIds[5], done: 0 },
  { title: 'Collect deposit for Ellison wedding', due_date: iso(-10), priority: 'high', event_id: eventIds[0], done: 1 },
];

for (const t of tasks) insertTask.run(t);

const activities = [
  { client_id: clientIds[0], event_id: eventIds[0], type: 'meeting', body: 'Walkthrough at The Grand Oak. Confirmed kitchen access + timeline.' },
  { client_id: clientIds[0], event_id: eventIds[0], type: 'quote sent', body: 'Sent contract for $18,500. Signed and 50% deposit received.' },
  { client_id: clientIds[1], event_id: eventIds[1], type: 'email', body: 'Emailed holiday party proposal with two menu tiers.' },
  { client_id: clientIds[2], event_id: eventIds[3], type: 'call', body: '20-min intro call. Guest count ~60, casual vibe, outdoor.' },
  { client_id: clientIds[3], event_id: eventIds[4], type: 'meeting', body: 'Menu planning with gala committee. Discussed wine pairings.' },
  { client_id: clientIds[4], event_id: eventIds[5], type: 'note', body: 'Engagement party feedback: 5 stars. Strong wedding lead.' },
];

for (const a of activities) insertActivity.run(a);

console.log(`Seeded ${clients.length} clients, ${events.length} events, ${tasks.length} tasks, ${activities.length} activities.`);
