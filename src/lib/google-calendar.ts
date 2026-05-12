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

export async function getPublicEvents(
  timeMin: string,
  timeMax: string
): Promise<VisibleEvent[]> {
  const refreshToken = await getAdminToken();
  if (!refreshToken) return [];

  const oauth2Client = createOAuthClient();
  oauth2Client.setCredentials({ refresh_token: refreshToken });

  const calendar = google.calendar({ version: "v3", auth: oauth2Client });
  const visibleCalendarIds = await getVisibleCalendarIds();

  const colorByCalendarId = new Map<string, string>();
  try {
    const listRes = await calendar.calendarList.list();
    for (const item of listRes.data.items ?? []) {
      if (item.id && item.backgroundColor) {
        colorByCalendarId.set(item.id, item.backgroundColor);
      }
    }
  } catch {
    // continue without colors
  }

  const allEvents: VisibleEvent[] = [];

  for (const calendarId of visibleCalendarIds) {
    try {
      const response = await calendar.events.list({
        calendarId,
        timeMin,
        timeMax,
        singleEvents: true,
        orderBy: "startTime",
        maxResults: 250,
      });

      const calColor = colorByCalendarId.get(calendarId) ?? "#7986cb";
      const items = response.data.items ?? [];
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
    } catch {
      // Skip calendars that error (e.g. permission revoked)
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
