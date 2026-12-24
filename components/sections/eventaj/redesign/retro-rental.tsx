import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { retroPhoto, retroVideo } from "@/content/eventaj/retro";
import { PhotoBoothHero, type ServiceHeroCopy } from "./photo-booth-hero";
import { PhotoLightboxGrid } from "./photo-lightbox-grid";
import { RedesignFaq } from "./redesign-faq";
import { RedesignClosing } from "./redesign-footer";
import { SectionHead, SpecList } from "./service-sections";

const origin = "https://www.eventaj.si";
const photos = {
  foto: "Svatinja fotografira s fotoaparatom Camp Snap CS-PRO",
  miza: "Pet retro fotoaparatov na pogrnjeni poročni mizi",
  iskalo: "Fotoaparat Camp Snap CS-PRO z bliskavico in iskalom",
  svatje: "Trije svatje nazdravljajo ob večerji",
  film: "Ženin med snemanjem z retro kamero",
  kamera: "Nevesta skozi iskalo ročne kamere snema svate na plesišču",
  paket: "Retro kamera s paščkom in pomnilniško kartico v odprtem kovčku",
  ples: "Prvi ples mladoporočencev ob sončnem zahodu",
};
type Photo = keyof typeof photos;
type Rental = typeof retroPhoto | typeof retroVideo;
type Pair = [string, string];
const image = (name: Photo) => ({ src: `/application/retro/${name}.webp`, alt: photos[name] });

export function retroMetadata(service: Rental, title: string, description: string) {
  const url = origin + service.path;
  const share = "/application/retro/" + (service === retroPhoto ? "foto" : "film") + "-share.jpg";
  return {
    title, description, alternates: { canonical: url },
    openGraph: {
      title, description, url, type: "website", locale: "sl_SI", siteName: "Eventaj.si",
      images: [{ url: share, width: 1200, height: 630, alt: service.name }],
    },
    twitter: { card: "summary_large_image", title, description, images: [share] },
    other: { "page-type": "service", "site-kind": "other" },
  } satisfies Metadata;
}

export function RetroIntro({ service, copy, faq }: { service: Rental; copy: ServiceHeroCopy; faq: Pair[] }) {
  const video = service === retroVideo;
  const names: Photo[] = video ? ["film", "kamera", "paket", "ples"] : ["foto", "miza", "iskalo", "svatje"];
  const slides = names.map((name) => ({
    src: image(name).src, label: photos[name], position: "50% 45%",
  }));
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service", name: copy.h1, description: copy.lede, url: origin + service.path,
        image: origin + slides[0].src, areaServed: "SI",
        provider: { "@type": "Organization", name: "Eventaj.si", url: origin },
      },
      {
        "@type": "FAQPage",
        mainEntity: faq.map(([name, text]) => ({
          "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text },
        })),
      },
    ],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <PhotoBoothHero
        copy={copy}
        rental={{
          slides, type: service.name, price: video ? retroVideo.packages[0].price : retroPhoto.price,
          priceLabel: video ? "Okvirno od" : "5 fotoaparatov okvirno",
          note: "Najem po vsej Sloveniji. Pisna ponudba v 24 urah.",
        }}
      />
    </>
  );
}

export function RetroGallery({ names, title, lede }: { names: Photo[]; title: React.ReactNode; lede: string }) {
  return (
    <section className="ev-dark ev-wine-bg py-24 md:py-32" aria-labelledby="utrinki">
      <div className="ev-wrap">
        <SectionHead id="utrinki" dark title={title} lede={lede} />
        <PhotoLightboxGrid
          photos={names.map(image)}
          className="mt-14 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5"
          itemClassNames={[
            "col-span-2 aspect-[4/3] rounded-[20px] md:row-span-2",
            "aspect-square rounded-[20px] md:aspect-auto",
            "aspect-square rounded-[20px] md:aspect-auto",
            "hidden",
          ]}
          sizes="(max-width: 767px) 92vw, 60vw"
        />
        <p className="mt-4 text-sm text-[var(--ev-mist)]">Fotografije so ilustrativne.</p>
      </div>
    </section>
  );
}

export function RetroPricing({ title, lede, deposit, children }: { title: React.ReactNode; lede: string; deposit: string; children: React.ReactNode }) {
  return (
    <section id="paketi" aria-labelledby="cene" className="ev-blush-bg scroll-mt-20 py-24 md:py-36">
      <div className="ev-wrap">
        <SectionHead id="cene" title={title} lede={lede} />
        {children}
        <p className="mt-8 max-w-[72ch] text-[15px]">
          {deposit}{" "}
          <Link href="/pogoji-uporabe#retro-najem" className="underline underline-offset-4">Pogoji najema</Link>
        </p>
        <p className="mt-3 max-w-[72ch] text-[15px] text-[var(--ev-stone)]">
          Cene za sezono 2027 so okvirne. Končno ceno in pogoje prevzema ali pošiljanja potrdimo v pisni ponudbi.
        </p>
      </div>
    </section>
  );
}

export function RetroDetails({ service, faq, steps }: { service: Rental; faq: Pair[]; steps: Pair[] }) {
  const video = service === retroVideo;
  const related = video ? retroPhoto : retroVideo;
  return (
    <>
      <SpecList
        id="potek"
        title={<>Od rezervacije <em>{video ? "do filma" : "do galerije"}</em></>}
        items={steps.map(([label, value], i) => ({
          label, value, icon: ["clock", "truck", video ? "video" : "gallery", "share"][i],
        }))}
      />
      <section className="ev-wrap border-t ev-rule py-16 md:py-24" aria-labelledby="skupaj">
        <SectionHead
          id="skupaj"
          title={<>Fotografije in film <em>z iste poroke</em></>}
          lede="Priče lahko snemajo priprave, medtem ko svatje fotografirajo za mizami. V povpraševanju nam dopišite, če želite oboje."
        />
        <ul className="mt-9 flex flex-wrap gap-x-10 gap-y-3">
          {[
            [related.path, related.name],
            ["/qr-galerija/poroka", "QR galerija za telefone gostov"],
            ["/photo-booth-za-poroko", "Photo Booth za poroko"],
            ["/360-photo-booth", "360° Booth"],
            video ? ["/fotografiranje-dogodkov", "Fotografiranje dogodkov"] : ["/oprema-za-dogodke/knjiga-gostov-v-okvirju", "Knjiga gostov v okvirju"],
          ].map(([href, label]) => (
            <li key={href}><Link href={href} className="ev-link min-h-11">{label}<ArrowRight aria-hidden size={16} /></Link></li>
          ))}
        </ul>
      </section>
      <RedesignFaq formal items={faq.map(([q, a]) => ({ q, a }))} moreLink={{ href: related.path, label: related.name }} />
      <RedesignClosing formal type={service.name} />
    </>
  );
}
