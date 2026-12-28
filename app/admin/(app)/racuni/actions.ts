"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdminAction } from "@/lib/admin-auth";
import { audit } from "@/lib/audit";
import { sql } from "@/lib/db";
import { deliver, mailEnabled } from "@/lib/conversations/mail";
import {
  invoiceSchema,
  invoiceError,
  mailSchema,
  mailError,
  nextInvoiceNumber,
  type InvoiceMail,
} from "@/lib/invoices/model";
import { archivedPdf, findInvoice, lastIssuedByYear, listSources } from "@/lib/invoices/storage";
import { buildInvoiceMail } from "@/lib/invoices/mail";
import { renderInvoice } from "@/lib/invoices/pdf";

const key = z.object({ id: z.int().positive(), revision: z.int().positive() });
const sourceKey = z.string().regex(/^[pdt]\d+$/);
const inputSchema = z.object({
  saved: key.nullable(),
  source: sourceKey.nullable(),
  data: invoiceSchema,
  mail: mailSchema,
});
const stale = "Račun se je medtem spremenil. Osveži stran in preveri stanje.";
const path = "/admin/racuni";
type Result = { error: string; latest?: Record<string, number> } | { id: number };

function renumber(latest: Record<string, number>) {
  return { error: "Naslednja številka se je spremenila. Preveri novo številko in znova potrdi izdajo.", latest };
}

async function log(id: number, action: "create" | "update" | "send", summary: string) {
  revalidatePath(path);
  await audit({ action, area: "invoices", entity: "invoice", entityId: id, summary });
}

const cashInput = z.object({ source: sourceKey, draft: key.nullable() });

export async function markCash(input: z.input<typeof cashInput>): Promise<Result> {
  await requireAdminAction();
  const { source, draft } = cashInput.parse(input);
  const event = (await listSources()).find((s) => s.key === source);
  if (!event) return { error: stale };
  const { date, name, service } = event;
  const marker = JSON.stringify({ cashSettlement: { date, name, service } });
  const db = sql();
  const [row] = (
    draft
      ? await db`UPDATE invoices SET data=data || ${marker}::jsonb, revision=revision+1, updated_at=now()
        WHERE id=${draft.id} AND revision=${draft.revision} AND source=${source}
        AND issued_at IS NULL AND NOT (data ? 'cashSettlement') RETURNING id`
      : await db`INSERT INTO invoices(source,data,mail) VALUES(${source},${marker}::jsonb,'{}'::jsonb)
        ON CONFLICT (source) DO NOTHING RETURNING id`
  ) as { id: number }[];
  if (!row) return { error: stale };
  await log(
    row.id,
    draft ? "update" : "create",
    `Plačano z gotovino · brez novega računa · ${name || service} · ${date} (${source})`,
  );
  return { id: row.id };
}

const undoInput = key.extend({ hasDraft: z.boolean() });

export async function undoCash(input: z.input<typeof undoInput>): Promise<Result> {
  await requireAdminAction();
  const { id, revision, hasDraft } = undoInput.parse(input);
  const db = sql();
  const [row] = (
    hasDraft
      ? await db`UPDATE invoices SET data=data-'cashSettlement', revision=revision+1, updated_at=now()
        WHERE id=${id} AND revision=${revision} AND issued_at IS NULL
        AND data ? 'cashSettlement' AND data ? 'items' RETURNING source`
      : await db`DELETE FROM invoices WHERE id=${id} AND revision=${revision} AND issued_at IS NULL
        AND data ? 'cashSettlement' AND data-'cashSettlement'='{}'::jsonb RETURNING source`
  ) as { source: string }[];
  if (!row) return { error: stale };
  await log(id, "update", "Razveljavljena oznaka plačila z gotovino · " + row.source);
  return { id };
}

export async function previewInvoice(input: unknown) {
  await requireAdminAction();
  const parsed = invoiceSchema.safeParse(input);
  if (!parsed.success) return { error: "Preveri datume in dolžino polj." };
  const latest = await lastIssuedByYear();
  parsed.data.number = nextInvoiceNumber(parsed.data.date, latest, parsed.data.preferredNumber);
  const error = invoiceError(parsed.data);
  if (error) return { error };
  try {
    return { pdf: (await renderInvoice(parsed.data, true)).toString("base64"), latest };
  } catch {
    return { error: "Predogleda ni mogoče pripraviti. Preveri znake v naslovu in nazivu za UPN QR." };
  }
}

// No mail side effect. Issuing freezes the exact bytes used for downloads, exports and the attachment.
export async function saveInvoice(input: z.input<typeof inputSchema>, issue = false): Promise<Result> {
  await requireAdminAction();
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success || typeof issue !== "boolean") return { error: "Preveri datume, dolžino polj in postavke." };
  const { saved, source, data, mail } = parsed.data;
  if (!saved && source && !(await listSources()).some((row) => row.key === source)) return { error: stale };
  // A draft never reserves a number. Only issue the number the admin reviewed.
  const expected = data.number;
  data.number = "";
  let pdf: string | null = null;
  if (issue) {
    const latest = await lastIssuedByYear();
    data.number = nextInvoiceNumber(data.date, latest, data.preferredNumber);
    if (expected !== data.number) return renumber(latest);
    const error = invoiceError(data);
    if (error) return { error };
    try {
      pdf = (await renderInvoice(data)).toString("base64");
    } catch {
      return { error: "PDF ni bil ustvarjen. Preveri podatke za UPN QR in predogled." };
    }
  }
  const number = issue ? data.number : null;
  const db = sql();
  try {
    const [row] = (
      saved
        ? await db`UPDATE invoices SET data=${JSON.stringify(data)}::jsonb,mail=${JSON.stringify(mail)}::jsonb,
          number=${number},pdf=decode(${pdf},'base64'),issued_at=CASE WHEN ${issue} THEN now() END,
          revision=revision+1,updated_at=now()
          WHERE id=${saved.id} AND revision=${saved.revision} AND issued_at IS NULL
          AND NOT (data ? 'cashSettlement') RETURNING id`
        : await db`INSERT INTO invoices(source,data,mail,number,pdf,issued_at)
          VALUES(${source},${JSON.stringify(data)}::jsonb,${JSON.stringify(mail)}::jsonb,
          ${number},decode(${pdf},'base64'),CASE WHEN ${issue} THEN now() END) RETURNING id`
    ) as { id: number }[];
    if (!row) return { error: stale };
    await log(row.id, saved ? "update" : "create", issue ? "Izdan račun " + number : "Shranjen osnutek računa #" + row.id);
    return { id: row.id };
  } catch (e) {
    // The unique number constraint also catches a concurrent issue during PDF rendering.
    if (e instanceof Error && "code" in e && e.code === "23505") {
      if (issue && "constraint" in e && e.constraint === "invoices_number_key") return renumber(await lastIssuedByYear());
      return { error: "Za ta dogodek ali številko račun že obstaja. Preveri seznam računov." };
    }
    throw e;
  }
}

export async function saveLetter(input: z.input<typeof key>, value: InvoiceMail): Promise<Result> {
  await requireAdminAction();
  const { id, revision } = key.parse(input);
  const mail = mailSchema.safeParse(value);
  if (!mail.success) return { error: "Preveri dolžino sporočila in povezav." };
  const [row] =
    (await sql()`UPDATE invoices SET mail=${JSON.stringify(mail.data)}::jsonb,revision=revision+1,updated_at=now()
    WHERE id=${id} AND revision=${revision} AND issued_at IS NOT NULL AND sending_at IS NULL AND sent_at IS NULL RETURNING id`) as {
      id: number;
    }[];
  if (!row) return { error: stale };
  await log(id, "update", "Shranjeno spremno sporočilo za račun #" + id);
  return { id };
}

// Only called from the final Pošlji button. Claim one specific revision before contacting Resend.
export async function sendInvoice(input: z.input<typeof key>, value: InvoiceMail): Promise<Result> {
  await requireAdminAction();
  const { id, revision } = key.parse(input);
  const parsed = mailSchema.safeParse(value);
  if (!parsed.success) return { error: "Preveri dolžino sporočila in povezav." };
  const mail = parsed.data;
  const error = mailError(mail);
  if (error) return { error };
  if (!mailEnabled() || !process.env.RESEND_API_KEY) return { error: "Pošiljanje v tem okolju ni omogočeno." };
  const archived = await archivedPdf(id);
  if (!archived) return { error: "Najprej izdaj račun." };
  const message = await buildInvoiceMail(archived.data.number, archived.pdf, mail);
  const db = sql();
  const [claim] =
    (await db`UPDATE invoices SET sending_at=now(),updated_at=now(),revision=revision+1,mail=${JSON.stringify(mail)}::jsonb
    WHERE id=${id} AND revision=${revision} AND issued_at IS NOT NULL AND sending_at IS NULL AND sent_at IS NULL RETURNING id`) as {
      id: number;
    }[];
  if (!claim) return { error: stale };
  try {
    const provider = await deliver(message, "invoice-" + id + "-" + revision);
    await db`UPDATE invoices SET sent_at=now(),sending_at=NULL,provider_id=${provider},updated_at=now(),revision=revision+1
      WHERE id=${id} AND revision=${revision + 1}`;
  } catch {
    revalidatePath(path);
    return { error: "Dostava ni potrjena. Preveri Resend. Pošiljanje se ne bo ponovilo samo." };
  }
  await log(id, "send", "Poslan račun " + archived.data.number);
  return { id };
}

export async function resolveDelivery(input: z.input<typeof key>, sent: boolean): Promise<Result> {
  await requireAdminAction();
  const { id, revision } = key.parse(input);
  const invoice = await findInvoice(id);
  if (typeof sent !== "boolean" || invoice?.state !== "uncertain") return { error: stale };
  const [row] = (await sql()`UPDATE invoices SET sending_at=NULL,sent_at=CASE WHEN ${sent} THEN now() END,
    provider_id=CASE WHEN ${sent} THEN 'manually-verified' END,revision=revision+1,updated_at=now()
    WHERE id=${id} AND revision=${revision} AND sent_at IS NULL AND sending_at < now()-interval '2 minutes' RETURNING id`) as {
    id: number;
  }[];
  if (!row) return { error: stale };
  await log(id, "update", "Ročno preverjena dostava računa " + invoice.data.number + (sent ? " · poslan" : " · ni poslan"));
  return { id };
}
