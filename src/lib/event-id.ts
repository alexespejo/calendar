import { createHash } from "node:crypto";

/** Stable id for FullCalendar, Firestore override docs, and hidden-event lists (multi-calendar safe). */
export function stableEventId(calendarId: string, googleEventId: string): string {
  return createHash("sha256")
    .update(`${calendarId}\0${googleEventId}`, "utf8")
    .digest("hex");
}
