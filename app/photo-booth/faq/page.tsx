import { photoBoothFaqPage as faqItems } from "@/content/eventaj/booth-faq";
import { RedesignClosing } from "@/components/sections/eventaj/redesign/redesign-footer";
import { FAQSection } from "@/components/sections/faq-section";
import { Metadata } from "next";
import { JsonLd } from "react-schemaorg";
import type { BreadcrumbList, FAQPage } from "schema-dts";

const pageTitle = "Photo Booth FAQ - Pogosta vprašanja | Eventaj.si";

export const metadata: Metadata = {
  title: pageTitle,
  description:
    "Odgovori o najemu photo bootha: prostor, postavitev, prevoz po Sloveniji, digitalne fotografije, plačilo in rezervacija termina.",
  keywords: [
    "Photo Booth vprašanja",
    "Photo Booth informacije",
    "najem Photo Booth cena",
    "Photo Booth za poroko",
    "Photo Booth delovanje",
    "Photo Booth rezervacija",
    "Photo Booth najem po Sloveniji",
    "Photo Booth navodila",
    "Photo Booth za dogodke",
    "najem foto stojnice",
  ],
  openGraph: {
    title: pageTitle,
    description:
      "Odgovori na pogosta vprašanja o najemu Photo Bootha po Sloveniji – cene, postavitev, logistika in rezervacije.",
    url: "https://www.eventaj.si/photo-booth/faq",
    siteName: "Eventaj.si",
    locale: "sl_SI",
    type: "website",
    images: [
      {
        url: "https://www.eventaj.si/application/hero-image-2.webp",
        width: 1200,
        height: 630,
        alt: "Photo Booth FAQ Eventaj.si",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: pageTitle,
    description:
      "Vsa ključna vprašanja o Photo Booth najemu po Sloveniji – cene, postavitev, logistika in rezervacije.",
    images: ["https://www.eventaj.si/application/hero-image-2.webp"],
  },
  alternates: {
    canonical: "https://www.eventaj.si/photo-booth/faq",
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

export default function PhotoBoothFAQPage() {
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
            { "@type": "ListItem", position: 2, name: "Photo Booth", item: "https://www.eventaj.si/photo-booth" },
            { "@type": "ListItem", position: 3, name: "Pogosta vprašanja", item: "https://www.eventaj.si/photo-booth/faq" },
          ],
        }}
      />

      <div>
        <FAQSection
          title="Photo Booth - Pogosta vprašanja"
          seoTitle={pageTitle}
          description="Odgovori na najpogostejša vprašanja o najemu Photo Bootha. Če ne najdete odgovora na vaše vprašanje, nas kontaktirajte."
          items={faqItems}
        />
        <RedesignClosing />

      </div>
    </>
  );
}
export const dynamic = "force-static"
