import { photoPackages } from "@/content/eventaj/data";
import type { PhotoBoothCity } from "@/content/eventaj/photo-booth-cities";
import { photoBoothQrGalleryPrice } from "@/content/eventaj/qr-gallery-pricing";
import { buildFaqPageSchema, eventajAggregateRating, priceValidUntil } from "@/content/eventaj/structured-data";
import { JsonLd } from "react-schemaorg";
import type { BreadcrumbList, FAQPage, Service } from "schema-dts";

const pricingPlans = [
  ...photoPackages.map(({ name, hours, price }) => {
    const duration = `${hours} ${hours === 2 ? "uri" : "ure"}`;
    const album = hours >= 3 ? "malim spominskim albumom, " : "";
    return {
      name: `${name} (${duration})`,
      price,
      description: `${duration} najema photo bootha z neomejenim tiskom, rekviziti, personaliziranim okvirjem, ${album}operaterjem in digitalno galerijo.`,
    };
  }),
  {
    name: "Basic + QR galerija",
    price: photoPackages[0].price + photoBoothQrGalleryPrice,
    description: "2 uri najema photo bootha in QR galerija dogodka za zbiranje fotografij gostov.",
  },
];

export function PhotoBoothSchema({ city }: { city?: PhotoBoothCity }) {
  const url = "https://www.eventaj.si" + (city?.href ?? "/photo-booth");
  return (
    <>
      <JsonLd<Service>
        item={{
          "@context": "https://schema.org",
          "@type": "Service",
          name: city ? `Photo booth najem ${city.name}` : "Photo booth najem",
          url,
          provider: {
            "@type": "LocalBusiness",
            "@id": "https://www.eventaj.si/#business",
            name: "Eventaj.si",
            url: "https://www.eventaj.si",
            image: "https://www.eventaj.si/application/logo.svg",
            email: "info@eventaj.si",
            telephone: "+386 31 285 143",
            address: {
              "@type": "PostalAddress",
              addressCountry: "SI",
              addressLocality: "Lenart v Slovenskih goricah",
              addressRegion: "Štajerska",
              postalCode: "2230",
              streetAddress: "Slomškova ulica 1",
            },
          },
          areaServed: city
            ? [
                { "@type": "City", name: city.name },
                ...city.regions.map((name) => ({ "@type": "AdministrativeArea" as const, name })),
              ]
            : "Slovenija",
          aggregateRating: eventajAggregateRating,
          description: city?.serviceDescription ??
            "Profesionalni najem photo bootha za poroke, poslovne dogodke, festivale in zabave po vsej Sloveniji. Vključuje operaterja, rekvizite, personalizirane predloge in takojšnje tiskanje fotografij.",
          offers: {
            "@type": "AggregateOffer",
            lowPrice: String(photoPackages[0].price),
            highPrice: String(photoPackages[photoPackages.length - 1].price),
            priceCurrency: "EUR",
            availability: "https://schema.org/InStock",
            priceValidUntil,
          },
          serviceType: "Photo Booth Rental",
          category: ["Photo Booth", "Event Services", "Photography Services"],
          hasOfferCatalog: {
            "@type": "OfferCatalog",
            name: "Photo Booth paketi",
            itemListElement: pricingPlans.map((plan) => ({
              "@type": "Offer",
              name: plan.name,
              price: String(plan.price),
              priceCurrency: "EUR",
              description: plan.description,
            })),
          },
        }}
      />
      <JsonLd<BreadcrumbList>
        item={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Domov", item: "https://www.eventaj.si" },
            { "@type": "ListItem", position: 2, name: "Photo booth", item: "https://www.eventaj.si/photo-booth" },
            ...(city ? [{ "@type": "ListItem" as const, position: 3, name: city.name, item: url }] : []),
          ],
        }}
      />
      <JsonLd<FAQPage> item={buildFaqPageSchema(city?.faq)} />
    </>
  );
}
