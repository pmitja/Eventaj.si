import { getEventDetailFile } from "@/lib/db/event-detail-files";

export const runtime = "nodejs";

// Serves an example the customer uploaded; the form's secret token is what grants access.
export async function GET(request: Request, { params }: { params: Promise<{ token: string; id: string }> }) {
  const { token, id } = await params;
  const fileId = Number(id);
  const file = token.length <= 64 && Number.isInteger(fileId) ? await getEventDetailFile(token, fileId) : null;
  if (!file) return new Response("Ni najdeno", { status: 404 });

  const download = new URL(request.url).searchParams.has("prenos");
  return new Response(new Uint8Array(file.data), {
    headers: {
      "Content-Type": file.contentType,
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(file.name)}`,
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
    },
  });
}
