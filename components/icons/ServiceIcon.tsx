import Image from "next/image";
import { retroPhoto, retroVideo } from "@/content/eventaj/retro";
import { vintageInquiryType } from "@/content/eventaj/vintage";

const icons: Record<string, string> = {
  "Photo Booth": "photo",
  "360° Booth": "spin",
  [vintageInquiryType]: "vintage",
  [retroPhoto.name]: "still",
  [retroVideo.name]: "film",
  Fotografiranje: "photographer",
  "QR galerija": "qr",
  Oba: "combo",
  "Oprema za dogodke": "equipment",
};

export function ServiceIcon({ name }: { name: string }) {
  const icon = icons[name];
  if (!icon) return null;
  return (
    <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--ev-porcelain)]">
      <Image src={`/application/icons/services/${icon}.png`} width={22} height={22} alt="" unoptimized />
    </span>
  );
}
