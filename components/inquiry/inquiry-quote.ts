import { getAlbumPrice } from "@/content/eventaj/album-pricing";
import { equipmentProducts, getEquipmentPrice } from "@/content/eventaj/equipment";
import { getPhotographerPrice, photographerInquiryType, photographerQrLivePrice } from "@/content/eventaj/photographer";
import { photoBoothQrGalleryPrice, qrGalleryPrice } from "@/content/eventaj/qr-gallery-pricing";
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
  return /^[5-8]$/.test(hours) ? `${hours} ur` : hours;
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
    default: return "basic";
  }
}

export function getInquiryQuote(data: InquiryData) {
  const serviceType = getServiceType(data.type);
  const equipment = quoteEquipment(data.equipmentSelections);
  const basePrice = serviceType === "equipment" ? 0
    : serviceType === "photographer" ? getPhotographerPrice(data.hours)
    : calculateInquiryPrice(serviceType, data.hours, 1);
  const albumPrice = serviceType === "basic" ? getAlbumPrice(data.hours, data.albumSize) : 0;
  const qrGallery = data.qrGallery && serviceType !== "equipment" && serviceType !== "photographer";
  const galleryPrice = serviceType === "360" ? qrGalleryPrice : photoBoothQrGalleryPrice;
  const livePhotos = serviceType === "photographer" && data.photographerQrLive;
  const configuredExtras = (["woodenSigns", "animations360"] as const)
    .filter((key) => data[key] !== undefined && serviceType !== "equipment" && serviceType !== "photographer"
      && (key !== "animations360" || serviceType === "360"))
    .map((key) => ({ key, ...boothExtras[key], selected: Boolean(data[key]) }));
  const selectedExtras = configuredExtras.filter((item) => item.selected);
  const extras = albumPrice + (qrGallery ? galleryPrice : 0) + (livePhotos ? photographerQrLivePrice : 0)
    + selectedExtras.reduce((sum, item) => sum + item.price, 0);
  // For a custom combination the internal notification only totals extras and equipment.
  const totalPrice = Math.round((basePrice + extras + equipment.total) * 100) / 100;
  const service = serviceType === "both" ? "Photo Booth + 360° Booth" : data.type;
  const serviceLabel = serviceType === "equipment" || !data.hours
    ? service : `${service} · ${durationLabel(data.hours)}`;
  const ready = serviceType === "equipment" ? equipment.items.length > 0
    : Boolean(data.type && data.hours && (basePrice || serviceType === "both"));

  return {
    serviceType, serviceLabel, equipment, albumPrice, galleryPrice, qrGallery, livePhotos,
    configuredExtras, selectedExtras, totalPrice, ready,
    priceLabel: serviceType === "both" ? "Ponudba po meri" : formatPrice(totalPrice),
  };
}

export type InquiryQuote = ReturnType<typeof getInquiryQuote>;
