import type { AlbumColor, AlbumSize } from "@/content/eventaj/album-pricing";
import type { EquipmentOption } from "@/content/eventaj/equipment";

export type EquipmentSelection = {
  productId: string;
  quantity: number;
  options?: EquipmentOption[];
};

export type InquiryData = {
  type: string;
  hours: string;
  secondCamera?: boolean;
  qrGallery: boolean;
  photographerQrLive: boolean;
  woodenSigns?: boolean;
  animations360?: boolean;
  albumSize: AlbumSize;
  albumColor: AlbumColor;
  eventType: string;
  date: string;
  startTime: string;
  location: string;
  name: string;
  email: string;
  phone: string;
  notes: string;
  product: string;
  quantity: string;
  tableclothColor: string;
  fulfillment: string;
  estimatedPrice: string;
  equipmentSelections: EquipmentSelection[];
};

export const initialInquiryData: InquiryData = {
  type: "",
  hours: "",
  qrGallery: false,
  photographerQrLive: false,
  albumSize: "",
  albumColor: "",
  eventType: "",
  date: "",
  startTime: "",
  location: "",
  name: "",
  email: "",
  phone: "",
  notes: "",
  product: "",
  quantity: "1",
  tableclothColor: "Bel prt",
  fulfillment: "",
  estimatedPrice: "",
  equipmentSelections: [],
};
