export interface VisibleEvent {
  id: string;
  title: string;
  start: string;
  end: string;
  allDay: boolean;
  backgroundColor?: string;
  extendedProps: {
    description?: string;
    location?: string;
    calendarId?: string;
    googleEventId?: string;
    calendarColor?: string;
    hasOverride?: boolean;
  };
}

export interface CalendarSetting {
  id: string;
  summary: string;
  backgroundColor: string;
  visible: boolean;
  primary?: boolean;
}
