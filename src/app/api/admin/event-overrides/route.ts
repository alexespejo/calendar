import { auth } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";
import { deleteEventOverride, upsertEventOverride } from "@/lib/event-overrides-store";

const TITLE_MAX = 500;
const DESCRIPTION_MAX = 8000;

export async function PUT(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const b = body as Record<string, unknown>;
  const calendarId = typeof b.calendarId === "string" ? b.calendarId.trim() : "";
  const googleEventId = typeof b.googleEventId === "string" ? b.googleEventId.trim() : "";
  const title = typeof b.title === "string" ? b.title.trim() : "";
  const description = typeof b.description === "string" ? b.description : "";

  if (!calendarId || !googleEventId) {
    return NextResponse.json(
      { error: "calendarId and googleEventId are required" },
      { status: 400 }
    );
  }
  if (!title) {
    return NextResponse.json({ error: "title is required" }, { status: 400 });
  }
  if (title.length > TITLE_MAX) {
    return NextResponse.json(
      { error: `title must be at most ${TITLE_MAX} characters` },
      { status: 400 }
    );
  }
  if (description.length > DESCRIPTION_MAX) {
    return NextResponse.json(
      { error: `description must be at most ${DESCRIPTION_MAX} characters` },
      { status: 400 }
    );
  }

  const eventId = await upsertEventOverride({
    calendarId,
    googleEventId,
    title,
    description,
  });

  return NextResponse.json({ ok: true, eventId });
}

export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const calendarId = req.nextUrl.searchParams.get("calendarId")?.trim() ?? "";
  const googleEventId = req.nextUrl.searchParams.get("googleEventId")?.trim() ?? "";

  if (!calendarId || !googleEventId) {
    return NextResponse.json(
      { error: "calendarId and googleEventId query params are required" },
      { status: 400 }
    );
  }

  await deleteEventOverride(calendarId, googleEventId);
  return NextResponse.json({ ok: true });
}
