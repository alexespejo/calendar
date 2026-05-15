"use client";

import { ChevronLeft, ChevronRight, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CalendarView } from "@/lib/calendar-view-persistence";

interface CalendarToolbarProps {
  title: string;
  view: CalendarView;
  onViewChange: (view: CalendarView) => void;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  isAdmin?: boolean;
  selectedCount?: number;
  hiddenInViewCount?: number;
  hiddenPanelOpen?: boolean;
  onClearSelection?: () => void;
  onHideSelected?: () => void;
  onToggleHiddenPanel?: () => void;
}

export function CalendarToolbar({
  title,
  view,
  onViewChange,
  onPrev,
  onNext,
  onToday,
  isAdmin,
  selectedCount = 0,
  hiddenInViewCount = 0,
  hiddenPanelOpen,
  onClearSelection,
  onHideSelected,
  onToggleHiddenPanel,
}: CalendarToolbarProps) {
  return (
    <div className="mb-3 space-y-2.5">
      <div className="flex items-center justify-between gap-3 flex-wrap border-b border-[#dadce0] pb-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={onPrev}
            aria-label="Previous"
            className="h-8 rounded-full border-[#dadce0] bg-white text-[#3c4043] hover:bg-[#f1f3f4] shadow-none"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={onNext}
            aria-label="Next"
            className="h-8 rounded-full border-[#dadce0] bg-white text-[#3c4043] hover:bg-[#f1f3f4] shadow-none"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={onToday}
            className="h-8 rounded-full border-[#dadce0] bg-white px-3.5 text-[#3c4043] hover:bg-[#f1f3f4] shadow-none font-medium"
          >
            Today
          </Button>
          <h2 className="text-[1.375rem] font-normal text-[#3c4043] ml-1 tracking-tight">{title}</h2>
        </div>

        <div className="inline-flex rounded-full border border-[#dadce0] bg-[#f1f3f4] p-0.5">
          <button
            type="button"
            onClick={() => onViewChange("timeGridWeek")}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              view === "timeGridWeek"
                ? "bg-white text-[#1a73e8] shadow-sm"
                : "text-[#5f6368] hover:text-[#3c4043]"
            }`}
          >
            Week
          </button>
          <button
            type="button"
            onClick={() => onViewChange("dayGridMonth")}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              view === "dayGridMonth"
                ? "bg-white text-[#1a73e8] shadow-sm"
                : "text-[#5f6368] hover:text-[#3c4043]"
            }`}
          >
            Month
          </button>
        </div>
      </div>

      {isAdmin && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#5f6368]">
          <span className="hidden sm:inline">
            ⌘ or Ctrl+click to select multiple events, then hide together.
          </span>
          <div className="flex flex-wrap items-center gap-1.5 sm:ml-auto">
            <Button
              variant="outline"
              size="sm"
              onClick={onClearSelection}
              disabled={!selectedCount}
              className="h-7 rounded-full border-[#dadce0] text-[#3c4043]"
            >
              Clear selection
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={onHideSelected}
              disabled={!selectedCount}
              className="h-7 rounded-full border-[#dadce0] text-[#3c4043]"
            >
              <EyeOff className="h-4 w-4" />
              Hide selected{selectedCount ? ` (${selectedCount})` : ""}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={onToggleHiddenPanel}
              disabled={!hiddenInViewCount}
              className={`h-7 rounded-full border-[#dadce0] text-[#3c4043] ${hiddenPanelOpen ? "bg-[#e8f0fe]" : ""}`}
            >
              <Eye className="h-4 w-4" />
              Hidden in view{hiddenInViewCount ? ` (${hiddenInViewCount})` : ""}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
