import type { LandingVisual as Visual } from "@/content/eventaj/landing";
import Image from "next/image";
import { HoverVideo } from "./hover-video";

/** Fills its positioned parent with a service photo, or a clip that plays on hover. */
export function LandingVisual({ visual, sizes, priority }: { visual: Visual; sizes: string; priority?: boolean }) {
  if (visual.video) return <HoverVideo src={visual.video} poster={visual.src} label={visual.alt} />;
  return (
    <Image
      src={visual.src}
      alt={visual.alt}
      fill
      sizes={sizes}
      priority={priority}
      className="object-cover"
      style={{ objectPosition: visual.position ?? "50% 40%" }}
    />
  );
}
