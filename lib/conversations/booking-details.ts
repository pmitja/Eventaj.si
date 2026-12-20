import { boothFaq } from "@/content/eventaj/booth-faq";
import { backdrops } from "@/content/eventaj/backgrounds";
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
    frame: photo
      ? "Okvir fotografij oblikujemo po vaših željah. Dodamo lahko imena, datum, napis ali logotip in barve uskladimo z dogodkom. Okvir je viden na natisnjenih in digitalnih fotografijah. Če želite, so lahko fotografije tudi brez okvirja."
      : "Za okvir videa nam lahko pošljete želene napise, imena, datum in barve.",
    backdrops: photo
      ? "Naša standardna ozadja so " +
        new Intl.ListFormat("sl").format(backdrops.map(b => b.title.toLowerCase().replace(" ozadje", ""))) + "."
      : "",
    customBackdrop: photo
      ? "Da, izdelamo tudi fizično ozadje po meri, na primer z vašim logotipom ali motivom. Cena je po dogovoru. Pripravimo lahko tudi digitalno ozadje po meri. Za oceno cene fizičnega ozadja nam lahko pošljete opis ali primer želenega motiva."
      : "",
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
