"use server";

import { revalidatePath } from "next/cache";
import { onBookingConfirmed, sendEventForm } from "@/lib/conversations/event-details";
import { requireAdminAction } from "@/lib/admin-auth";
import { audit, change, inquiryLabel, inquirySnapshot } from "@/lib/audit";
import { sql } from "@/lib/db";
import { ensureEventDetailsRequest } from "@/lib/db/event-details";
import { deleteInquiry, getInquiry, inquiryStatuses, saveInquiry, setInquiryBackgroundReady, setInquiryCrew, setInquiryNote, setInquiryStatus, setInquiryStudentsNeeded, type InquiryStatus, type InquiryWithOffers, type StoredFormData } from "@/lib/db/inquiries";
import { getLists } from "@/lib/db/ledger";
import { dropInquiryFromLedger, syncInquiryNoteToLedger, syncInquiryToLedger } from "@/lib/db/ledger-sync";
import { setOfferSent } from "@/lib/db/offers";
import { standingTable } from "@/content/eventaj/equipment";
import { PHOTOGRAPHER_FULL_DAY } from "@/content/eventaj/photographer";
import { filmPrice, retroPhoto, retroVideo } from "@/content/eventaj/retro";
import { vintagePackage } from "@/content/eventaj/vintage";
import { NO_DELIVERY, splitPeople } from "@/lib/ledger/lists";
import { serviceForInquiry, tableRental } from "@/lib/offers/services";

type Result<T> = { ok: true; value: T } | { ok: false; error: string };

const STATUS_LABELS: Record<InquiryStatus, string> = { new: "Aktivna", confirmed: "Potrjena", declined: "Zavrnjena" };

async function offerForAudit(id: number) {
  const rows = (await sql()`
    SELECT o.number, o.inquiry_id AS "inquiryId", i.form_data->>'name' AS name
    FROM offers o JOIN inquiries i ON i.id = o.inquiry_id WHERE o.id = ${id}
  `) as { number: string; inquiryId: number; name: string | null }[];
  return rows[0] ?? null;
}

async function attempt<T>(run: () => Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, value: await run() };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Napaka pri shranjevanju" };
  }
}

export async function removeInquiry(id: number) {
  await requireAdminAction();
  const result = await attempt(async () => {
    const inquiry = await getInquiry(id);
    // Taken before anything goes: deleting is final, so the log keeps what was there.
    const snapshot = await inquirySnapshot(id);
    await dropInquiryFromLedger(id);
    await deleteInquiry(id);
    await audit({
      action: "delete",
      area: "inquiries",
      entity: "inquiry",
      entityId: id,
      summary: `Izbrisano povpraševanje ${inquiry ? inquiryLabel(inquiry) : `#${id}`} (s ponudbami in obrazcem)`,
      details: { snapshot },
    });
  });
  if (result.ok) revalidatePath("/admin", "layout");
  return result;
}

export type ManualInquiryInput = {
  type: "basic" | "360" | "both" | "vintage" | "retroPhoto" | "retroVideo" | "photographer" | "tables";
  name: string;
  email: string;
  phone: string;
  date: string;
  location: string;
  hours: string;
  secondCamera: boolean;
  eventType: string;
  tableCount: string;
  tablecloth: string;
  pickup: boolean;
  message: string;
};

// Vintage and retro rentals are sold as packages: the same wording and price the public form saves.
// Null for the other services; price null = by agreement (retro cameras next to a booth).
function rentalPackage(input: ManualInquiryInput): { hours: string; price: number | null } | null {
  if (input.type === "vintage") {
    const pkg = vintagePackage(input.hours);
    if (!pkg) throw new Error("Izberi trajanje najema");
    return { hours: pkg.hours, price: pkg.price };
  }
  if (input.type === "retroPhoto") {
    const option = retroPhoto.options.find((item) => item === input.hours);
    if (!option) throw new Error("Izberi paket");
    return { hours: option, price: option === retroPhoto.options[0] ? retroPhoto.price : null };
  }
  if (input.type === "retroVideo") {
    const film = retroVideo.packages.find((item) => item.length === input.hours);
    if (!film) throw new Error("Izberi dolžino filma");
    return { hours: `Film ${film.length} · ${input.secondCamera ? "2 kameri" : "1 kamera"}`, price: filmPrice(film.price, input.secondCamera) };
  }
  return null;
}

// An inquiry that came by e-mail or phone, typed in so it gets a card and an offer like a form one.
export async function addManualInquiry(input: ManualInquiryInput) {
  await requireAdminAction();
  const result = await attempt<InquiryWithOffers>(async () => {
    const name = input.name.trim();
    const email = input.email.trim();
    if (!name) throw new Error("Manjka ime stranke");
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("E-naslov ni veljaven");
    if (input.date && !/^\d{4}-\d{2}-\d{2}$/.test(input.date)) throw new Error("Datum ni veljaven");
    if (!["basic", "360", "both", "vintage", "retroPhoto", "retroVideo", "photographer", "tables"].includes(input.type)) throw new Error("Neznana storitev");

    const tables = input.type === "tables";
    const tableCount = Math.round(Number(input.tableCount));
    if (tables && !(tableCount >= 1 && tableCount <= tableRental.maxTables)) {
      throw new Error(`Število miz mora biti med 1 in ${tableRental.maxTables}`);
    }
    // Photography can be booked for a full day, as on the inquiry form.
    const fullDay = input.type === "photographer" && input.hours === PHOTOGRAPHER_FULL_DAY;
    const rental = rentalPackage(input);
    const hours = Math.round(Number(input.hours));
    if (!tables && !fullDay && !rental && !(hours >= 1 && hours <= 12)) throw new Error("Trajanje mora biti med 1 in 12 ur");

    const formData: StoredFormData = {
      source: "manual",
      type: input.type === "tables" ? "equipment" : input.type,
      hours: tables ? "1 dan" : fullDay ? PHOTOGRAPHER_FULL_DAY : rental ? rental.hours : String(hours),
      name,
      email,
      phone: input.phone.trim(),
      date: input.date,
      location: input.location.trim(),
      eventType: input.eventType.trim() || undefined,
      message: input.message.trim() || undefined,
      equipmentSummary: tables ? `${standingTable.name}: ${tableCount}${input.tablecloth ? `, ${input.tablecloth}` : ""}` : undefined,
      fulfillment: tables ? (input.pickup ? "Osebni prevzem" : "Prevoz na lokacijo") : undefined,
    };
    const inquiry = await getInquiry(await saveInquiry(formData, rental?.price ?? null));
    if (!inquiry) throw new Error("Povpraševanje ni bilo shranjeno");
    await audit({
      action: "create",
      area: "inquiries",
      entity: "inquiry",
      entityId: inquiry.id,
      summary: `Ročno vneseno povpraševanje ${inquiryLabel(inquiry)}`,
      details: { snapshot: formData },
    });
    return { ...inquiry, offers: [], eventDetails: null, studentsNeeded: null };
  });
  if (result.ok) revalidatePath("/admin", "layout");
  return result;
}

export async function markOfferSent(id: number, sent: boolean) {
  await requireAdminAction();
  const result = await attempt(async () => {
    const value = await setOfferSent(id, sent);
    const offer = await offerForAudit(id);
    await audit({
      action: "update",
      area: "inquiries",
      entity: "offer",
      entityId: id,
      summary: `Ponudba ${offer?.number ?? `#${id}`}${offer ? ` (#${offer.inquiryId} ${offer.name ?? ""})` : ""} označena kot ${sent ? "poslana" : "neposlana"}`,
    });
    return value;
  });
  if (result.ok) revalidatePath("/admin");
  return result;
}

export async function markBackgroundReady(id: number, ready: boolean) {
  await requireAdminAction();
  const result = await attempt(async () => {
    await setInquiryBackgroundReady(id, ready);
    const inquiry = await getInquiry(id);
    await audit({
      action: "update",
      area: "inquiries",
      entity: "inquiry",
      entityId: id,
      summary: `Ozadje za ${inquiry ? inquiryLabel(inquiry) : `#${id}`} ${ready ? "označeno kot izdelano" : "spet čaka na izdelavo"}`,
    });
  });
  if (result.ok) revalidatePath("/admin");
  return result;
}

export async function changeInquiryStatus(id: number, status: InquiryStatus) {
  await requireAdminAction();
  const result = await attempt(async () => {
    if (!inquiryStatuses.includes(status)) throw new Error("Neznan status");
    const before = await getInquiry(id);
    const changed = await setInquiryStatus(id, status);
    await syncInquiryToLedger(id);
    await audit({
      action: "update",
      area: "inquiries",
      entity: "inquiry",
      entityId: id,
      summary: `Status povpraševanja ${before ? inquiryLabel(before) : `#${id}`}`,
      details: { changes: change("Status", before ? STATUS_LABELS[before.status] : null, STATUS_LABELS[status]) },
    });
    return changed && status === "confirmed" ? await onBookingConfirmed(id) : "skipped" as const;
  });
  // Dogodki, Študenti, the calendar and the sidebar counts all change with it.
  if (result.ok) revalidatePath("/admin", "layout");
  return result;
}

export async function changeInquiryCrew(id: number, crew: string | null, students: string[]) {
  await requireAdminAction();
  const result = await attempt(async () => {
    const lists = await getLists();
    const inquiry = await getInquiry(id);
    if (!inquiry) throw new Error("Povpraševanje ne obstaja");
    const crewOptions = serviceForInquiry(inquiry.formData) === "tables" ? [...lists.tableDrivers, NO_DELIVERY] : lists.executions;
    // "Jan + Mitja" is fine as long as each name is on the list.
    if (crew !== null && !crewOptions.includes(crew) && !splitPeople(crew).every((name) => crewOptions.flatMap(splitPeople).includes(name)))
      throw new Error("Neznana izvedba");
    const unknown = students.find((student) => !lists.students.includes(student));
    if (unknown) throw new Error(`Neznan študent: ${unknown}`);
    await setInquiryCrew(id, crew, [...new Set(students)]);
    await syncInquiryToLedger(id);
    await audit({
      action: "update",
      area: "inquiries",
      entity: "inquiry",
      entityId: id,
      summary: `Ekipa za ${inquiryLabel(inquiry)}`,
      details: {
        changes: [...change("Izvedba", inquiry.crew, crew), ...change("Študenti", inquiry.crewStudents, [...new Set(students)])],
      },
    });
  });
  if (result.ok) revalidatePath("/admin", "layout");
  return result;
}

// How many students a confirmed event needs; while fewer are on it, students can sign up themselves.
export async function changeInquiryStudentsNeeded(id: number, needed: number) {
  await requireAdminAction();
  const result = await attempt(async () => {
    if (!Number.isInteger(needed) || needed < 1 || needed > 10) throw new Error("Neveljavno število študentov");
    const before = await getInquiry(id);
    await setInquiryStudentsNeeded(id, needed);
    await audit({
      action: "update",
      area: "inquiries",
      entity: "inquiry",
      entityId: id,
      summary: `Potrebnih študentov za ${before ? inquiryLabel(before) : `#${id}`}: ${needed}`,
    });
  });
  if (result.ok) revalidatePath("/admin", "layout");
  return result;
}

export async function changeInquiryNote(id: number, note: string) {
  await requireAdminAction();
  const text = note.trim() || null;
  const result = await attempt(async () => {
    if (text && text.length > 2000) throw new Error("Opomba je predolga");
    const before = await getInquiry(id);
    await setInquiryNote(id, text);
    await syncInquiryNoteToLedger(id, text);
    await audit({
      action: "update",
      area: "inquiries",
      entity: "inquiry",
      entityId: id,
      summary: `Opomba k povpraševanju ${before ? inquiryLabel(before) : `#${id}`}`,
      details: { changes: change("Opomba", before?.note ?? null, text) },
    });
  });
  if (result.ok) revalidatePath("/admin", "layout");
  return result;
}

async function confirmedInquiry(id: number) {
  const inquiry = await getInquiry(id);
  if (!inquiry) throw new Error("Povpraševanje ne obstaja");
  if (inquiry.status !== "confirmed") throw new Error("Obrazec je na voljo le za potrjen dogodek");
  return inquiry;
}

// For sending the form in our own email (e.g. together with a manually sent offer).
export async function createEventDetailsLink(id: number) {
  await requireAdminAction();
  const result = await attempt(async () => {
    await confirmedInquiry(id);
    return ensureEventDetailsRequest({ inquiryId: id });
  });
  if (result.ok) revalidatePath("/admin");
  return result;
}

export async function sendEventDetailsForm(id: number, resend = false) {
  await requireAdminAction();
  const result = await attempt(async () => {
    await confirmedInquiry(id);
    const delivery = await sendEventForm(id, resend ? "resend" : "manual");
    if (delivery !== "sent") throw new Error("Preveri stanje obrazca. Pošiljanje je že v teku ali pa je obrazec že poslan.");
  });
  if (result.ok) revalidatePath("/admin", "layout");
  return result;
}
