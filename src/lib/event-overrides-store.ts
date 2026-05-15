import { getFirebaseAdmin } from "./firebase-admin";
import { stableEventId } from "./event-id";
import type { VisibleEvent } from "@/types/calendar";

const COLLECTION = "eventOverrides";

export interface EventOverridePayload {
  title: string;
  description: string;
}

interface EventOverrideDoc extends EventOverridePayload {
  calendarId: string;
  googleEventId: string;
}

const BATCH = 100;

export async function getOverridesByStableEventIds(
  stableIds: string[]
): Promise<Map<string, EventOverridePayload>> {
  const out = new Map<string, EventOverridePayload>();
  if (!stableIds.length) return out;

  const db = getFirebaseAdmin();
  const unique = [...new Set(stableIds)];

  const chunks: string[][] = [];
  for (let i = 0; i < unique.length; i += BATCH) chunks.push(unique.slice(i, i + BATCH));

  const allSnaps = await Promise.all(
    chunks.map((chunk) => db.getAll(...chunk.map((id) => db.collection(COLLECTION).doc(id))))
  );

  for (const snaps of allSnaps) {
    for (const snap of snaps) {
      if (!snap.exists) continue;
      const d = snap.data() as EventOverrideDoc;
      if (typeof d.title === "string" && typeof d.description === "string") {
        out.set(snap.id, { title: d.title, description: d.description });
      }
    }
  }
  return out;
}

export async function upsertEventOverride(input: {
  calendarId: string;
  googleEventId: string;
  title: string;
  description: string;
}): Promise<string> {
  const id = stableEventId(input.calendarId, input.googleEventId);
  const db = getFirebaseAdmin();
  await db
    .collection(COLLECTION)
    .doc(id)
    .set(
      {
        calendarId: input.calendarId,
        googleEventId: input.googleEventId,
        title: input.title,
        description: input.description,
        updatedAt: new Date(),
      },
      { merge: true }
    );
  return id;
}

export async function deleteEventOverride(
  calendarId: string,
  googleEventId: string
): Promise<void> {
  const id = stableEventId(calendarId, googleEventId);
  const db = getFirebaseAdmin();
  await db.collection(COLLECTION).doc(id).delete();
}

export function mergeOverridesIntoEvents(
  events: VisibleEvent[],
  overrides: Map<string, EventOverridePayload>
): VisibleEvent[] {
  return events.map((ev) => {
    const o = overrides.get(ev.id);
    if (!o) return ev;
    return {
      ...ev,
      title: o.title,
      extendedProps: {
        ...ev.extendedProps,
        description: o.description,
        hasOverride: true,
      },
    };
  });
}
