import { CalendarList } from "@/components/admin/CalendarList";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Manage Calendars · Admin",
};

export default function AdminCalendarsPage() {
  return (
    <div className="max-w-xl">
      <h1 className="mb-1 text-xl font-semibold text-gray-900">Calendars</h1>
      <p className="mb-6 text-sm text-gray-500">
        Toggle which calendars are visible on the public view.
      </p>
      <CalendarList />
    </div>
  );
}
