import { auth } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";
import {
  getHiddenEventIds,
  patchHiddenEventIds,
  setHiddenEventIds,
} from "@/lib/settings-store";
import { getPublicEvents } from "@/lib/google-calendar";
import {
  getOverridesByStableEventIds,
  mergeOverridesIntoEvents,
} from "@/lib/event-overrides-store";
import { isEventHidden } from "@/lib/event-visibility";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = req.nextUrl;
  const timeMin = searchParams.get("timeMin");
  const timeMax = searchParams.get("timeMax");

  const hidden = await getHiddenEventIds();

  if (timeMin && timeMax) {
    const events = await getPublicEvents(timeMin, timeMax);
    const hiddenSet = new Set(hidden);
    const hiddenInRange = events.filter((e) => isEventHidden(e, hiddenSet));
    const overrideMap = await getOverridesByStableEventIds(hiddenInRange.map((e) => e.id));
    const hiddenInRangeMerged = mergeOverridesIntoEvents(hiddenInRange, overrideMap);
    return NextResponse.json({ hidden, hiddenInRange: hiddenInRangeMerged });
  }

  return NextResponse.json({ hidden });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { hidden } = await req.json();
  if (!Array.isArray(hidden)) {
    return NextResponse.json({ error: "hidden must be an array" }, { status: 400 });
  }

  await setHiddenEventIds(hidden as string[]);
  return NextResponse.json({ ok: true });
}

export async function PATCH(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const add = Array.isArray(body.add) ? (body.add as string[]) : [];
  const remove = Array.isArray(body.remove) ? (body.remove as string[]) : [];

  if (!add.length && !remove.length) {
    return NextResponse.json(
      { error: "Provide add and/or remove as non-empty string arrays" },
      { status: 400 }
    );
  }

  const hidden = await patchHiddenEventIds({ add, remove });
  return NextResponse.json({ ok: true, hidden });
}
