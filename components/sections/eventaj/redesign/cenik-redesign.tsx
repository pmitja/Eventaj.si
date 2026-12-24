import { addons, booth360Packages, photoPackages } from "@/content/eventaj/data";
import { photoBoothQrGalleryPrice, qrGalleryPrice } from "@/content/eventaj/qr-gallery-pricing";
import Link from "next/link";
import Image from "next/image";
import { ArrowDown, ArrowRight } from "lucide-react";
import { retroOffers } from "./retro-offers";
import { PhotoPrices, VideoPrices, VintagePrices } from "./retro-price-options";
import { ClientMarquee } from "./client-marquee";
import { PriceBoard } from "./price-board";
import { RedesignFaq } from "./redesign-faq";
import { RedesignClosing } from "./redesign-footer";
import { RedesignReviews } from "./redesign-reviews";
import { PackageCards, QrGalleryUpsell, SectionHead } from "./service-sections";

const photoFrom = photoPackages[0].price;

function Intro({ h1 }: { h1: string }) {
  return (
    <section className="ev-dark pb-20 pt-36 md:pb-28 md:pt-48">
      <div className="ev-wrap ev-rise">
        <h1 className="sr-only">{h1}</h1>
        <p aria-hidden="true" className="ev-display text-[clamp(42px,6vw,88px)] leading-[1.02]">
          Cenik <em>za dogodke</em>
        </p>
        <p className="ev-lede mt-6 text-[var(--ev-porcelain)]/90">
          Izberi paket in preveri prost termin. Pisno ponudbo prejmeš v 24 urah.
        </p>
        <nav aria-label="Novosti v ceniku" className="mt-10 grid gap-3 lg:grid-cols-3">
          {retroOffers.map(({ name, id, image, price, priceLabel }) => (
            <a key={id} href={"#" + id} className="group flex items-center gap-4 rounded-2xl border border-[var(--ev-rule-dark)] bg-white/5 p-3 transition hover:bg-white/10">
              <Image src={image} alt="" width={84} height={84} className="size-16 rounded-xl object-cover xl:size-[84px]" />
              <span className="flex-1">
                <span className="block text-xs font-medium uppercase tracking-widest text-[var(--ev-champagne)]">Novo</span>
                <span className="ev-display my-1 block text-[20px] xl:text-[23px]">{name}</span>
                <span className="text-sm text-[var(--ev-mist)]">{priceLabel} {price} €</span>
              </span>
              <ArrowDown size={18} aria-hidden className="mr-1 transition-transform group-hover:translate-y-1" />
            </a>
          ))}
        </nav>
        <nav aria-label="Cenik" className="mt-10 flex flex-wrap gap-3">
          {[
            ["#cenik", `Photo Booth od ${photoFrom} €`],
            ["#cenik-360", `360° Booth od ${booth360Packages[0].price} €`],
            ["#qr-galerija", "QR galerija"],
            ["#cenik-po-meri", "Sestavi ponudbo"],
            ["#dodatki", "Dodatki"],
          ].map(([href, label]) => (
            <a key={href} href={href} className="ev-btn ev-btn-ghost min-h-[44px] px-5">
              {label}
            </a>
          ))}
        </nav>
      </div>
    </section>
  );
}

const sections = {
  vintage: {
    title: <>Vintage <em>Photo Booth</em></>,
    detail: "Najem vključuje postavitev zaprte kabine, takojšnji tisk, poročni album, digitalne fotografije in asistenta.",
    Options: VintagePrices,
  },
  fotoaparati: {
    title: <>Retro <em>fotoaparati</em></>,
    detail: "Camp Snap CS-PRO je brez zaslona. V kompletu so paščki in navodila, na eno polnjenje pa lahko svatje skupaj posnamejo do 2.500 fotografij.",
    Options: PhotoPrices,
  },
  kamera: {
    title: <>Retro <em>video kamera</em></>,
    detail: "Izberi dolžino filma in število kamer Camp Snap CS-8. Dve kameri sta priročni, če priprave potekajo na različnih lokacijah.",
    Options: VideoPrices,
  },
};

function RetroPrices() {
  return (
    <div id="retro" className="scroll-mt-16">
      {retroOffers.map(({ id, path, image, description, name }) => {
        const { title, detail, Options } = sections[id];
        const reverse = id === "fotoaparati";
        return (
          <section key={id} id={id} aria-labelledby={id + "-title"}
            className={"scroll-mt-16 py-16 md:py-24 " + (reverse ? "bg-[var(--ev-white)]" : "ev-blush-bg")}>
            <div className="ev-wrap grid items-center gap-8 lg:grid-cols-2 lg:gap-16 xl:gap-24">
              <div className={"ev-photo relative aspect-[3/2] rounded-[20px] lg:aspect-[4/5] xl:aspect-square " + (reverse ? "lg:order-last" : "")}>
                <Image src={image} fill alt={name} sizes="(max-width: 1023px) 94vw, 44vw" className="object-cover" />
              </div>
              <div>
                <h2 id={id + "-title"} className="ev-display ev-h2">{title}</h2>
                <p className="ev-lede mt-5">{description}</p>
                <p className="mt-3 leading-relaxed text-[var(--ev-stone)]">{detail}</p>
                <div className="mt-7 border-t border-[var(--ev-night)]">
                  <Options />
                </div>
                <Link href={path} className="ev-link mt-6 min-h-11">Več o najemu <ArrowRight size={16} aria-hidden /></Link>
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}

function Addons() {
  return (
    <section id="dodatki" aria-labelledby="cenik-addons-title" className="border-t ev-rule py-24 md:py-36">
      <div className="ev-wrap grid gap-12 lg:grid-cols-12 lg:gap-10">
        <div className="lg:sticky lg:top-28 lg:col-span-4 lg:self-start">
          <h2 id="cenik-addons-title" className="ev-display ev-h2">
            Dodatki <em>po meri</em>
          </h2>
          <p className="mt-6 max-w-[38ch] text-[16px] leading-relaxed text-[var(--ev-stone)]">
            Dodaš jih v povpraševanju, končno ceno potrdimo v ponudbi.
          </p>
        </div>
        <dl className="border-t border-[var(--ev-night)] lg:col-span-7 lg:col-start-6">
          {addons.map((row) => (
            <div key={row.item} className="flex flex-col justify-between gap-1 border-b ev-rule py-5 sm:flex-row sm:items-baseline sm:gap-8">
              <dt className="text-[16px]">{row.item}</dt>
              <dd className="ev-display ev-price ev-tabular shrink-0 text-[20px]">{row.price}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export function CenikRedesignPage({ h1 }: { h1: string }) {
  return (
    <>
      <Intro h1={h1} />
      <RetroPrices />
      <section id="cenik" aria-labelledby="cenik-photo-title" className="ev-blush-bg border-t ev-rule py-24 md:py-36">
        <div className="ev-wrap">
          <SectionHead
            id="cenik-photo-title"
            title={
              <>
                Photo Booth s <em>takojšnjim tiskom</em>
              </>
            }
            lede="Neomejeno fotografij in tiska, rekviziti, personaliziran okvir in naša ekipa ves čas dogodka."
          />
          <PackageCards packages={photoPackages} type="Photo Booth" qrPrice={photoBoothQrGalleryPrice} />
          <Link href="/photo-booth" className="ev-link mt-10">
            Vse o Photo Boothu
          </Link>
        </div>
      </section>
      <section id="cenik-360" aria-labelledby="cenik-360-title" className="py-24 md:py-36">
        <div className="ev-wrap">
          <SectionHead
            id="cenik-360-title"
            title={
              <>
                360° Booth za <em>slow-motion</em> videe
              </>
            }
            lede="Gostje dobijo video v nekaj sekundah prek QR kode ali AirDropa, ti pa vse posnetke v zasebni galeriji."
          />
          <PackageCards packages={booth360Packages} type="360° Booth" qrPrice={qrGalleryPrice} />
          <Link href="/360-photo-booth" className="ev-link mt-10">
            Vse o 360° Boothu
          </Link>
        </div>
      </section>
      <div id="qr-galerija">
        <QrGalleryUpsell
          id="cenik-qr-title"
          type="Photo Booth"
          basePrice={photoFrom}
          qrPrice={photoBoothQrGalleryPrice}
          title={
            <>
              QR galerija za vse utrinke <em>gostov</em>
            </>
          }
        />
      </div>
      <PriceBoard />
      <Addons />
      <ClientMarquee />
      <RedesignReviews />
      <RedesignFaq />
      <RedesignClosing />
    </>
  );
}
