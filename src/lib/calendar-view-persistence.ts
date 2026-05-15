export type CalendarView = "timeGridWeek" | "dayGridMonth";

export type CalendarViewState = {
  view: CalendarView;
  date: string;
};

const STORAGE_KEY = "calendar-app:view-state";

function isCalendarView(value: unknown): value is CalendarView {
  return value === "timeGridWeek" || value === "dayGridMonth";
}

function isCalendarViewState(value: unknown): value is CalendarViewState {
  if (!value || typeof value !== "object") return false;
  const { view, date } = value as CalendarViewState;
  return isCalendarView(view) && typeof date === "string" && !Number.isNaN(Date.parse(date));
}

export function loadCalendarViewState(): CalendarViewState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isCalendarViewState(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveCalendarViewState(state: CalendarViewState): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors and private browsing restrictions.
  }
}
