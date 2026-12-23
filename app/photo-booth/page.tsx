import { PhotoBoothRedesignPage } from "@/components/sections/eventaj/redesign/photo-booth-page";
import { PhotoBoothSchema } from "@/components/sections/eventaj/photo-booth-schema";
import type { Metadata } from "next";

const photoBoothPageTitle = "Photo booth najem po vsej Sloveniji od 299 € | Eventaj.si";

export const metadata: Metadata = {
  title: photoBoothPageTitle,
  description:
    "Photo booth najem za poroke, rojstne dneve in poslovne dogodke. Neomejen tisk, rekviziti in operater, od 299 €/2h po vsej Sloveniji.",
  keywords: [
    "foto box",
    "fotobox",
    "foto box najem",
    "fotobox najem",
    "foto box za poroko",
    "fotobox za zabavo",
    "photo booth najem",
    "photo booth cena",
    "foto box cena",
    "foto stojnica najem",
    "foto kotiček najem",
    "selfie box",
    "najem foto box Slovenija",
  ],
  openGraph: {
    title: photoBoothPageTitle,
    description:
      "Photo booth najem za poroke, rojstne dneve in poslovne dogodke. Neomejen tisk, rekviziti in operater, od 299 €/2h po vsej Sloveniji.",
    url: "https://www.eventaj.si/photo-booth",
    siteName: "Eventaj.si",
    images: [
      {
        url: "/og/eventaj-og.jpg",
        width: 1200,
        height: 630,
        alt: "Photo Booth Najem - Eventaj.si",
      },
    ],
    locale: "sl_SI",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: photoBoothPageTitle,
    description:
      "Najem photo bootha z asistenco in rekviziti po celotni Sloveniji. Rezerviraj termin že danes.",
    images: ["/og/eventaj-og.jpg"],
  },
  alternates: {
    canonical: "https://www.eventaj.si/photo-booth",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function PhotoBooth() {
  return (
    <>
      <PhotoBoothSchema />
      <PhotoBoothRedesignPage />
    </>
  );
}
export const dynamic = "force-static"
