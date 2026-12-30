import { getAccessToken } from './firebase';

const CALENDAR_API_BASE = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';

export interface CalendarEventItem {
  id: string;
  summary: string;
  description?: string;
  location?: string;
  htmlLink?: string;
  status?: string;
  start?: { dateTime?: string; date?: string; timeZone?: string };
  end?: { dateTime?: string; date?: string; timeZone?: string };
}

export class CalendarAuthError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'CalendarAuthError';
    this.status = status;
  }
}

function requireToken(): string {
  const token = getAccessToken();
  if (!token) {
    throw new CalendarAuthError(
      'Google Calendar access requires re-authenticating with Google to grant fresh calendar permission.',
      401,
    );
  }
  return token;
}

export async function listUpcomingInterviews(maxResults = 15): Promise<CalendarEventItem[]> {
  const token = requireToken();
  const timeMin = new Date().toISOString();
  const url = `${CALENDAR_API_BASE}?singleEvents=true&orderBy=startTime&timeMin=${encodeURIComponent(timeMin)}&maxResults=${maxResults}`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 401 || res.status === 403) {
    throw new CalendarAuthError('Google Calendar session expired or permission was denied. Please sign in again.', res.status);
  }
  if (!res.ok) {
    throw new Error(`Failed to fetch Google Calendar events (${res.status}).`);
  }
  const data = await res.json();
  return Array.isArray(data.items) ? data.items : [];
}

export async function createInterviewEvent(input: {
  summary: string;
  description: string;
  location?: string;
  startIso: string;
  durationMinutes: number;
  attendeeEmail?: string;
}): Promise<CalendarEventItem> {
  const token = requireToken();
  const startDate = new Date(input.startIso);
  const endDate = new Date(startDate.getTime() + input.durationMinutes * 60_000);

  const payload: Record<string, unknown> = {
    summary: input.summary,
    description: input.description,
    location: input.location || '',
    start: {
      dateTime: startDate.toISOString(),
      timeZone: 'Asia/Kolkata',
    },
    end: {
      dateTime: endDate.toISOString(),
      timeZone: 'Asia/Kolkata',
    },
    reminders: {
      useDefault: false,
      overrides: [
        { method: 'email', minutes: 60 },
        { method: 'popup', minutes: 15 },
      ],
    },
  };

  if (input.attendeeEmail) {
    payload.attendees = [{ email: input.attendeeEmail }];
  }

  const res = await fetch(CALENDAR_API_BASE, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  if (res.status === 401 || res.status === 403) {
    throw new CalendarAuthError('Google Calendar permission expired. Please reconnect your Google account.', res.status);
  }
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google Calendar event creation failed (${res.status}): ${errText}`);
  }
  return res.json();
}

export async function updateInterviewEvent(
  eventId: string,
  input: {
    summary?: string;
    description?: string;
    location?: string;
    startIso?: string;
    durationMinutes?: number;
  },
): Promise<CalendarEventItem> {
  const token = requireToken();
  const patch: Record<string, unknown> = {};
  if (input.summary) patch.summary = input.summary;
  if (input.description !== undefined) patch.description = input.description;
  if (input.location !== undefined) patch.location = input.location;
  if (input.startIso) {
    const startDate = new Date(input.startIso);
    const endDate = new Date(startDate.getTime() + (input.durationMinutes ?? 45) * 60_000);
    patch.start = { dateTime: startDate.toISOString(), timeZone: 'Asia/Kolkata' };
    patch.end = { dateTime: endDate.toISOString(), timeZone: 'Asia/Kolkata' };
  }
  const res = await fetch(`${CALENDAR_API_BASE}/${encodeURIComponent(eventId)}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(patch),
  });
  if (res.status === 401 || res.status === 403) {
    throw new CalendarAuthError('Google Calendar permission expired. Please reconnect.', res.status);
  }
  if (!res.ok) {
    throw new Error(`Failed to update calendar event (${res.status}).`);
  }
  return res.json();
}

export async function deleteInterviewEvent(eventId: string): Promise<void> {
  const token = requireToken();
  const res = await fetch(`${CALENDAR_API_BASE}/${encodeURIComponent(eventId)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 401 || res.status === 403) {
    throw new CalendarAuthError('Google Calendar permission expired. Please reconnect.', res.status);
  }
  if (!res.ok && res.status !== 404) {
    throw new Error(`Failed to cancel calendar event (${res.status}).`);
  }
}
