import { auth } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";
import { getAdminCalendarList } from "@/lib/google-calendar";
import { getVisibleCalendarIds, setVisibleCalendarIds } from "@/lib/settings-store";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [allCalendars, visibleIds] = await Promise.all([
    getAdminCalendarList(),
    getVisibleCalendarIds(),
  ]);

  const visibleSet = new Set(visibleIds);
  const result = allCalendars.map((cal) => ({
    id: cal.id,
    summary: cal.summary,
    backgroundColor: cal.backgroundColor ?? "#4285f4",
    primary: cal.primary ?? false,
    visible: visibleSet.has(cal.id!),
  }));

  return NextResponse.json(result);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { visibleIds } = await req.json();
  if (!Array.isArray(visibleIds)) {
    return NextResponse.json({ error: "visibleIds must be an array" }, { status: 400 });
  }

  await setVisibleCalendarIds(visibleIds as string[]);
  return NextResponse.json({ ok: true });
}
