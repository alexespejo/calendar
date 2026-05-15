"use client";

import FullCalendar from "@fullcalendar/react";
import timeGridPlugin from "@fullcalendar/timegrid";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";
import type {
  EventClickArg,
  DatesSetArg,
  EventContentArg,
  EventMountArg,
} from "@fullcalendar/core";
import { useRef, useState, useCallback, useEffect } from "react";
import { useSession } from "next-auth/react";
import { CalendarToolbar } from "./CalendarToolbar";
import { EventPopover, type EventInfo } from "./EventPopover";
import type { VisibleEvent } from "@/types/calendar";
import { Button } from "@/components/ui/button";
import {
  loadCalendarViewState,
  saveCalendarViewState,
  type CalendarView,
} from "@/lib/calendar-view-persistence";

async function patchHiddenEvents(body: { add?: string[]; remove?: string[] }) {
  const res = await fetch("/api/admin/events", {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || res.statusText);
  }
  return res.json() as Promise<{ ok: boolean }>;
}

export function PublicCalendar() {
  const { data: session, status } = useSession();
  const isAdmin = status === "authenticated" && !!session?.user;

  const calendarRef = useRef<FullCalendar>(null);
  const [boot, setBoot] = useState<{ view: CalendarView; date?: string } | null>(null);
  const eventCache = useRef<Map<string, VisibleEvent[]>>(new Map());
  const [view, setView] = useState<CalendarView>("timeGridWeek");
  const [title, setTitle] = useState("");
  const [selectedEvent, setSelectedEvent] = useState<EventInfo | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [viewRange, setViewRange] = useState<{ startStr: string; endStr: string } | null>(null);
  const [hiddenInRange, setHiddenInRange] = useState<VisibleEvent[]>([]);
  const [hiddenPanelOpen, setHiddenPanelOpen] = useState(false);

  const loadHiddenInRange = useCallback(async () => {
    if (!isAdmin || !viewRange) return;
    try {
      const params = new URLSearchParams({
        timeMin: viewRange.startStr,
        timeMax: viewRange.endStr,
      });
      const res = await fetch(`/api/admin/events?${params}`, { credentials: "include" });
      if (!res.ok) return;
      const data = await res.json();
      setHiddenInRange(data.hiddenInRange ?? []);
    } catch {
      setHiddenInRange([]);
    }
  }, [isAdmin, viewRange]);

  useEffect(() => {
    void loadHiddenInRange();
  }, [loadHiddenInRange]);

  useEffect(() => {
    if (isAdmin && hiddenInRange.length === 0) setHiddenPanelOpen(false);
  }, [isAdmin, hiddenInRange.length]);

  useEffect(() => {
    const saved = loadCalendarViewState();
    if (saved) {
      setBoot({ view: saved.view, date: saved.date });
      setView(saved.view);
    } else {
      setBoot({ view: "timeGridWeek" });
    }
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedIds([]);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isAdmin]);

  const refreshAfterVisibilityChange = useCallback(() => {
    eventCache.current.clear();
    calendarRef.current?.getApi().refetchEvents();
    void loadHiddenInRange();
  }, [loadHiddenInRange]);

  const hideByIds = useCallback(
    async (ids: string[]) => {
      if (!ids.length) return;
      await patchHiddenEvents({ add: ids });
      setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
      refreshAfterVisibilityChange();
    },
    [refreshAfterVisibilityChange]
  );

  const showByIds = useCallback(
    async (ids: string[]) => {
      if (!ids.length) return;
      await patchHiddenEvents({ remove: [...new Set(ids)] });
      refreshAfterVisibilityChange();
    },
    [refreshAfterVisibilityChange]
  );

  const fetchEvents = useCallback(
    async (info: { startStr: string; endStr: string }) => {
      const key = `${info.startStr}|${info.endStr}`;
      const cached = eventCache.current.get(key);
      if (cached) return cached;
      const res = await fetch(
        `/api/events?timeMin=${encodeURIComponent(info.startStr)}&timeMax=${encodeURIComponent(info.endStr)}`
      );
      if (!res.ok) return [];
      const data = (await res.json()) as VisibleEvent[];
      eventCache.current.set(key, data);
      return data;
    },
    []
  );

  const handleViewChange = (newView: CalendarView) => {
    setView(newView);
    calendarRef.current?.getApi().changeView(newView);
  };

  const handleDatesSet = (arg: DatesSetArg) => {
    setTitle(calendarRef.current?.getApi().view.title ?? "");
    setViewRange({ startStr: arg.startStr, endStr: arg.endStr });
    const currentView = arg.view.type as CalendarView;
    if (currentView !== view) setView(currentView);

    const currentDate = calendarRef.current?.getApi().getDate();
    if (currentDate) {
      saveCalendarViewState({
        view: currentView,
        date: currentDate.toISOString(),
      });
    }
  };

  const handleEventClick = (info: EventClickArg) => {
    const id = info.event.id;
    if (isAdmin && (info.jsEvent.metaKey || info.jsEvent.ctrlKey)) {
      info.jsEvent.preventDefault();
      setSelectedIds((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      );
      return;
    }

    setSelectedEvent({
      id,
      title: info.event.title,
      start: info.event.startStr,
      end: info.event.endStr,
      allDay: info.event.allDay,
      description: info.event.extendedProps.description as string | undefined,
      location: info.event.extendedProps.location as string | undefined,
      calendarId: info.event.extendedProps.calendarId as string | undefined,
      googleEventId: info.event.extendedProps.googleEventId as string | undefined,
      hasOverride: info.event.extendedProps.hasOverride as boolean | undefined,
    });
  };

  const eventClassNames = useCallback(
    (arg: EventContentArg) => {
      if (selectedIds.includes(arg.event.id)) return ["fc-event-selected"];
      return [];
    },
    [selectedIds]
  );

  const handleEventDidMount = useCallback((info: EventMountArg) => {
    const color = info.event.extendedProps.calendarColor as string | undefined;
    const el = info.el as HTMLElement;
    if (color) {
      el.style.borderLeftWidth = "4px";
      el.style.borderLeftStyle = "solid";
      el.style.borderLeftColor = color;
      el.style.borderTopWidth = "0";
      el.style.borderRightWidth = "0";
      el.style.borderBottomWidth = "0";
    }
  }, []);

  return (
    <div className="relative">
      <CalendarToolbar
        title={title}
        view={view}
        onViewChange={handleViewChange}
        onPrev={() => calendarRef.current?.getApi().prev()}
        onNext={() => calendarRef.current?.getApi().next()}
        onToday={() => calendarRef.current?.getApi().today()}
        isAdmin={isAdmin}
        selectedCount={selectedIds.length}
        hiddenInViewCount={hiddenInRange.length}
        hiddenPanelOpen={hiddenPanelOpen}
        onClearSelection={() => setSelectedIds([])}
        onHideSelected={() => void hideByIds(selectedIds)}
        onToggleHiddenPanel={() => setHiddenPanelOpen((o) => !o)}
      />

      {isAdmin && hiddenPanelOpen && hiddenInRange.length > 0 && (
        <div className="mb-3 rounded-lg border border-[#dadce0] bg-white p-3 text-sm shadow-sm">
          <p className="text-[#5f6368] font-medium mb-2">Hidden in this period</p>
          <ul className="space-y-2 max-h-40 overflow-y-auto">
            {hiddenInRange.map((ev) => (
              <li
                key={ev.id}
                className="flex items-center justify-between gap-2 rounded-md bg-[#f8f9fa] px-2 py-1.5 border border-[#e8eaed]"
              >
                <span className="text-[#3c4043] truncate" title={ev.title}>
                  {ev.title}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  className="rounded-full border-[#dadce0]"
                  onClick={() => {
                    const gid = ev.extendedProps.googleEventId;
                    void showByIds(gid ? [ev.id, gid] : [ev.id]);
                  }}
                >
                  Show
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="rounded-lg border border-[#dadce0] bg-white overflow-hidden shadow-sm">
        {boot ? (
          <FullCalendar
            ref={calendarRef}
            plugins={[timeGridPlugin, dayGridPlugin, interactionPlugin]}
            initialView={boot.view}
            initialDate={boot.date}
            headerToolbar={false}
            allDaySlot={true}
            nowIndicator={true}
            events={fetchEvents}
            datesSet={handleDatesSet}
            eventClick={handleEventClick}
            eventClassNames={eventClassNames}
            eventDidMount={handleEventDidMount}
            height="auto"
            selectable={false}
            editable={false}
            eventDisplay="block"
            slotMinTime="06:00:00"
            slotMaxTime="23:00:00"
            expandRows={true}
            stickyHeaderDates={true}
          />
        ) : null}
      </div>

      {selectedEvent && (
        <EventPopover
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          isAdmin={isAdmin}
          onHideFromSchedule={isAdmin ? (id) => hideByIds([id]) : undefined}
          onSaved={() => {
            eventCache.current.clear();
            calendarRef.current?.getApi().refetchEvents();
            void loadHiddenInRange();
          }}
        />
      )}
    </div>
  );
}
