import { NextResponse } from "next/server";
import { audit, SYSTEM_ACTOR } from "@/lib/audit";
import { deleteExpiredEventDetailFiles } from "@/lib/db/event-detail-files";

// Vercel Cron (vercel.json) calls this once a day with "Authorization: Bearer $CRON_SECRET".
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const deleted = await deleteExpiredEventDetailFiles();
  if (deleted > 0) {
    await audit({
      by: SYSTEM_ACTOR,
      action: "delete",
      area: "inquiries",
      entity: "event-files",
      summary: `Samodejno izbrisanih ${deleted} datotek iz obrazcev (mesec po dogodku)`,
    });
  }
  return NextResponse.json({ deleted });
}
