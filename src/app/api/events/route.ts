import { NextRequest, NextResponse } from "next/server";
import { getPublicEvents } from "@/lib/google-calendar";
import { getHiddenEventIds } from "@/lib/settings-store";
import {
  getOverridesByStableEventIds,
  mergeOverridesIntoEvents,
} from "@/lib/event-overrides-store";
import { isEventHidden } from "@/lib/event-visibility";

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const timeMin = searchParams.get("timeMin");
  const timeMax = searchParams.get("timeMax");

  if (!timeMin || !timeMax) {
    return NextResponse.json(
      { error: "timeMin and timeMax are required" },
      { status: 400 }
    );
  }

  try {
    const [events, hiddenIds] = await Promise.all([
      getPublicEvents(timeMin, timeMax),
      getHiddenEventIds(),
    ]);

    const hiddenSet = new Set(hiddenIds);
    const filtered = events.filter((e) => !isEventHidden(e, hiddenSet));

    const overrideMap = await getOverridesByStableEventIds(filtered.map((e) => e.id));
    const merged = mergeOverridesIntoEvents(filtered, overrideMap);

    return NextResponse.json(merged, {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=60",
      },
    });
  } catch (err) {
    console.error("Failed to fetch events:", err);
    return NextResponse.json({ error: "Failed to fetch events" }, { status: 500 });
  }
}
