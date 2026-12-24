import { filmPrice, retroPhoto, retroVideo } from "@/content/eventaj/retro";
import { vintageExtraHourPrice, vintageInquiryType, vintagePackages } from "@/content/eventaj/vintage";
import { photographerOffer, servicesForDate, tableRental } from "@/lib/offers/services";

export function invoiceCatalog(date: string) {
  const services = servicesForDate(date);
  const option = (description: string, price: number, unit = "kos") => ({ description, price, unit });
  return [
    ...[services.photo, services["360"], services.combo].map((service) => ({
      label: service.label,
      options: [
        ...Object.entries(service.packages).map(([hours, pkg]) =>
          option(`${service.label} (najem ${hours} ${hours === "2" ? "uri" : "ure"})`, pkg.price),
        ),
        option(`${service.label} – dodatna ura`, service.extraHourPrice, "ura"),
        option(`${service.label} – QR galerija`, service.qrGalleryPrice),
        ...service.presets.map((item) => option(item.description, item.amount)),
      ],
    })),
    {
      label: photographerOffer.label,
      options: [
        ...Object.values(photographerOffer.packages).map((pkg) => option(pkg.name, pkg.price)),
        option("Fotografiranje dogodka – dodatna ura", photographerOffer.extraHourPrice, "ura"),
        option(photographerOffer.qrLiveItem, photographerOffer.qrLivePrice),
      ],
    },
    {
      label: vintageInquiryType,
      options: [
        ...vintagePackages.map((pkg) => option(`${vintageInquiryType} (najem ${pkg.duration.toLowerCase()})`, pkg.price)),
        option(`${vintageInquiryType} – dodatna ura`, vintageExtraHourPrice, "ura"),
      ],
    },
    { label: retroPhoto.name, options: [option(`${retroPhoto.name} (najem cel vikend)`, retroPhoto.price)] },
    {
      label: retroVideo.name,
      options: retroVideo.packages.flatMap((pkg) => [
        option(`${retroVideo.name} (film ${pkg.length})`, pkg.price),
        option(`${retroVideo.name} (film ${pkg.length}, 2 kameri)`, filmPrice(pkg.price, true)),
      ]),
    },
    { label: "Oprema", options: [option(tableRental.name, tableRental.unitPrice)] },
  ];
}
