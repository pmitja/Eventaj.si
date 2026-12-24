import { booth360FaqPage as faqItems } from "@/content/eventaj/booth-faq";
import { RedesignClosing } from "@/components/sections/eventaj/redesign/redesign-footer";
import { FAQSection } from "@/components/sections/faq-section";
import { Metadata } from "next";
import { JsonLd } from "react-schemaorg";
import type { BreadcrumbList, FAQPage } from "schema-dts";

const pageTitle = "360° Booth FAQ - Pogosta vprašanja | Eventaj.si";

export const metadata: Metadata = {
  title: pageTitle,
  description:
    "Odgovori na pogosta vprašanja o najemu 360° Bootha. Vse informacije o cenah, postavitvi, delovanju in rezervaciji 360° Booth stojnice za vaš dogodek.",
  keywords: [
    "360° Booth vprašanja",
    "360° Booth informacije",
    "najem 360° Booth cena",
    "360° Booth za poroko",
    "360° Booth delovanje",
    "360° Booth rezervacija",
    "360° Booth najem po Sloveniji",
    "360° Booth navodila",
    "360° Booth za dogodke",
    "360 foto stojnica",
  ],
  openGraph: {
    title: pageTitle,
    description:
      "Odgovori na pogosta vprašanja o najemu 360° Bootha. Vse informacije o cenah, postavitvi, delovanju in rezervaciji 360° Booth stojnice za vaš dogodek.",
    url: "https://www.eventaj.si/360-photo-booth/faq",
    siteName: "Eventaj.si",
    locale: "sl_SI",
    type: "website",
    images: [
      {
        url: "https://www.eventaj.si/application/hero-image-2.webp",
        width: 1200,
        height: 630,
        alt: "360° Booth FAQ Eventaj.si",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: pageTitle,
    description:
      "Odgovori na pogosta vprašanja o najemu 360° Bootha. Vse informacije o cenah, postavitvi, delovanju in rezervaciji 360° Booth stojnice za vaš dogodek.",
    images: ["https://www.eventaj.si/application/hero-image-2.webp"],
  },
  alternates: {
    canonical: "https://www.eventaj.si/360-photo-booth/faq",
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: "https://www.eventaj.si/application/icon-32x32.png",
    apple: "https://www.eventaj.si/application/icon-256x256.png",
  },
};

export default function ThreeSixtyBoothFAQPage() {
  return (
    <>
      <JsonLd<FAQPage>
        item={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqItems.map((item) => ({
            "@type": "Question",
            name: item.question,
            acceptedAnswer: {
              "@type": "Answer",
              text: item.answer,
            },
          })),
        }}
      />
      <JsonLd<BreadcrumbList>
        item={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Domov", item: "https://www.eventaj.si" },
            { "@type": "ListItem", position: 2, name: "360° Booth", item: "https://www.eventaj.si/360-photo-booth" },
            { "@type": "ListItem", position: 3, name: "Pogosta vprašanja", item: "https://www.eventaj.si/360-photo-booth/faq" },
          ],
        }}
      />

      <div>
        <FAQSection
          title="360° Booth - Pogosta vprašanja"
          seoTitle={pageTitle}
          description="Odgovori na najpogostejša vprašanja o najemu 360° Bootha. Če ne najdete odgovora na vaše vprašanje, nas kontaktirajte."
          items={faqItems}
        />
        <RedesignClosing />

      </div>
    </>
  );
}
export const dynamic = "force-static"
