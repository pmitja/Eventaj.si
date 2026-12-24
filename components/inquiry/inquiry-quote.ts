import { getAlbumPrice } from "@/content/eventaj/album-pricing";
import { equipmentProducts, getEquipmentPrice } from "@/content/eventaj/equipment";
import { getPhotographerPrice, photographerInquiryType, photographerQrLivePrice } from "@/content/eventaj/photographer";
import { photoBoothQrGalleryPrice, qrGalleryPrice } from "@/content/eventaj/qr-gallery-pricing";
import { filmPrice, isRetroService, retroPhoto, retroVideo } from "@/content/eventaj/retro";
import { vintageInquiryType, vintagePackage } from "@/content/eventaj/vintage";
import { boothExtras, calculateInquiryPrice } from "./inquiry-price";
import type { EquipmentSelection, InquiryData } from "./inquiry-types";

const euros = new Intl.NumberFormat("sl-SI", {
  style: "currency",
  currency: "EUR",
  trailingZeroDisplay: "stripIfInteger",
});

export function formatPrice(price: number) {
  return euros.format(price);
}

export function durationLabel(hours: string) {
  if (hours === "2") return "2 uri";
  if (hours === "3" || hours === "4") return `${hours} ure`;
  return /^\d+$/.test(hours) && Number(hours) >= 5 ? `${hours} ur` : hours;
}

export function quoteEquipment(selections: EquipmentSelection[]) {
  const items = selections.flatMap(({ productId, quantity, options }) => {
    const product = equipmentProducts.find((item) => item.id === productId);
    if (!product) return [];
    return [{
      product,
      quantity,
      details: options?.map((option) => option.label).join(", "),
      price: getEquipmentPrice(product, quantity, options).total,
    }];
  });
  const total = items.reduce((sum, item) => sum + Math.round(item.price * 100), 0) / 100;
  return { items, total };
}

function getServiceType(type: string) {
  switch (type) {
    case "360° Booth": return "360";
    case "Oba": return "both";
    case "Oprema za dogodke": return "equipment";
    case photographerInquiryType: return "photographer";
    case retroPhoto.name: return "retroPhoto";
    case retroVideo.name: return "retroVideo";
    case vintageInquiryType: return "vintage";
    default: return "basic";
  }
}

export function getInquiryQuote(data: InquiryData) {
  const serviceType = getServiceType(data.type);
  const equipment = quoteEquipment(data.equipmentSelections);
  const vintage = serviceType === "vintage" ? vintagePackage(data.hours) : undefined;
  const retro = isRetroService(data.type);
  const film = serviceType === "retroVideo" ? retroVideo.packages.find((p) => p.length === data.hours) : undefined;
  const photoOption = serviceType === "retroPhoto" ? retroPhoto.options.find((option) => option === data.hours) : undefined;
  const customPrice = serviceType === "both" || Boolean(photoOption && photoOption !== retroPhoto.options[0]);
  const basePrice = serviceType === "equipment" ? 0
    : serviceType === "retroPhoto" ? photoOption === retroPhoto.options[0] ? retroPhoto.price : 0
    : serviceType === "retroVideo" ? film ? filmPrice(film.price, !!data.secondCamera) : 0
    : serviceType === "vintage" ? vintage?.price ?? 0
    : serviceType === "photographer" ? getPhotographerPrice(data.hours)
    : calculateInquiryPrice(serviceType, data.hours, 1);
  const albumPrice = serviceType === "basic" ? getAlbumPrice(data.hours, data.albumSize) : 0;
  const qrGallery = vintage?.includesQr || (data.qrGallery && serviceType !== "equipment" && serviceType !== "photographer");
  const galleryPrice = vintage?.includesQr ? 0 : serviceType === "360" || (retro && photoOption !== retroPhoto.options[1]) ? qrGalleryPrice : photoBoothQrGalleryPrice;
  const livePhotos = serviceType === "photographer" && data.photographerQrLive;
  const configuredExtras = (["woodenSigns", "animations360"] as const)
    .filter((key) => data[key] !== undefined && serviceType !== "equipment" && serviceType !== "photographer" && serviceType !== "vintage" && !retro
      && (key !== "animations360" || serviceType === "360"))
    .map((key) => ({ key, ...boothExtras[key], selected: Boolean(data[key]) }));
  const selectedExtras = configuredExtras.filter((item) => item.selected);
  const extras = albumPrice + (qrGallery ? galleryPrice : 0) + (livePhotos ? photographerQrLivePrice : 0)
    + selectedExtras.reduce((sum, item) => sum + item.price, 0);
  // For a custom combination the internal notification only totals extras and equipment.
  const totalPrice = Math.round((basePrice + extras + equipment.total) * 100) / 100;
  const service = serviceType === "both" ? "Photo Booth + 360° Booth" : data.type;
  const hours = film ? `Film ${film.length} · ${data.secondCamera ? "2 kameri" : "1 kamera"}`
    : serviceType === "equipment" ? "1 dan" : data.hours;
  const serviceLabel = serviceType === "equipment" || !hours
    ? service : `${service} · ${durationLabel(hours)}`;
  const ready = serviceType === "equipment" ? equipment.items.length > 0
    : Boolean(data.type && data.hours && (basePrice || customPrice));

  return {
    serviceType, serviceLabel, customPrice, hours, equipment, albumPrice, galleryPrice, qrGallery, livePhotos,
    configuredExtras, selectedExtras, totalPrice, ready,
    priceLabel: customPrice ? "Ponudba po meri" : formatPrice(totalPrice),
  };
}

export type InquiryQuote = ReturnType<typeof getInquiryQuote>;
