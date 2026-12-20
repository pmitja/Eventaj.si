import { requireAdminApi } from "@/lib/admin-auth";
import { sql } from "@/lib/db";
import { accountingZip } from "@/lib/invoices/export";
import { archivedPdf, type Archived } from "@/lib/invoices/storage";

export async function GET(request: Request) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const query = new URL(request.url).searchParams;
  const id = Number(query.get("id"));
  const period = query.get("period") || "";
  const headers = { "Cache-Control": "private, no-store" };
  if (Number.isSafeInteger(id) && id > 0) {
    const row = await archivedPdf(id);
    if (!row) return new Response("Ni izdanega računa.", { status: 404 });
    return new Response(new Uint8Array(Buffer.from(row.pdf, "base64")), {
      headers: {
        ...headers,
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="Racun-${row.data.number}.pdf"`,
      },
    });
  }
  if (!/^\d{4}(-(0[1-9]|1[0-2]))?$/.test(period)) return new Response("Izberi obdobje.", { status: 400 });
  const rows = (await sql()`SELECT id FROM invoices
    WHERE issued_at IS NOT NULL AND data->>'date' LIKE ${period + "-%"} ORDER BY number`) as { id: number }[];
  if (!rows.length) return new Response("V tem obdobju ni izdanih računov.", { status: 404 });
  // Freeze the set of numbers, then fetch PDFs in batches so an annual export can exceed one DB response.
  async function* batches() {
    for (let i = 0; i < rows.length; i += 12) {
      const ids = rows.slice(i, i + 12).map((row) => row.id);
      const batch = (await sql()`SELECT data,encode(pdf,'base64') AS pdf FROM invoices
        WHERE id=ANY(${ids}::int[]) AND issued_at IS NOT NULL ORDER BY number`) as Archived[];
      if (batch.length !== ids.length) throw new Error("Nepopoln izvoz računov.");
      yield batch;
    }
  }
  return new Response(accountingZip(batches()), {
    headers: {
      ...headers,
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="Eventaj-racuni-${period}.zip"`,
    },
  });
}
