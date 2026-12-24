import { RedesignClosing } from "@/components/sections/eventaj/redesign/redesign-footer";
import { FaqBrowser } from "@/components/sections/eventaj/redesign/faq-browser";
import { faqGroups } from "@/content/eventaj/all-faq";
import { buildFaqPageSchema } from "@/content/eventaj/structured-data";
import { Metadata } from "next";
import { JsonLd } from "react-schemaorg";
import type { BreadcrumbList, FAQPage } from "schema-dts";

const pageTitle = "Pogosta vprašanja o najemu photo bootha in 360° bootha | Eventaj.si";

export const metadata: Metadata = {
  title: pageTitle,
  description:
    "Odgovori o najemu Photo Bootha, 360° Bootha, QR galerije, fotografa in opreme za dogodke: cene, prevoz, postavitev in rezervacija.",
  keywords: [
    "Photo Booth vprašanja",
    "360° Booth informacije",
    "najem Photo Booth cena",
    "Photo Booth za poroko",
    "360° Booth delovanje",
    "Photo Booth rezervacija",
    "Photo Booth najem po Sloveniji",
    "360° Booth navodila",
    "Photo Booth za dogodke",
    "360 video booth",
    "najem foto stojnice",
  ],
  openGraph: {
    title: "Pogosta vprašanja | Photo Booth & 360° Booth | Eventaj.si",
    description:
      "Odgovori o najemu Photo Bootha, 360° Bootha, QR galerije, fotografa in opreme za dogodke: cene, prevoz, postavitev in rezervacija.",
    url: "https://www.eventaj.si/pogosta-vprasanja",
    siteName: "Eventaj.si",
    locale: "sl_SI",
    type: "website",
  },
  alternates: {
    canonical: "/pogosta-vprasanja",
  },
};

export default function FAQPage() {
  return (
    <>
      <JsonLd<FAQPage>
        item={buildFaqPageSchema(
          faqGroups.flatMap((group) =>
            // Product questions such as "Kolikšna je varščina?" need the product name to make sense alone.
            group.items.map(({ q, a, label }) => ({ q: label ? `${label}: ${q}` : q, a })),
          ),
        )}
      />
      <JsonLd<BreadcrumbList>
        item={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Domov", item: "https://www.eventaj.si" },
            { "@type": "ListItem", position: 2, name: "Pogosta vprašanja", item: "https://www.eventaj.si/pogosta-vprasanja" },
          ],
        }}
      />

      <FaqBrowser groups={faqGroups} />
      <RedesignClosing />
    </>
  );
}
export const dynamic = "force-static"
