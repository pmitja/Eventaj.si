export const vintageInquiryType = "Vintage Photo Booth";
export const vintagePath = "/vintage-photo-booth";

export const vintageExtraHourPrice = 75;
export const vintageExtendedPrints = "do 400 tiskov";

export const vintagePackages = [
  { name: "Standard", hours: "3", duration: "3 ure", price: 549, includesQr: false, prints: "do 300 tiskov" },
  { name: "Premium", hours: "4", duration: "4 ure", price: 629, includesQr: true, prints: "do 300 tiskov" },
  {
    name: "Celodnevni najem",
    hours: "Cel dan",
    duration: "Cel dan",
    price: 1300,
    prints: "do 800 trakov",
    includesQr: false,
  },
] as const;

export const vintageHourOptions = vintagePackages.map(({ hours }) => hours);

export function vintagePackage(hours: string) {
  const premium = vintagePackages[1];
  const count = Number(hours);
  if (Number.isInteger(count) && String(count) === hours && count > Number(premium.hours) && count <= 24) {
    return {
      ...premium,
      hours,
      duration: count + " ur",
      prints: vintageExtendedPrints,
      price: premium.price + (count - Number(premium.hours)) * vintageExtraHourPrice,
    };
  }
  return vintagePackages.find((item) => item.hours === hours);
}
