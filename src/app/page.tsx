import { PublicCalendar } from "@/components/calendar/PublicCalendar";
import type { Metadata } from "next";
import { Roboto } from "next/font/google";

export const metadata: Metadata = {
  title: "Schedule",
};

const roboto = Roboto({
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  display: "swap",
});

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[#f8f9fa]">
      <div className={`max-w-6xl mx-auto px-4 py-6 ${roboto.className}`}>
        <h1 className="text-[1.75rem] font-normal text-[#3c4043] mb-1 tracking-tight">Schedule</h1>
        <p className="text-sm text-[#5f6368] mb-5">Upcoming events from connected calendars</p>
        <PublicCalendar />
      </div>
    </main>
  );
}
