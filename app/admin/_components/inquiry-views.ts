import type { InquiryStatus, InquiryWithOffers } from "@/lib/db/inquiries";
import { getSlovenianDateString, toDateKey } from "@/lib/slovenian-date";
import { needsBackground } from "./inquiry-groups";
import { nextSteps } from "./inquiry-next-step";

/**
 * Where an inquiry stands on its way from the first message to a ready event.
 * Past confirmed events and declined inquiries have no stage: there is nothing left to move.
 */
export type InquiryStage = "brez-ponudbe" | "ni-poslana" | "caka-odgovor" | "v-pripravi" | "pripravljeno";

export function inquiryStage(inquiry: InquiryWithOffers, today = getSlovenianDateString()): InquiryStage | null {
  if (inquiry.status === "new") {
    if (inquiry.offers.length === 0) return "brez-ponudbe";
    return inquiry.offers.some((offer) => offer.sentAt) ? "caka-odgovor" : "ni-poslana";
  }
  if (inquiry.status !== "confirmed") return null;
  const date = toDateKey(inquiry.formData.date);
  if (date && date < today) return null;
  const steps = nextSteps(inquiry);
  return steps.length === 1 && steps[0].tone === "ok" ? "pripravljeno" : "v-pripravi";
}

type ViewDef = {
  slug: string;
  label: string;
  // Which status a new manual inquiry lands in; the manual button only says so on the "new" views.
  status: InquiryStatus;
  empty: string;
  // Stage views sit in the strip, the rest are the plain lists under it.
  stage: boolean;
};

export const INQUIRY_VIEWS = [
  { slug: "aktivna", label: "Vsa aktivna", status: "new", empty: "Ni aktivnih povpraševanj.", stage: false },
  { slug: "brez-ponudbe", label: "Brez ponudbe", status: "new", empty: "Vsa aktivna povpraševanja že imajo ponudbo.", stage: true },
  { slug: "ni-poslana", label: "Ponudba ni poslana", status: "new", empty: "Ni ponudb, ki bi čakale na pošiljanje.", stage: true },
  { slug: "caka-odgovor", label: "Čaka na odgovor", status: "new", empty: "Nobena poslana ponudba ne čaka na odgovor.", stage: true },
  { slug: "v-pripravi", label: "V pripravi", status: "confirmed", empty: "Noben prihajajoči dogodek ne čaka na pripravo.", stage: true },
  { slug: "pripravljeno", label: "Pripravljeno", status: "confirmed", empty: "Noben prihajajoči dogodek še ni povsem pripravljen.", stage: true },
  { slug: "potrjena", label: "Vsa potrjena", status: "confirmed", empty: "Ni še potrjenih dogodkov.", stage: false },
  { slug: "zavrnjena", label: "Zavrnjena", status: "declined", empty: "Ni zavrnjenih povpraševanj.", stage: false },
  { slug: "ozadja", label: "Ozadja", status: "confirmed", empty: "Ni prihajajočih dogodkov s photo boothom.", stage: false },
] as const satisfies readonly ViewDef[];

export type InquiryView = (typeof INQUIRY_VIEWS)[number];
export type InquiryViewSlug = InquiryView["slug"];

export function findView(slug: string | string[] | undefined): InquiryView {
  return INQUIRY_VIEWS.find((view) => view.slug === slug) ?? INQUIRY_VIEWS[0];
}

export function viewHref(view: InquiryView) {
  return view.slug === INQUIRY_VIEWS[0].slug ? "/admin" : `/admin?prikaz=${view.slug}`;
}

export function inView(view: InquiryView, inquiry: InquiryWithOffers, today = getSlovenianDateString()) {
  if (view.slug === "ozadja") return needsBackground(inquiry, today);
  if (view.stage) return inquiryStage(inquiry, today) === view.slug;
  return inquiry.status === view.status;
}

// The badge: for Ozadja only the ones still waiting to be made.
export function countInView(view: InquiryView, inquiries: InquiryWithOffers[], today = getSlovenianDateString()) {
  return inquiries.filter((inquiry) => inView(view, inquiry, today) && (view.slug !== "ozadja" || !inquiry.backgroundReadyAt)).length;
}
