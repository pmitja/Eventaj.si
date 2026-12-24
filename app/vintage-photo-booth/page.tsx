import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookHeart, Images, Palette, Printer, UserCheck, Users } from "lucide-react";
import { packagePrices } from "@/components/inquiry/inquiry-price";
import { PhotoBoothHero } from "@/components/sections/eventaj/redesign/photo-booth-hero";
import { PhotoLightboxGrid } from "@/components/sections/eventaj/redesign/photo-lightbox-grid";
import { RedesignFaq } from "@/components/sections/eventaj/redesign/redesign-faq";
import { RedesignClosing } from "@/components/sections/eventaj/redesign/redesign-footer";
import {
  FeatureList,
  PackageCards,
  SectionHead,
  SpecList,
} from "@/components/sections/eventaj/redesign/service-sections";
import { VisualComparison } from "@/components/sections/eventaj/redesign/visual-comparison";
import { photoBoothQrGalleryPrice } from "@/content/eventaj/qr-gallery-pricing";
import { vintageFaq as faq, vintageTravel as travel } from "@/content/eventaj/service-faq";
import { vintageExtendedPrints, vintageExtraHourPrice, vintageInquiryType, vintagePackages, vintagePath } from "@/content/eventaj/vintage";

const title = "Vintage Photo Booth: zaprta foto kabina z zaveso | Eventaj";
const description =
  "Zaprta retro foto kabina z zaveso za 2 osebi, foto trakovi in poročnim albumom. Urni ali celodnevni najem po vsej Sloveniji. Novost 2027.";
const url = `https://www.eventaj.si${vintagePath}`;
const share = "/application/vintage/share.jpg";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: {
    title,
    description,
    url,
    type: "website",
    locale: "sl_SI",
    siteName: "Eventaj.si",
    images: [{ url: share, width: 1200, height: 630, alt: vintageInquiryType }],
  },
  twitter: { card: "summary_large_image", title, description, images: [share] },
  other: { "page-type": "service", "site-kind": "other" },
};

const [standard, , day] = vintagePackages;
const price = (amount: number) => `${amount.toLocaleString("sl-SI", { useGrouping: true })} €`;
const steps = [
  [
    "Povpraševanje in ponudba",
    "Pošljete datum in kraj dogodka. V 24 urah prejmete pisno ponudbo z izračunanimi potnimi stroški.",
  ],
  [
    "Grafika po meri",
    "Skupaj pripravimo grafiko za foto trakove ali velike fotografije z imeni, datumom ali logotipom podjetja.",
  ],
  [
    "Dostava in postavitev",
    "Asistent pred začetkom pripelje kabino, nastavi osvetlitev in preveri tiskalnik. Med dogodkom skrbi za papir in pomaga gostom.",
  ],
  [
    "Fotografiranje in galerija",
    "Gostje se fotografirajo v dvoje in sproti polnijo album. Po dogodku opremo pospravimo in vam pošljemo vse digitalne fotografije.",
  ],
];

const schema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Service",
      name: vintageInquiryType,
      description,
      url,
      image: `https://www.eventaj.si${share}`,
      areaServed: "SI",
      provider: { "@type": "Organization", name: "Eventaj.si", url: "https://www.eventaj.si" },
      offers: vintagePackages.map((item) => ({
        "@type": "Offer", name: item.name, price: item.price, priceCurrency: "EUR", url: `${url}#paketi`,
      })),
    },
    {
      "@type": "FAQPage",
      mainEntity: faq.map(([name, text]) => ({
        "@type": "Question",
        name,
        acceptedAnswer: { "@type": "Answer", text },
      })),
    },
  ],
};

const photos = {
  kabina: "Zaprta kabina z lesenimi stranicami in svetlo zaveso",
  par: "Mladoporočenca v zaprti leseni foto kabini",
  izpis: "Dvig sveže natisnjenega foto traku iz kabine",
  album: "Poročni album s foto trakovi in osebnimi posvetili",
  prijateljici: "Črno-beli posnetek prijateljic za zaveso",
  gostje: "Pet črno-belih portretov svatov in mladoporočencev",
  zabava: "Gostje poslovnega dogodka si ogledujejo foto trak ob kabini",
  detajl: "Roka zagrinja platneno zaveso kabine",
  trak: "Črno-beli foto trak s tremi portreti mladoporočencev",
};

type Photo = keyof typeof photos;
const image = (name: Photo) => ({ src: `/application/vintage/${name}.webp`, alt: photos[name] });
const slides = (["kabina", "par", "izpis", "prijateljici", "album"] as const).map((name) => ({
  src: name === "kabina" ? "/application/vintage/kabina-mobile.webp" : image(name).src,
  label: photos[name],
  position: name === "par" ? "50% 33%" : "50% 50%",
}));

const features = [
  {
    title: "Fotografiranje v dvoje",
    desc: "Za platneno zaveso je prostor za dve osebi. Tudi gostje, ki neradi pozirajo pred polno dvorano, se tu hitro sprostijo.",
  },
  {
    title: "Takojšnji tisk",
    desc: "Po vsakem fotografiranju iz kabine prideta dva foto trakova ali velika fotografija.",
  },
  { title: "Grafika po meri", desc: "Na izpise dodamo vajini imeni in datum poroke ali logotip podjetja." },
  {
    title: "Album s posvetili",
    desc: "Ob kabini pripravimo knjigo gostov, lepilo in pisala. Album se polni sproti, od prvega posnetka do zadnjega plesa.",
  },
  {
    title: "Asistent na dogodku",
    desc: "Naš asistent pripelje in postavi kabino, poskrbi za osvetlitev in papir ter pomaga gostom.",
  },
  { title: "Digitalna galerija", desc: "Po dogodku vam pošljemo vse posnetke iz kabine v digitalni obliki." },
];

const cards = vintagePackages.map((item) => ({
  ...item,
  featured: item.includesQr,
  badge: "Z QR galerijo",
  tagline:
    item === day
      ? "Od popoldanske dobrodošlice do zadnjega plesa."
      : item.includesQr
        ? "V galeriji zberete tudi fotografije s telefonov gostov."
        : "Za nekaj ur fotografiranja med praznovanjem.",
  features: [
    item === day ? "Do 800 foto trakov ali 400 velikih fotografij" : "Do 300 tiskov: foto trakovi ali velike fotografije",
    "Grafika po meri in rekviziti",
    "Album, pisala in lepilo",
    "Asistent in digitalna galerija",
  ],
}));

const gallery: Photo[] = ["par", "prijateljici", "izpis", "gostje", "kabina", "trak", "album", "zabava", "detajl"];

function VintageGallery() {
  return (
    <section className="ev-dark ev-wine-bg py-24 md:py-32" aria-labelledby="izkusnja">
      <div className="ev-wrap">
        <SectionHead
          id="izkusnja"
          dark
          title={
            <>
              Za zaveso <em>sta sama.</em>
            </>
          }
          lede="Ko zagrneta zaveso, popusti trema. Kamera naredi serijo posnetkov, nekaj sekund pozneje pa v rokah že držita svoj foto trak."
        />
        <PhotoLightboxGrid
          photos={gallery.map(image)}
          className="mt-14 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5"
          itemClassNames={[
            "col-span-2 aspect-[5/4] rounded-[20px] md:col-span-1 md:aspect-[4/5] [&_img]:object-[50%_35%]",
            "aspect-[4/5] rounded-[20px]",
            "aspect-[4/5] rounded-[20px]",
            "col-span-full aspect-[4/1] rounded-[12px]",
            ...gallery.slice(4).map(() => "hidden"),
          ]}
          sizes="(max-width: 767px) 92vw, (max-width: 1440px) 33vw, 480px"
        />
      </div>
    </section>
  );
}

function Occasions() {
  return (
    <section className="py-24 md:py-36" aria-labelledby="dogodki">
      <div className="ev-wrap">
        <h2 className="ev-display ev-h2" id="dogodki">
          Foto kabina za <em>vaš dogodek</em>
        </h2>
        <div className="mt-12 grid gap-12 md:grid-cols-2 md:gap-6">
          {(
            [
              [
                "album",
                "Poroke in zasebne zabave",
                "En trak za goste, drugi za vaju. Gostje ga prilepijo v album in dopišejo kratko misel. Na koncu večera vaju čaka knjiga spominov.",
                "/photo-booth-za-poroko",
                "Photo Booth za poroko",
              ],
              [
                "zabava",
                "Podjetja, sejmi in promocije",
                "Na poslovnih zabavah, otvoritvah in sejmih izpise prilagodimo barvam podjetja in dodamo logotip ali ime dogodka. Gostje odnesejo fotografijo domov ali v pisarno.",
                "/photo-booth-za-poslovni-dogodek",
                "Photo Booth za podjetja",
              ],
            ] as const
          ).map(([photo, name, text, href, link]) => (
            <article key={photo} className="flex flex-col items-start">
              <PhotoLightboxGrid
                photos={[image(photo)]}
                className="w-full"
                itemClassNames={["aspect-[3/2] rounded-[20px]"]}
                sizes="(max-width: 767px) 92vw, 45vw"
              />
              <h3 className="ev-display mt-7 text-[clamp(26px,2.4vw,36px)]">{name}</h3>
              <p className="mb-5 mt-4 max-w-[55ch] text-[var(--ev-stone)]">{text}</p>
              <Link href={href} className="ev-link mt-auto">
                {link}
                <ArrowRight aria-hidden size={16} />
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Packages() {
  return (
    <section id="paketi" aria-labelledby="vintage-packages" className="ev-blush-bg scroll-mt-20 py-24 md:py-36">
      <div className="ev-wrap">
        <SectionHead
          id="vintage-packages"
          title={
            <>
              Paketi in cene <em>za 2027</em>
            </>
          }
          lede={`Paket Premium vključuje štiri ure in QR galerijo. Vsaka dodatna ura stane ${price(vintageExtraHourPrice)}, pri najemu za 5 ur ali več pa je vključenih ${vintageExtendedPrints}.`}
        />
        <PackageCards packages={cards} type={vintageInquiryType} qrPrice={photoBoothQrGalleryPrice} />
        <ul className="mt-14 grid gap-x-8 border-t ev-rule text-[15px] md:grid-cols-2">
          {[
            ["Vsaka dodatna ura pri paketu Premium", price(vintageExtraHourPrice)],
            [
              <Link key="qr" href="/qr-galerija" className="underline underline-offset-4">
                Eventaj QR galerija
              </Link>,
              `${photoBoothQrGalleryPrice} €`,
            ],
            [
              <Link
                key="mize"
                href="/oprema-za-dogodke/najem-stojecih-miz"
                className="underline underline-offset-4"
              >
                Stoječe barske mize s prtom
              </Link>,
              "12,50 € / mizo na dan",
            ],
          ].map(([label, amount]) => (
            <li key={String(amount)} className="flex items-baseline justify-between gap-4 border-b ev-rule py-4">
              <span>{label}</span>
              <span className="ev-display ev-price ev-tabular text-right text-[19px]">{amount}</span>
            </li>
          ))}
        </ul>
        <p className="mt-8 max-w-[80ch] text-[15px] text-[var(--ev-stone)]">
          {travel} Eventaj.si (MIPA, Mitja Pak s.p.) ni zavezanec za DDV.
        </p>
      </div>
    </section>
  );
}

export default function VintagePhotoBooth() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <PhotoBoothHero
        rental={{ slides, type: vintageInquiryType, price: standard.price, priceLabel: "Paketi od", badge: "Novost 2027", note: "Postavitev po vsej Sloveniji. Pisna ponudba v 24 urah." }}
        copy={{
          h1: "Vintage Photo Booth, zaprta foto kabina z zaveso za dve osebi",
          title: (
            <>
              Vintage <em className="block">Photo Booth</em>
            </>
          ),
          lede: "Zaprta retro foto kabina z zaveso za dve osebi. V nekaj sekundah dobita foto trak za domov in še enega za poročni album.",
        }}
      />
      <FeatureList
        id="vintage-features"
        title={
          <>
            Kaj dobite z <em>vintage kabino?</em>
          </>
        }
        items={features}
        icons={[Users, Printer, Palette, BookHeart, UserCheck, Images]}
      />
      <VintageGallery />
      <Occasions />
      <Packages />
      <SpecList
        id="potek"
        title={
          <>
            Od povpraševanja <em>do albuma</em>
          </>
        }
        items={steps.map(([label, value], i) => ({
          label,
          value,
          icon: ["clock", "brush", "truck", "gallery"][i],
        }))}
      />
      <VisualComparison
        heading={
          <>
            Vintage, klasični Photo Booth ali <em>360° Booth?</em>
          </>
        }
        badge="Novost 2027"
        products={[
          {
            title: vintageInquiryType,
            image: "/application/vintage/kabina-mobile.webp",
            price: price(standard.price),
            unit: "za 3 ure",
            action: { label: "Preveri termin", inquiry: vintageInquiryType },
          },
          {
            title: "Klasični Photo Booth",
            image: "/application/wedding-photos/alja-in-rene.webp",
            position: "52% 50%",
            price: price(packagePrices.photo["2"]),
            unit: "za 2 uri",
            action: { label: "Poglej Photo Booth", href: "/photo-booth" },
          },
          {
            title: "360° Booth",
            image: "/application/360-photo-booth-videos/posters/video-7.webp",
            position: "50% 32%",
            price: price(packagePrices["360"]["2"]),
            unit: "za 2 uri",
            action: { label: "Poglej 360° Booth", href: "/360-photo-booth" },
          },
        ]}
        rows={[
          ["Zasnova", "Zaprta kabina z zaveso", "Odprto stojalo z ozadjem", "Odprta platforma z vrtljivo kamero"],
          ["Število oseb", "2 osebi", "Do 8 oseb", "1 do 4 osebe"],
          [
            "Kaj dobijo gostje",
            "Foto trakove ali velike fotografije in digitalne slike",
            "Takojšnji tisk in digitalne slike",
            "Počasne videoposnetke z učinki",
          ],
          [
            "Najprimernejše za",
            "Poroke in fotografije v dvoje",
            "Večje skupine, rojstne dneve in poslovne dogodke",
            "Zabave s plesom, promocije in zaključke leta",
          ],
        ]}
      />
      <RedesignFaq
        formal
        items={faq.map(([q, a]) => ({ q, a }))}
        moreLink={{ href: "/nasveti/foto-box-photo-booth-foto-stojnica", label: "Več o razlikah med kabinami" }}
      />
      <RedesignClosing formal type={vintageInquiryType} />
    </>
  );
}
