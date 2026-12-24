import { getAlbumPriceLabel } from "@/content/eventaj/album-pricing";
import { booth360Packages, photoPackages } from "@/content/eventaj/data";
import { photoEventCards } from "@/content/eventaj/event-pages";
import type { PhotoBoothCity } from "@/content/eventaj/photo-booth-cities";
import { photoBoothQrGalleryPrice, qrGalleryPrice } from "@/content/eventaj/qr-gallery-pricing";
import { MapPin, Printer, UserCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PhotoBoothSchema } from "../photo-booth-schema";
import { PhotoBoothHero } from "./photo-booth-hero";
import { RedesignFaq } from "./redesign-faq";
import { RedesignClosing } from "./redesign-footer";
import { RedesignReviews } from "./redesign-reviews";
import { EventCardGrid, FeatureList, PackageCards, SectionHead, SpecList } from "./service-sections";

export function cityMetadata({ title, description, href }: PhotoBoothCity): Metadata {
  const url = "https://www.eventaj.si" + href;
  const images = ["/og/eventaj-og.jpg"];
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, images, type: "website", siteName: "Eventaj.si", locale: "sl_SI" },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

function CityPackages({ city }: { city: PhotoBoothCity }) {
  return (
    <section id="paketi" aria-labelledby="packages-title" className="ev-blush-bg py-24 md:py-36">
      <div className="ev-wrap">
        <SectionHead
          id="packages-title"
          title={<>Paketi in cene za <em>{city.name === "Ljubljana" ? "Ljubljano" : city.name}</em></>}
          lede="Akontacije ni. Celoten znesek poravnaš po predračunu najkasneje 72 ur pred dogodkom. Podjetja lahko plačajo po dogodku na podlagi računa, morebitno varščino pa vnaprej. DDV se ne obračuna."
        />
        <PackageCards packages={photoPackages} type="Photo Booth" qrPrice={photoBoothQrGalleryPrice} />
        <div className="mt-14 grid gap-6 border-t ev-rule pt-8 lg:grid-cols-3">
          <h3 className="ev-display text-[28px]">Dodatki za dogodek {city.inCity}</h3>
          <div className="grid gap-3 text-[16px] leading-relaxed lg:col-span-2">
            <p>
              Dodatna ura Photo Bootha stane 60 €. Za <Link href="/qr-galerija" className="ev-link">QR galerijo</Link>{" "}
              doplačaš {photoBoothQrGalleryPrice} € ob najemu ali {qrGalleryPrice} € samostojno. Za počasne videoposnetke
              izberi <Link href="/360-photo-booth" className="ev-link">360° Photo Booth</Link> od {booth360Packages[0].price} € za 2 uri.
            </p>
            {city.name === "Maribor" ? (
              <p>
                Za sprejem lahko najameš do 17 <Link href="/oprema-za-dogodke/najem-stojecih-miz" className="ev-link">stoječih barskih miz</Link>{" "}
                po 12,50 € na mizo na dan s prtom. Dostavljamo od 5 miz naprej.
              </p>
            ) : (
              <p>
                Veliki album je na voljo ob najemu za 2 uri ({getAlbumPriceLabel(2, "large")}) ali za 3 oziroma 4 ure ({getAlbumPriceLabel(3, "large")}).
                {city.name === "Ljubljana" && " Za 40 € izdelamo tudi 10 lesenih tablic z napisi po tvoji izbiri."}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export function CityPhotoBoothPage({ city }: { city: PhotoBoothCity }) {
  const [before, after] = city.heading.split(city.name);
  return (
    <>
      <PhotoBoothSchema city={city} />
      <PhotoBoothHero
        copy={{
          h1: city.heading,
          title: <>{before}<em>{city.name}</em>{after}</>,
          lede: city.intro,
          cityCta: `Preveri prost termin ${city.inCity}`,
        }}
      />
      <FeatureList
        id="local-benefits"
        title={city.benefitsTitle}
        icons={[MapPin, Printer, UserCheck]}
        items={[
          city.localBenefit,
          {
            title: "Neomejen tisk v nekaj sekundah",
            desc: "Fotoaparat DSLR in studijska osvetlitev poskrbita za ostre fotografije. Na okvir dodamo imena, datum ali logotip podjetja.",
          },
          {
            title: "Operater od prve do zadnje fotografije",
            desc: "Naša ekipa postavi opremo, pomaga gostom z rekviziti in poskrbi za tisk. V 48 urah prejmeš še zasebno galerijo vseh fotografij.",
          },
        ]}
      />
      <CityPackages city={city} />
      <SpecList
        id="local-transport"
        title={<>Prevoz in postavitev <em>{city.inCity}</em> z okolico</>}
        items={[
          { label: "Potni stroški", value: city.transport, icon: "truck" },
          { label: "Območje", value: city.area, icon: "space" },
          { label: "Priprava prostora", value: "Za postavitev potrebujemo približno 2,5 × 2 m ravnih tal in bližnjo električno vtičnico. Pridemo 30–45 minut pred začetkom najema.", icon: "setup" },
        ]}
      />
      <EventCardGrid
        id="local-events"
        className="ev-blush-bg"
        title={<>Photo Booth za dogodke <em>{city.inCity}</em></>}
        cards={photoEventCards.map((card) => ({ ...card, desc: city.eventDescriptions[card.title] }))}
      />
      <RedesignReviews />
      <RedesignFaq
        title={<>Pogosta vprašanja — <em>Photo booth {city.name}</em></>}
        items={city.faq}
        moreLink={{ href: "/photo-booth", label: "Photo booth najem" }}
      />
      <RedesignClosing type="Photo Booth" cityTitle={city.closing} />
    </>
  );
}
