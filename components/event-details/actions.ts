"use server";

import { revalidatePath } from "next/cache";
import { Resend } from "resend";
import {
  addEventDetailFile,
  deleteEventDetailFile,
  getEventDetailFile,
  getEventDetailFilesWithData,
  MAX_EVENT_DETAIL_FILE_BYTES,
  MAX_EVENT_DETAIL_FILES,
  sniffContentType,
  type EventDetailFile,
} from "@/lib/db/event-detail-files";
import { getEventDetailsByToken, saveEventDetails, type EventDetailsOwner } from "@/lib/db/event-details";
import { syncEventDetailsToLedgerRow, syncInquiryToLedger } from "@/lib/db/ledger-sync";
import { auditEventForm, diffRecords, EVENT_DETAILS_LABELS } from "@/lib/audit";
import { formatSlovenianDate } from "@/lib/slovenian-date";
import { albumText, eventDetailsSchema, eventTypeText, type EventDetails } from "@/lib/event-details/schema";

type Result = { ok: true } | { ok: false; error: string };
type UploadResult = { ok: true; file: EventDetailFile } | { ok: false; error: string };

function summary(data: EventDetails, combo: boolean) {
  return [
    `Točna lokacija: ${data.location}`,
    `Vrsta dogodka: ${eventTypeText(data)}`,
    `Pričetek najema: ${data.startTime}`,
    `Trajanje najema: ${data.hours} h`,
    `Kontaktna oseba: ${data.contactName}, ${data.contactPhone}`,
    `Album: ${albumText(data) || "—"}`,
    `${combo ? "Okvir za fotografije" : "Ideja za okvir"}: ${data.frameIdea || "—"}`,
    `Izbrano ozadje: ${data.background || "—"}`,
    ...(combo ? [`Okvir za 360° video: ${data.frame360Idea || "—"}`, `Glasba za 360°: ${data.music || "—"}`] : []),
  ].join("\n");
}

export async function submitEventDetails(token: string, input: unknown): Promise<Result> {
  const parsed = eventDetailsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Preverite vnesene podatke." };

  let owner: EventDetailsOwner;
  let previous: EventDetails | null;
  try {
    ({ owner, previous } = await saveEventDetails(token, parsed.data));
  } catch (error) {
    console.error("Error saving event details:", error);
    return { ok: false, error: "Podatkov ni bilo mogoče shraniti. Poskusite znova ali nam pišite na info@eventaj.si." };
  }
  try {
    // Everything from the form (hours, album, background, frame …) goes straight into Dogodki.
    if ("inquiryId" in owner) await syncInquiryToLedger(owner.inquiryId, previous);
    else await syncEventDetailsToLedgerRow(owner.eventId, previous);
  } catch (error) {
    console.error("Error syncing event details to ledger:", error);
  }
  await auditEventForm(token, {
    action: previous ? "update" : "create",
    summary: (label) => `Obrazec za dogodek ${previous ? "popravljen" : "izpolnjen"}: ${label}`,
    details: { changes: diffRecords(previous, parsed.data, EVENT_DETAILS_LABELS) },
  });
  revalidatePath("/admin", "layout");

  try {
    const [event, files] = await Promise.all([getEventDetailsByToken(token), getEventDetailFilesWithData(owner)]);
    const source =
      "inquiryId" in owner
        ? `povpraševanje #${owner.inquiryId}`
        : `dogodek iz Dogodkov${event?.date ? `, ${formatSlovenianDate(event.date)}` : ""}`;
    await new Resend(process.env.RESEND_API_KEY).emails.send({
      from: "Eventaj.si <info@eventaj.si>",
      to: "eventaj.si@gmail.com",
      subject: `Podatki za dogodek: ${event?.client || source}`,
      text: `Stranka je izpolnila podatke za dogodek (${source}).\n\n${summary(parsed.data, Boolean(event?.combo))}\nNaloženi primeri: ${files.length ? `${files.length} (v prilogi)` : "—"}`,
      attachments: files.map((file) => ({ filename: file.name, content: file.content })),
    });
  } catch (error) {
    // The data is saved and visible in admin; the notification is a convenience.
    console.error("Error sending event details notification:", error);
  }

  return { ok: true };
}

// Each example is uploaded on its own as soon as it is picked, so one large file never holds up the form.
export async function uploadEventDetailFile(token: string, formData: FormData): Promise<UploadResult> {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Datoteka je prazna." };
  if (file.size > MAX_EVENT_DETAIL_FILE_BYTES) return { ok: false, error: `${file.name} je prevelika (največ 4 MB).` };

  const data = Buffer.from(await file.arrayBuffer());
  const contentType = sniffContentType(data);
  if (!contentType) return { ok: false, error: `${file.name}: naložite lahko fotografije (JPG, PNG, WEBP) ali PDF.` };

  try {
    const name = file.name.replace(/[\\/\r\n]/g, "_").slice(0, 200) || "primer";
    const saved = await addEventDetailFile(token, { name, contentType, data });
    if (!saved) return { ok: false, error: `Naložite lahko največ ${MAX_EVENT_DETAIL_FILES} datotek.` };
    await auditEventForm(token, { action: "create", summary: (label) => `Naložena datoteka ${saved.name} k obrazcu: ${label}` });
    revalidatePath("/admin", "layout");
    return { ok: true, file: saved };
  } catch (error) {
    console.error("Error saving event detail file:", error);
    return { ok: false, error: `${file.name} ni bilo mogoče naložiti. Poskusite znova.` };
  }
}

export async function removeEventDetailFile(token: string, id: number): Promise<Result> {
  try {
    const name = (await getEventDetailFile(token, id))?.name ?? `#${id}`;
    await deleteEventDetailFile(token, id);
    await auditEventForm(token, { action: "delete", summary: (label) => `Odstranjena datoteka ${name} iz obrazca: ${label}` });
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch (error) {
    console.error("Error deleting event detail file:", error);
    return { ok: false, error: "Datoteke ni bilo mogoče odstraniti." };
  }
}
