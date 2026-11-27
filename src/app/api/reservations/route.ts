import { NextResponse } from "next/server";
import { getAvailabilityForDate } from "@/lib/reservations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const date = searchParams.get("date");
  const tema = searchParams.get("tema") || "Rezervace bowling";

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ message: "Neplatné datum" }, { status: 400 });
  }

  const availability = await getAvailabilityForDate(date, tema);

  return NextResponse.json(availability, {
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
    },
  });
}
