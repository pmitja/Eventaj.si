import { boothFaq } from "@/content/eventaj/booth-faq";
import type { StoredFormData } from "@/lib/db/inquiries";

export function asksForBookingDetails(text: string) {
  return /^(?:kaj (?:morate še vedeti|še (?:morate vedeti|potrebujete))|katere podatke še potrebujete)[?!.]*$/i.test(
    text.trim().replace(/\s+/g, " "),
  );
}

export function preparation(data: StoredFormData) {
  const photo = data.type === "basic" || data.type === "both";
  const video = data.type === "360" || data.type === "both";
  const space = [
    photo && boothFaq.photoSpace,
    video && "Za 360° Booth potrebujemo ravna tla. " + boothFaq.videoSpace,
    "Na mestu postavitve potrebujemo tudi dostop do elektrike.",
  ].filter(Boolean).join(" ");
  const design = photo
    ? "Po potrditvi rezervacije vam pošljemo obrazec za izbiro ozadja in okvirja fotografij. Vpišete lahko napise, imena, datum in želene barve." +
      (video ? " V istem obrazcu nam sporočite še želje za okvir videa in glasbo." : "")
    : "Za 360° video nam lahko po e-pošti sporočite želje za okvir, napise in glasbo.";
  const missing = [
    !data.startTime && "predvideno uro začetka najema",
    !/\d/.test(data.location || "") && "točen naslov prizorišča",
    !data.eventType && "vrsto dogodka",
    "ime in telefon kontaktne osebe na dogodku",
  ].filter(Boolean);
  const details = "Za izvedbo dogodka nam prosim sporočite še " +
    new Intl.ListFormat("sl").format(missing.map(String)) + ". Te podatke lahko dopolnite tudi po potrditvi.";
  return {
    details, design, space,
    outdoors: photo && !video ? boothFaq.outdoors : "",
    printing: photo ? boothFaq.printing : "",
    setup: photo && !video ? boothFaq.setup : "",
    gallery: photo ? boothFaq.gallery.split(". ").slice(1).join(". ") : "",
    videoDelivery: video ? boothFaq.videoDelivery : "",
  };
}

export function bookingDetailsAnswer(data: StoredFormData) {
  const { details, design, space } = preparation(data);
  return [details, design, space].join("\n\n");
}
