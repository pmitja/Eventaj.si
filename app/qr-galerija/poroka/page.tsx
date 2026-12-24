import { QrGalleryWeddingPage } from "@/components/qr-gallery/qr-gallery-page";
import { qrGalleryWeddingFaqs } from "@/content/qr-gallery";
import type { Metadata } from "next";
import { JsonLd } from "react-schemaorg";
import type { FAQPage } from "schema-dts";

export const metadata: Metadata = {
  title: { absolute: "QR galerija za poroko | Zberite fotografije gostov" },
  description:
    "Ena QR koda na poročnih mizah. Gostje naložijo fotografije, videe in voščila brez aplikacije. 35 € na poroko, galerija 180 dni.",
  keywords: [
    "qr koda za poročne fotografije",
    "qr galerija za poroko",
    "fotografije gostov poroka",
    "deljenje fotografij poroka",
  ],
  alternates: { canonical: "/qr-galerija/poroka" },
  openGraph: {
    title: "QR galerija za poroko | Zberite fotografije gostov",
    description:
      "Ena QR koda na poročnih mizah. Gostje naložijo fotografije, videe in voščila brez aplikacije.",
    url: "https://www.eventaj.si/qr-galerija/poroka",
    images: ["/qr-galerija/screenshots/galerija-mobile.png"],
    locale: "sl_SI",
    type: "website",
  },
};

export default function WeddingQrGalleryPage() {
  return (
    <>
      <JsonLd<FAQPage>
        item={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: qrGalleryWeddingFaqs.map(([question, answer]) => ({
            "@type": "Question" as const,
            name: question,
            acceptedAnswer: { "@type": "Answer" as const, text: answer },
          })),
        }}
      />
      <QrGalleryWeddingPage />
    </>
  );
}
