export type InquiryServiceType = "360" | "basic" | "both" | "equipment";

export const packagePrices = {
  photo: { "2": 299, "3": 349, "4": 399 },
  "360": { "2": 319, "3": 369, "4": 419 },
} as const;

export const extraHourPrices = { photo: 60, "360": 80 } as const;
export const boothExtras = {
  woodenSigns: { label: "Personalizirane lesene tablice (10 kosov)", price: 40 },
  animations360: { label: "Personalizirane animacije za 360° Booth", price: 59 },
} as const;

export function calculateInquiryPrice(
  serviceType: InquiryServiceType,
  hours: string,
  quantity: number,
) {
  if (serviceType === "equipment") return quantity * 10;
  if (serviceType === "both") return 0;

  if (!/^[2-8]$/.test(hours)) return 0;
  const type = serviceType === "basic" ? "photo" : "360";
  const baseHours = Math.min(Number(hours), 4) as 2 | 3 | 4;
  return packagePrices[type][baseHours] + (Number(hours) - baseHours) * extraHourPrices[type];
}
