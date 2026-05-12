"use client";

import { useEffect, useState } from "react";
import { Switch } from "@/components/ui/switch";
import type { CalendarSetting } from "@/types/calendar";

export function CalendarList() {
  const [calendars, setCalendars] = useState<CalendarSetting[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/calendars")
      .then((r) => r.json())
      .then((data) => {
        setCalendars(data);
        setLoading(false);
      })
      .catch(() => {
        setError("Failed to load calendars.");
        setLoading(false);
      });
  }, []);

  const toggle = async (calId: string) => {
    const updated = calendars.map((c) =>
      c.id === calId ? { ...c, visible: !c.visible } : c
    );
    setCalendars(updated);

    setSaving(true);
    try {
      await fetch("/api/admin/calendars", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          visibleIds: updated.filter((c) => c.visible).map((c) => c.id),
        }),
      });
    } catch {
      setError("Failed to save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-3">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-16 rounded-lg bg-gray-100 animate-pulse" />
        ))}
      </div>
    );
  }

  if (error) {
    return <p className="text-sm text-red-500">{error}</p>;
  }

  return (
    <div className="space-y-2">
      {saving && (
        <p className="text-xs text-blue-600 mb-2">Saving changes...</p>
      )}
      {calendars.length === 0 && (
        <p className="text-sm text-gray-500">No calendars found. Make sure you have signed in.</p>
      )}
      {calendars.map((cal) => (
        <div
          key={cal.id}
          className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white px-4 py-3 shadow-sm"
        >
          <span
            className="h-3 w-3 rounded-full shrink-0"
            style={{ backgroundColor: cal.backgroundColor }}
          />
          <span className="flex-1 text-sm text-gray-800 font-medium truncate">
            {cal.summary}
            {cal.primary && (
              <span className="ml-2 text-xs text-gray-400 font-normal">(primary)</span>
            )}
          </span>
          <Switch
            checked={cal.visible}
            onCheckedChange={() => toggle(cal.id)}
            aria-label={`Toggle ${cal.summary}`}
          />
        </div>
      ))}
    </div>
  );
}
