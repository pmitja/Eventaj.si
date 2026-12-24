import { getAlbumPriceLabel } from "@/content/eventaj/album-pricing";
import { backdrops } from "@/content/eventaj/backgrounds";
import { booth360Packages, faqItems, photoFeatures, photoPackages, photoSpecs } from "@/content/eventaj/data";
import { photoEventCards } from "@/content/eventaj/event-pages";
import { photoBoothQrGalleryPrice } from "@/content/eventaj/qr-gallery-pricing";
import { vintageInquiryType, vintagePackages, vintagePath } from "@/content/eventaj/vintage";
import {
  Crown,
  Glasses,
  Images,
  Infinity as InfinityIcon,
  type LucideIcon,
  MessageSquareQuote,
  Palette,
  PenLine,
  Truck,
  UserCheck,
} from "lucide-react";
import Image from "next/image";
import { VisualComparison } from "./visual-comparison";
import { PhotoBoothLocations } from "./photo-booth-locations";
import { RedesignFaq } from "./redesign-faq";
import { RedesignClosing } from "./redesign-footer";
import { RedesignReviews } from "./redesign-reviews";
import { PhotoBoothHero, type ServiceHeroCopy } from "./photo-booth-hero";
import { ClientMarquee } from "./client-marquee";
import { PrintWall } from "./print-wall";
import { EventCardGrid, FeatureList, PackageCards, QrGalleryUpsell, SectionHead, SpecList } from "./service-sections";

const BASE_PRICE = photoPackages[0].price;

const featureIcons: ReadonlyArray<LucideIcon> = [InfinityIcon, UserCheck, Palette, Glasses, Images, Truck];

const albums = [
  { size: "small", name: "Mali album", image: "/application/mali-album.webp" },
  { size: "large", name: "Veliki album", image: "/application/veliki-album.webp" },
] as const;

const props = [
  {
    Icon: Glasses,
    title: "Očala",
    text: "Srčkasta, zvezdasta, retro in čisto nora očala za vsak okus.",
    image: { src: "/application/birthday-parties/20260609_172305184.webp", alt: "Par s srčkastimi očali pred rožnato bleščečo steno", position: "50% 40%" },
  },
  {
    Icon: Crown,
    title: "Klobuki",
    text: "Bleščeči klobuki v rdeči, modri, zlati in srebrni barvi.",
    image: { src: "/application/hero-collage/doba-35.webp", alt: "Gostje z rdečim bleščečim klobukom in rekviziti v foto boxu", position: "45% 30%" },
  },
  {
    Icon: MessageSquareQuote,
    title: "Tablice z napisi",
    text: "Lesene tablice s šaljivimi napisi, ki jih gostje dvignejo pred kamero.",
    image: { src: "/application/wedding-photos/20260530_171815397.webp", alt: "Par z lesenima tablicama z napisi v foto boxu na poroki", position: "50% 45%" },
  },
  {
    Icon: PenLine,
    title: "Personalizirane tablice",
    text: "Tablice z vašim besedilom ali logotipom izdelamo po naročilu.",
    price: "10 kosov za 40 €",
    image: { src: "/application/photo-booth-hero/20260627_214353381.webp", alt: "Svatje z lesenimi tablicami in personaliziranim poročnim tiskom", position: "50% 40%" },
  },
] as const;

// Every backdrop we bring: 3 × 3 on phones and tablets; five, then four, centred on wide screens.
function Backdrops() {
  return (
    <section aria-labelledby="pb-backdrops-title" className="ev-blush-bg py-24 md:py-32">
      <div className="ev-wrap">
        <SectionHead
          id="pb-backdrops-title"
          alignTop
          title={
            <>
              Ozadje po tvoji <em>izbiri</em>
            </>
          }
          lede="Izberi ozadje, ki se ujema s tvojim dogodkom. Odločiš se lahko tudi kasneje, v obrazcu s podatki o dogodku."
        />

        <ul className="mt-14 flex flex-wrap justify-center gap-3 md:mt-16 lg:gap-4">
          {backdrops.map((backdrop) => (
            <li
              key={backdrop.title}
              className="flex w-[calc((100%-1.5rem)/3)] flex-col overflow-hidden rounded-[16px] bg-[var(--ev-white)] lg:w-[calc((100%-4rem)/5)]"
            >
              <div className="ev-photo relative aspect-[4/5] lg:aspect-square">
                <Image
                  src={backdrop.image}
                  alt=""
                  fill
                  sizes="(max-width: 1023px) 31vw, 250px"
                  className="object-cover"
                />
              </div>
              <p className="ev-display px-3 py-3 text-[14px] leading-tight sm:text-[16px] lg:px-4 lg:text-[17px]">
                {backdrop.title.replace(" ozadje", "")}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Props() {
  return (
    <section aria-labelledby="pb-props-title" className="ev-dark ev-wine-bg py-24 md:py-32">
      <div className="ev-wrap">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <h2 id="pb-props-title" className="ev-display ev-h2 lg:col-span-7">
            Rekviziti, ki dopolnijo <em>sliko</em>
          </h2>
          <p className="ev-lede text-[var(--ev-mist)] lg:col-span-4 lg:col-start-9">
            Gostje izberejo očala, klobuk ali tablico in vsaka fotografija dobi svoj značaj.
          </p>
        </div>

        <ul className="mt-14 grid gap-3 sm:grid-cols-2 md:mt-16 lg:grid-cols-4">
          {props.map(({ Icon, title, text, image, ...rest }) => (
            <li key={title} className="flex flex-col overflow-hidden rounded-[20px] bg-[var(--ev-night)]">
              <div className="ev-photo relative aspect-[4/3]">
                <Image
                  src={image.src}
                  alt={image.alt}
                  fill
                  sizes="(max-width: 639px) 92vw, (max-width: 1023px) 46vw, 330px"
                  className="object-cover"
                  style={{ objectPosition: image.position }}
                />
              </div>
              <div className="flex flex-1 flex-col p-6">
                <h3 className="ev-display flex items-center gap-3 text-[24px]">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--ev-champagne)] text-[var(--ev-night)]">
                    <Icon aria-hidden="true" strokeWidth={1.75} className="h-5 w-5" />
                  </span>
                  {title}
                </h3>
                <p className="mt-4 text-[15px] leading-relaxed text-[var(--ev-mist)]">{text}</p>
                {"price" in rest && (
                  <p className="mt-auto pt-5">
                    <span className="ev-tag text-[17px]">{rest.price}</span>
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Packages() {
  return (
    <section id="cenik" aria-labelledby="pb-packages-title" className="ev-blush-bg py-24 md:py-36">
      <div className="ev-wrap">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <h2 id="pb-packages-title" className="ev-display ev-h2 lg:col-span-7">
            Paketi za vsak tip <em>dogodka</em>
          </h2>
          <p className="ev-lede text-[var(--ev-stone)] lg:col-span-4 lg:col-start-9">
            Transparentne cene brez nepričakovanih doplačil.
          </p>
        </div>

        <PackageCards packages={photoPackages} type="Photo Booth" qrPrice={photoBoothQrGalleryPrice} />

        <div id="albumi" className="mt-24 grid gap-12 md:mt-32 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-4">
            <h3 className="ev-display text-[clamp(30px,3vw,44px)]">
              Spominski <em>album</em>
            </h3>
            <p className="mt-5 max-w-[42ch] text-[16px] leading-relaxed text-[var(--ev-stone)]">
              Natisnjene fotografije z dogodka zberi v albumu. Izbereš lahko mali ali veliki album,
              oba sta na voljo v črni in beli barvi.
            </p>
            <p className="mt-3 max-w-[42ch] text-[14px] leading-relaxed text-[var(--ev-stone)]">
              Pri paketih s 3 ali 4 urami je mali album že vključen. Velikost in barvo izbereš ob
              povpraševanju.
            </p>
          </div>
          <div className="grid gap-10 md:grid-cols-2 md:gap-5 lg:col-span-8">
            {albums.map((album) => (
              <article key={album.size}>
                <div className="ev-photo">
                  <Image
                    src={album.image}
                    alt={`${album.name} v črni in beli barvi s spiralno vezavo`}
                    width={1448}
                    height={1086}
                    sizes="(max-width: 767px) 92vw, 440px"
                    className="aspect-[4/3] w-full object-cover"
                  />
                </div>
                <div className="mt-5 flex items-baseline justify-between gap-3">
                  <h4 className="ev-display text-[25px]">{album.name}</h4>
                  <span className="text-[14px] text-[var(--ev-stone)]">Črn ali bel</span>
                </div>
                <dl className="ev-tabular mt-4 border-t ev-rule text-[15px]">
                  <div className="flex justify-between gap-4 border-b ev-rule py-3">
                    <dt className="text-[var(--ev-stone)]">Photo Booth · 2 uri</dt>
                    <dd className="ev-price font-medium">{getAlbumPriceLabel(2, album.size)}</dd>
                  </div>
                  <div className="flex justify-between gap-4 border-b ev-rule py-3">
                    <dt className="text-[var(--ev-stone)]">Photo Booth · 3 ali 4 ure</dt>
                    <dd className="ev-price font-medium">{album.size === "small" ? "Vključen v paket" : getAlbumPriceLabel(3, album.size)}</dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
        </div>

        <p className="mt-14 text-[14px] text-[var(--ev-stone)]">
          Dodatne ure: +60 €/h (Photo Booth), +80 €/h (360° Booth). Prevoz in posebne zahteve
          potrdimo v končni ponudbi.
        </p>
      </div>
    </section>
  );
}

function Comparison() {
  return (
    <VisualComparison
      heading={<>Klasični Photo Booth, 360° Booth ali <em>Vintage?</em></>}
      products={[
        {
          title: "Klasični Photo Booth",
          image: "/application/wedding-photos/alja-in-rene.webp",
          position: "52% 50%",
          price: `${BASE_PRICE} €`,
          unit: "za 2 uri",
          action: { label: "Preveri termin", inquiry: "Photo Booth" },
        },
        {
          title: "360° Booth",
          image: "/application/360-photo-booth-videos/posters/video-7.webp",
          position: "50% 32%",
          price: `${booth360Packages[0].price} €`,
          unit: "za 2 uri",
          action: { label: "Poglej 360° Booth", href: "/360-photo-booth" },
        },
        {
          title: vintageInquiryType,
          image: "/application/vintage/kabina-mobile.webp",
          price: `${vintagePackages[0].price} €`,
          unit: `za ${vintagePackages[0].duration}`,
          action: { label: "Poglej Vintage", href: vintagePath },
        },
      ]}
      rows={[
        ["Zasnova", "Odprto stojalo z ozadjem", "Odprta platforma z vrtljivo kamero", "Zaprta kabina z zaveso"],
        ["Število oseb", "Do 8 oseb", "1 do 4 osebe", "2 osebi"],
        ["Kaj dobijo gostje", "Takoj natisnjene fotografije in digitalno galerijo", "Počasne 360° videoposnetke prek QR kode ali AirDropa", "Foto trakove ali velike fotografije in digitalno galerijo"],
        ["Potreben prostor", "Približno 2,5 × 2 m in elektrika", "Približno 3 × 3 m in elektrika", "Približno 2 × 2 m in elektrika"],
        ["Najprimernejše za", "Poroke, rojstne dneve, poslovne dogodke in spominsko knjigo", "Zabave s plesom, promocije in zaključke leta", "Poroke in fotografije v dvoje"],
      ]}
    />
  );
}

export function PhotoBoothRedesignPage({
  heroCopy,
  featureTitle,
}: {
  heroCopy?: ServiceHeroCopy;
  featureTitle?: React.ReactNode;
}) {
  return (
    <>
        <PhotoBoothHero copy={heroCopy} />
        <ClientMarquee />
        <FeatureList
          id="pb-features-title"
          title={
            featureTitle ?? (
              <>
                Kaj je vedno vključeno v <em>photo booth najem?</em>
              </>
            )
          }
          items={photoFeatures}
          icons={featureIcons}
        />
        <Backdrops />
        <Props />
        <EventCardGrid
          id="pb-events-title"
          title={
            <>
              Photo Booth za <em>vsak tip</em> dogodka
            </>
          }
          lede="Vsak dogodek ima svojo zgodbo. Poglej, kako Photo Booth zaživi na tvojem."
          cards={photoEventCards}
        />
        <SpecList
          id="pb-specs-title"
          title={
            <>
              Vse, kar moraš <em>vedeti</em>
            </>
          }
          items={photoSpecs}
        />
        <PrintWall
          title={
            <>
              Pravi printi z <em>naših dogodkov</em>
            </>
          }
          secondary={{ href: "/360-photo-booth", label: "Spoznaj 360° Booth" }}
        />
        <Packages />
        <QrGalleryUpsell
          id="pb-qr-title"
          type="Photo Booth"
          basePrice={BASE_PRICE}
          qrPrice={photoBoothQrGalleryPrice}
          title={
            <>
              Photo Booth in vsi utrinki <em>gostov</em>
            </>
          }
        />
        <Comparison />
        <RedesignReviews />
        <RedesignFaq
          items={faqItems}
          moreLink={{ href: "/photo-booth/faq", label: "Vsa vprašanja o photo boothu" }}
        />
        <PhotoBoothLocations />
        <RedesignClosing />
    </>
  );
}
