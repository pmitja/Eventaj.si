import { requireAdminApi } from "@/lib/admin-auth";
import { parseRef, safeFile } from "@/lib/mailbox/model";
import { connect, read } from "@/lib/mailbox/server";

export async function GET(request: Request) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const params = new URL(request.url).searchParams;
  try {
    const ref = parseRef(params.get("ref") || "");
    const index = Number(params.get("file") ?? -1);
    const mail = await connect((client, paths) => read(client, paths, ref));
    const file = mail.attachments[index];
    if (!file || !Number.isSafeInteger(index)) return new Response(null, { status: 404 });
    const bytes = typeof file.content === "string" ? new TextEncoder().encode(file.content) : new Uint8Array(file.content);
    return new Response(new Blob([bytes]).stream(), {
      headers: {
        "Content-Type": "application/octet-stream",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
        "Content-Disposition": "attachment; filename*=UTF-8''" + encodeURIComponent(safeFile(file.filename, index)).replaceAll("'", "%27"),
      },
    });
  } catch {
    return new Response("Prenos ni uspel. Osveži sporočilo.", { status: 404 });
  }
}
