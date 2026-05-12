import type { VisibleEvent } from "@/types/calendar";

/** Supports stable composite ids and legacy Google-only hidden ids. */
export function isEventHidden(e: VisibleEvent, hiddenSet: Set<string>): boolean {
  if (hiddenSet.has(e.id)) return true;
  const gid = e.extendedProps.googleEventId;
  if (gid && hiddenSet.has(gid)) return true;
  return false;
}
