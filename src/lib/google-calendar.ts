import { google } from "googleapis";
import { getAdminToken } from "./token-store";
import { getVisibleCalendarIds } from "./settings-store";
import { stableEventId } from "./event-id";
import type { VisibleEvent } from "@/types/calendar";

function createOAuthClient() {
  return new google.auth.OAuth2(
    process.env.AUTH_GOOGLE_ID,
    process.env.AUTH_GOOGLE_SECRET,
    `${process.env.AUTH_URL}/api/auth/callback/google`
  );
}

function hexToRgba(hex: string, alpha: number): string {
  const raw = hex.replace(/^#/, "").trim();
  if (!/^[a-fA-F0-9]{6}$/.test(raw)) {
    return `rgba(60, 64, 67, ${alpha})`;
  }
  const r = parseInt(raw.slice(0, 2), 16);
  const g = parseInt(raw.slice(2, 4), 16);
  const b = parseInt(raw.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

// Cache calendar colors for 10 minutes — they almost never change mid-session.
let colorCache: { map: Map<string, string>; expiresAt: number } | null = null;

async function getCalendarColors(
  calendar: ReturnType<typeof google.calendar>
): Promise<Map<string, string>> {
  const now = Date.now();
  if (colorCache && colorCache.expiresAt > now) return colorCache.map;
  try {
    const listRes = await calendar.calendarList.list();
    const map = new Map<string, string>();
    for (const item of listRes.data.items ?? []) {
      if (item.id && item.backgroundColor) map.set(item.id, item.backgroundColor);
    }
    colorCache = { map, expiresAt: now + 10 * 60 * 1000 };
    return map;
  } catch {
    return colorCache?.map ?? new Map();
  }
}

export async function getPublicEvents(
  timeMin: string,
  timeMax: string
): Promise<VisibleEvent[]> {
  // Fetch token and calendar IDs in parallel — both are Firestore reads.
  const [refreshToken, visibleCalendarIds] = await Promise.all([
    getAdminToken(),
    getVisibleCalendarIds(),
  ]);
  if (!refreshToken) return [];

  const oauth2Client = createOAuthClient();
  oauth2Client.setCredentials({ refresh_token: refreshToken });
  const calendar = google.calendar({ version: "v3", auth: oauth2Client });

  type EventItem = { id?: string | null; summary?: string | null; start?: { dateTime?: string | null; date?: string | null } | null; end?: { dateTime?: string | null; date?: string | null } | null; description?: string | null; location?: string | null };
  type CalendarResult = { calendarId: string; items: EventItem[] };

  // Fetch colors and all calendars' events in parallel.
  const [colorByCalendarId, eventsPerCalendar] = await Promise.all([
    getCalendarColors(calendar),
    Promise.all(
      visibleCalendarIds.map((calendarId): Promise<CalendarResult> =>
        calendar.events
          .list({ calendarId, timeMin, timeMax, singleEvents: true, orderBy: "startTime", maxResults: 250 })
          .then((res) => ({ calendarId, items: (res.data.items ?? []) as EventItem[] }))
          .catch(() => ({ calendarId, items: [] }))
      )
    ),
  ]);

  const allEvents: VisibleEvent[] = [];
  for (const { calendarId, items } of eventsPerCalendar) {
    const calColor = colorByCalendarId.get(calendarId) ?? "#7986cb";
    for (const e of items) {
      const googleEventId = e.id;
      if (!googleEventId) continue;
      allEvents.push({
        id: stableEventId(calendarId, googleEventId),
        title: e.summary ?? "Busy",
        start: (e.start?.dateTime ?? e.start?.date) as string,
        end: (e.end?.dateTime ?? e.end?.date) as string,
        allDay: !e.start?.dateTime,
        backgroundColor: hexToRgba(calColor, 0.16),
        extendedProps: {
          description: e.description ?? undefined,
          location: e.location ?? undefined,
          calendarId,
          googleEventId,
          calendarColor: calColor,
        },
      });
    }
  }

  return allEvents;
}

export async function getAdminCalendarList() {
  const refreshToken = await getAdminToken();
  if (!refreshToken) throw new Error("No admin token stored");

  const oauth2Client = createOAuthClient();
  oauth2Client.setCredentials({ refresh_token: refreshToken });

  const calendar = google.calendar({ version: "v3", auth: oauth2Client });
  const response = await calendar.calendarList.list();
  return response.data.items ?? [];
}
