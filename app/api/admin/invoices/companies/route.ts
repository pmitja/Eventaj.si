import { requireAdminApi } from "@/lib/admin-auth";
import { searchCompanies } from "@/lib/invoices/companies";

export async function POST(request: Request) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const query = await request.text();
  if (query.trim().length < 3 || query.length > 160) return Response.json([]);
  try {
    return Response.json(await searchCompanies(query), { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return new Response(null, { status: 503 });
  }
}
