import { ClientMarquee } from "@/components/sections/eventaj/redesign/client-marquee";
import { LandingHero } from "@/components/sections/eventaj/redesign/landing-hero";
import {
  LandingBooths,
  LandingEvents,
  LandingNewPrices,
  LandingNovelties,
} from "@/components/sections/eventaj/redesign/landing-sections";
import { PhotoBoothLocations } from "@/components/sections/eventaj/redesign/photo-booth-locations";
import { PriceBoard } from "@/components/sections/eventaj/redesign/price-board";
import { PriceSpotlight } from "@/components/sections/eventaj/redesign/price-spotlight";
import { RedesignEquipment, RedesignQrGallery } from "@/components/sections/eventaj/redesign/redesign-extras";
import { RedesignFaq } from "@/components/sections/eventaj/redesign/redesign-faq";
import { RedesignClosing } from "@/components/sections/eventaj/redesign/redesign-footer";
import { RedesignGallery } from "@/components/sections/eventaj/redesign/redesign-gallery";
import { RedesignProcess } from "@/components/sections/eventaj/redesign/redesign-process";
import { RedesignReviews } from "@/components/sections/eventaj/redesign/redesign-reviews";
import { landingFaq } from "@/content/eventaj/landing";
import type { Metadata } from "next";

// Preview of the next home page. Not indexed; the canonical is the page it would replace.
export const metadata: Metadata = {
  title: "Eventaj.si | Photo Booth, 360° Booth in foto atrakcije za dogodke",
  description:
    "Photo Booth, 360° Booth, zaprta Vintage kabina, retro kamera in retro fotoaparati za poroke, zabave in poslovne dogodke po vsej Sloveniji. Ponudba v 24 urah.",
  alternates: { canonical: "https://www.eventaj.si/" },
  robots: { index: false, follow: false },
};

export const dynamic = "force-static";

export default function NovLanding() {
  return (
    <>
      <LandingHero />
      <ClientMarquee />
      <LandingBooths />
      <LandingNovelties />
      <LandingEvents />
      <PriceSpotlight />
      <LandingNewPrices />
      <RedesignQrGallery />
      <RedesignEquipment />
      <RedesignProcess />
      <RedesignReviews />
      <RedesignGallery />
      <PriceBoard />
      <RedesignFaq items={landingFaq} />
      <PhotoBoothLocations />
      <RedesignClosing cityTitle="Povej nam datum, za atrakcije poskrbimo mi" />
    </>
  );
}
