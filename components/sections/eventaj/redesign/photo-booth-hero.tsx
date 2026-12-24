"use client";

import { InquiryTrigger } from "@/components/inquiry/inquiry-trigger";
import { photoPackages } from "@/content/eventaj/data";
import { serviceHeroProof } from "@/content/eventaj/service-visuals";
import { cn } from "@/lib/utils";
import { HeroDateCheck } from "./hero-booking-fields";
import { HeroSlide, HeroSlideControls, HeroSlideImages, useHeroSlides } from "./hero-slides";

const BASE_PRICE = photoPackages[0].price;

const photos: ReadonlyArray<HeroSlide> = [
  { src: "/application/birthday-parties/matej-50.webp", label: "Matej 50", position: "50% 30%" },
  { src: "/application/wedding-photos/karmen-in-marko.webp", label: "Karmen in Marko", position: "55% 35%" },
  { src: "/application/photo-booth-hero/halcom-2027.webp", label: "Halcom", position: "50% 35%" },
  { src: "/application/wedding-photos/alja-in-rene.webp", label: "Alja in Rene", position: "50% 30%" },
  { src: "/application/birthday-parties/20260807_230302676.webp", label: "Janez 70", position: "50% 25%" },
  { src: "/application/birthday-parties/tone-50.webp", label: "Tone 50", position: "50% 30%" },
  { src: "/application/wedding-photos/20260620_233009774.webp", label: "Vesna in Antonijo", position: "50% 30%" },
  { src: "/application/photo-booth-hero/doris-40.webp", label: "Doris 40", position: "50% 30%" },
];

export type ServiceHeroCopy = {
  h1: string;
  title: React.ReactNode;
  lede: string;
  cityCta?: string;
};

const defaultCopy: ServiceHeroCopy = {
  h1: "Photo booth najem s takojšnjim tiskom",
  title: (
    <>
      Trenutek, ujet <em>v papir</em>
    </>
  ),
  lede: "Photo booth, ki mu rečemo tudi foto stojnica, fotobox ali foto kotiček, s takojšnjim tiskom fotografij. Neomejene fotografije, rekviziti in spletna galerija za poroke, poslovne dogodke in zasebna praznovanja po vsej Sloveniji.",
};

export function PhotoBoothHero({ copy = defaultCopy, rental }: {
  copy?: ServiceHeroCopy;
  rental?: { slides: ReadonlyArray<HeroSlide>; type: string; price: number; note: string; priceLabel?: string; badge?: string };
}) {
  const slides = rental?.slides ?? (copy.cityCta ? photos.slice(0, 4) : photos);
  const packagesHref = copy.cityCta || rental ? "#paketi" : "#cenik";
  const show = useHeroSlides(slides.length);

  return (
    <section className="ev-dark relative isolate flex min-h-[min(100svh,1040px)] flex-col overflow-hidden">
      <div className={cn("absolute inset-y-0 right-0 -z-10 w-full overflow-hidden lg:w-[64%]", rental && "max-lg:h-[clamp(360px,55svh,570px)]")} aria-hidden="true">
        <HeroSlideImages slides={slides} index={show.index} sizes={rental ? "(max-width: 1023px) 100vw, 64vw" : "(max-width: 1023px) 160vh, 100vw"} />
        <div className={cn("absolute inset-0 lg:bg-[linear-gradient(90deg,rgba(28,13,23,1)_0%,rgba(28,13,23,0.6)_22%,rgba(28,13,23,0.1)_52%)]", !rental && "bg-[linear-gradient(180deg,rgba(28,13,23,0.4)_0%,rgba(28,13,23,0.8)_32%,rgba(28,13,23,0.96)_62%)]")} />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[var(--ev-night)] to-transparent" />
      </div>

      <div className={cn("ev-wrap flex flex-1 flex-col justify-end pb-12 pt-32 md:pb-16 lg:justify-center lg:pb-20", rental && "max-lg:pt-[clamp(235px,40svh,430px)]")}>
        <div className={cn("ev-rise max-w-[720px]", rental && "lg:max-w-[min(46vw,590px)]")}>
          {!copy.cityCta && <h1 className="sr-only">{copy.h1}</h1>}
          <p className="mb-5 flex flex-wrap items-center gap-3 text-[19px] sm:mb-7 sm:text-[23px]">
            <a href={packagesHref} className="ev-tag !py-3 transition-transform hover:-translate-y-0.5">
              <small>{rental ? rental.priceLabel ?? "Okvirno od" : "Paketi od"}</small> {rental?.price ?? BASE_PRICE} €
            </a>
            {rental?.badge && (
              <span className="rounded-full border border-[var(--ev-champagne)] bg-[var(--ev-night)]/70 px-4 py-2 text-[14px] font-medium leading-none text-[var(--ev-champagne)] sm:text-[15px]">
                {rental.badge}
              </span>
            )}
          </p>
          {copy.cityCta ? (
            <h1 className="ev-display text-[clamp(32px,9vw,36px)] sm:text-[clamp(36px,4.8vw,72px)] leading-[1.04]">{copy.title}</h1>
          ) : (
            <p aria-hidden="true" className="ev-display text-[clamp(42px,6vw,88px)] leading-[1.02]">
              {copy.title}
            </p>
          )}
          <p className="ev-lede mt-7 text-[var(--ev-porcelain)]/90">
            {copy.lede}
          </p>

          {copy.cityCta ? (
            <div className="mt-8 flex flex-wrap gap-3">
              <InquiryTrigger defaults={{ type: "Photo Booth" }} className="ev-btn ev-btn-primary w-full !whitespace-normal sm:w-auto">
                {copy.cityCta}
              </InquiryTrigger>
              <a href={packagesHref} className="ev-btn ev-btn-ghost w-full sm:w-auto">Poglej pakete in cene</a>
            </div>
          ) : (
            <HeroDateCheck defaults={{ type: rental?.type ?? "Photo Booth" }} className="mt-10" />
          )}
          <div className="mt-8">
            <HeroSlideControls slides={slides} {...show} />
          </div>

          <ul className="mt-9 grid grid-cols-2 gap-x-5 gap-y-2 text-[14px] text-[var(--ev-mist)] sm:flex sm:flex-wrap sm:items-center sm:gap-x-0">
            {serviceHeroProof.stats.map((item, index) => (
              <li
                key={item.label}
                className={cn("ev-tabular sm:pr-5", index > 0 && "sm:border-l sm:border-[var(--ev-rule-dark)] sm:pl-5")}
              >
                <span className="text-[var(--ev-porcelain)]">{item.value}</span> {item.label}
              </li>
            ))}
          </ul>
          <p className="mt-3 max-w-[52ch] text-[14px] text-[var(--ev-mist)]">
            {rental?.note ?? "Med drugim so nam zaupali ŠKSG, AutoDelta, Forvis Mazars in Mlada Slovenija."}
          </p>
        </div>
      </div>
    </section>
  );
}
