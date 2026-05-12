"use client";

import { X, MapPin, FileText, Clock, EyeOff, RotateCcw } from "lucide-react";
import { format, parseISO } from "date-fns";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";

export interface EventInfo {
  id: string;
  title: string;
  start: string;
  end: string;
  allDay: boolean;
  description?: string;
  location?: string;
  calendarId?: string;
  googleEventId?: string;
  hasOverride?: boolean;
}

interface EventPopoverProps {
  event: EventInfo;
  onClose: () => void;
  isAdmin?: boolean;
  onHideFromSchedule?: (eventId: string) => Promise<void>;
  onSaved?: () => void;
}

function formatEventTime(start: string, end: string, allDay: boolean): string {
  if (allDay) return "All day";
  try {
    const s = parseISO(start);
    const e = parseISO(end);
    return `${format(s, "EEE, MMM d · h:mm a")} – ${format(e, "h:mm a")}`;
  } catch {
    return "";
  }
}

export function EventPopover({
  event,
  onClose,
  isAdmin,
  onHideFromSchedule,
  onSaved,
}: EventPopoverProps) {
  const [hiding, setHiding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reverting, setReverting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState(event.title);
  const [draftDescription, setDraftDescription] = useState(event.description ?? "");

  const canEditPublic =
    isAdmin && !!event.calendarId && !!event.googleEventId;

  useEffect(() => {
    setDraftTitle(event.title);
    setDraftDescription(event.description ?? "");
    setError(null);
  }, [event.id, event.title, event.description]);

  const handleHide = async () => {
    if (!onHideFromSchedule) return;
    setHiding(true);
    try {
      await onHideFromSchedule(event.id);
      onClose();
    } finally {
      setHiding(false);
    }
  };

  const handleSaveOverride = async () => {
    if (!canEditPublic) return;
    const title = draftTitle.trim();
    if (!title) {
      setError("Title is required.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/event-overrides", {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          calendarId: event.calendarId,
          googleEventId: event.googleEventId,
          title,
          description: draftDescription,
        }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setError((j as { error?: string }).error ?? "Save failed");
        return;
      }
      onSaved?.();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleRevertOverride = async () => {
    if (!canEditPublic) return;
    setReverting(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        calendarId: event.calendarId!,
        googleEventId: event.googleEventId!,
      });
      const res = await fetch(`/api/admin/event-overrides?${params}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setError((j as { error?: string }).error ?? "Revert failed");
        return;
      }
      onSaved?.();
      onClose();
    } finally {
      setReverting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-white rounded-lg shadow-2xl border border-[#dadce0] w-full max-w-md p-5 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-[#5f6368] hover:text-[#3c4043] transition-colors rounded-full p-1 hover:bg-[#f1f3f4]"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>

        {!canEditPublic && (
          <h3 className="font-medium text-[#3c4043] text-lg pr-10 mb-3 leading-snug">{event.title}</h3>
        )}

        <div className="space-y-2 text-sm text-[#5f6368]">
          {canEditPublic && (
            <div className="mb-3 pr-8">
              <label className="block text-xs font-medium text-[#5f6368] mb-1" htmlFor="evt-title">
                Title (public)
              </label>
              <input
                id="evt-title"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                className="w-full rounded-md border border-[#dadce0] px-3 py-2 text-sm text-[#3c4043] outline-none focus:border-[#1a73e8] focus:ring-1 focus:ring-[#1a73e8]"
                maxLength={500}
              />
            </div>
          )}

          <div className="flex items-start gap-2">
            <Clock className="h-4 w-4 mt-0.5 text-[#70757a] shrink-0" />
            <span>{formatEventTime(event.start, event.end, event.allDay)}</span>
          </div>

          {event.location && (
            <div className="flex items-start gap-2">
              <MapPin className="h-4 w-4 mt-0.5 text-[#70757a] shrink-0" />
              <span className="text-[#3c4043]">{event.location}</span>
            </div>
          )}

          {canEditPublic ? (
            <div>
              <label className="block text-xs font-medium text-[#5f6368] mb-1" htmlFor="evt-desc">
                Description (public)
              </label>
              <textarea
                id="evt-desc"
                value={draftDescription}
                onChange={(e) => setDraftDescription(e.target.value)}
                rows={5}
                className="w-full rounded-md border border-[#dadce0] px-3 py-2 text-sm text-[#3c4043] outline-none focus:border-[#1a73e8] focus:ring-1 focus:ring-[#1a73e8] resize-y min-h-[100px]"
                maxLength={8000}
              />
            </div>
          ) : (
            event.description && (
              <div className="flex items-start gap-2">
                <FileText className="h-4 w-4 mt-0.5 text-[#70757a] shrink-0" />
                <span className="whitespace-pre-wrap text-[#3c4043]">{event.description}</span>
              </div>
            )
          )}
        </div>

        {error && (
          <p className="mt-3 text-sm text-red-600" role="alert">
            {error}
          </p>
        )}

        {canEditPublic && (
          <div className="mt-4 pt-4 border-t border-[#e8eaed] flex flex-col gap-2">
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                className="rounded-full bg-[#1a73e8] text-white hover:bg-[#1557b0]"
                onClick={handleSaveOverride}
                disabled={saving}
              >
                {saving ? "Saving…" : "Save public display"}
              </Button>
              {event.hasOverride && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-full border-[#dadce0]"
                  onClick={handleRevertOverride}
                  disabled={reverting}
                >
                  <RotateCcw className="h-4 w-4" />
                  {reverting ? "Reverting…" : "Use Google text"}
                </Button>
              )}
            </div>
            <p className="text-xs text-[#70757a]">
              Overrides apply only on this site. Google Calendar is unchanged.
            </p>
          </div>
        )}

        {isAdmin && onHideFromSchedule && (
          <div className="mt-3 pt-3 border-t border-[#e8eaed]">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full rounded-full border-[#dadce0] text-[#3c4043]"
              onClick={handleHide}
              disabled={hiding}
            >
              <EyeOff className="h-4 w-4" />
              {hiding ? "Hiding…" : "Hide from public schedule"}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
