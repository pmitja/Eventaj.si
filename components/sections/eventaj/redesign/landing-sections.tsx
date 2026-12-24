import { InquiryTrigger } from "@/components/inquiry/inquiry-trigger";
import {
  landingBooths,
  landingEvents,
  landingNewPrices,
  landingNovelties,
  type LandingService,
} from "@/content/eventaj/landing";
import { cn } from "@/lib/utils";
import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { LandingVisual } from "./landing-visual";
import { SectionHead } from "./service-sections";

function ServiceCard({ service, frame, sizes }: { service: LandingService; frame: string; sizes: string }) {
  const media = (
    <span className={cn("ev-photo relative block rounded-[20px]", frame)}>
      <LandingVisual visual={service.card} sizes={sizes} />
    </span>
  );
  return (
    <li id={service.id} className="flex scroll-mt-24 flex-col">
      <Link href={service.href} tabIndex={-1} aria-hidden="true">{media}</Link>
      <div className="mt-6 flex items-start justify-between gap-4">
        <h3 className="ev-display text-[clamp(25px,2.2vw,32px)]">
          <Link href={service.href}>{service.name}</Link>
        </h3>
        {service.isNew && <span className="ev-badge mr-0 mt-1.5 shrink-0">Novo</span>}
      </div>
      <p className="mt-3 max-w-[52ch] text-[16px] leading-relaxed text-[var(--ev-card-text)]">{service.desc}</p>
      <div className="mt-auto pt-6">
        <p className="flex flex-wrap items-baseline gap-x-2 border-t ev-rule pt-5 text-[15px] text-[var(--ev-card-text)]">
          {service.priceLabel}
          <span className="ev-display ev-price ev-tabular text-[clamp(34px,3vw,44px)] leading-none">{service.price} €</span>
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
          <InquiryTrigger defaults={{ type: service.inquiryType }} className="ev-btn ev-btn-card">
            Pridobi ponudbo<ArrowRight aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
          </InquiryTrigger>
          <Link href={service.href} className="ev-link">Več o storitvi</Link>
        </div>
      </div>
    </li>
  );
}

export function LandingBooths() {
  return (
    <section id="ponudba" aria-labelledby="ev-booths-title" className="scroll-mt-16 py-24 [--ev-card-text:var(--ev-stone)] md:py-32">
      <div className="ev-wrap">
        <SectionHead
          id="ev-booths-title"
          title={<>Atrakcije, o katerih gostje <em>še dolgo govorijo</em></>}
          lede="Izberi eno storitev ali sestavi paket po meri. Pri stojnicah in kabini je naša ekipa ves čas najema s tabo."
        />
        <ul className="mt-14 grid gap-x-5 gap-y-16 md:mt-20 lg:grid-cols-3">
          {landingBooths.map((service) => (
            <ServiceCard key={service.id} service={service} frame="aspect-[4/5] md:max-lg:aspect-[3/2]" sizes="(max-width: 1023px) 92vw, 31vw" />
          ))}
        </ul>
      </div>
    </section>
  );
}

export function LandingNovelties() {
  return (
    <section id="retro" aria-labelledby="ev-new-title" className="ev-dark ev-wine-bg scroll-mt-16 py-24 [--ev-card-text:var(--ev-mist)] md:py-32">
      <div className="ev-wrap">
        <SectionHead
          id="ev-new-title"
          dark
          title={<>Nove atrakcije <em>za 2027</em></>}
          lede="Retro kamero ali fotoaparate lahko najameš samostojno ali jih dodaš k stojnici."
        />
        <ul className="mt-14 grid gap-x-5 gap-y-16 md:mt-20 md:grid-cols-2 lg:gap-x-8 lg:gap-y-24">
          {landingNovelties.map((service) => (
            <ServiceCard key={service.id} service={service} frame="aspect-[3/2]" sizes="(max-width: 767px) 92vw, 46vw" />
          ))}
        </ul>
      </div>
    </section>
  );
}

export function LandingEvents() {
  return (
    <section aria-labelledby="ev-events-title" className="py-24 md:py-32">
      <div className="ev-wrap">
        <h2 id="ev-events-title" className="ev-display ev-h2 max-w-[16ch]">
          Kaj najbolj deluje <em>na tvojem dogodku?</em>
        </h2>
        <ul className="mt-14 border-t border-[var(--ev-night)] md:mt-20">
          {landingEvents.map((event) => (
            <li key={event.title} className="grid gap-8 border-b ev-rule py-10 lg:grid-cols-12 lg:gap-10 lg:py-12">
              <Link href={event.href} tabIndex={-1} aria-hidden="true" className="ev-photo relative aspect-[3/2] rounded-[20px] lg:col-span-4">
                <Image src={event.image.src} alt="" fill sizes="(max-width: 1023px) 92vw, 31vw" className="object-cover" />
              </Link>
              <div className="flex flex-col lg:col-span-4">
                <h3 className="ev-display text-[clamp(28px,2.8vw,40px)]">{event.title}</h3>
                <p className="mt-4 max-w-[40ch] text-[16px] leading-relaxed text-[var(--ev-stone)]">{event.desc}</p>
                <Link href={event.href} className="ev-link mt-6 self-start lg:mt-auto">
                  Poglej primere<ArrowRight aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
                </Link>
              </div>
              <ul className="self-center lg:col-span-4">
                {event.services.map((service) => (
                  <li key={service.id} className="border-b ev-rule last:border-b-0">
                    <Link href={service.href} className="group flex min-h-14 items-center justify-between gap-4 py-3">
                      <span className="font-medium group-hover:text-[var(--ev-wine)]">{service.name}</span>
                      <span className="ev-price ev-tabular shrink-0 text-[15px] font-medium">{service.priceLabel} {service.price} €</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Continues the blush ground of PriceSpotlight with the prices of the new services. */
export function LandingNewPrices() {
  return (
    <section aria-labelledby="ev-new-prices-title" className="ev-blush-bg -mt-10 pb-24 md:-mt-14 md:pb-32">
      <div className="ev-wrap">
        <div className="rounded-[20px] bg-[var(--ev-white)] p-6 md:p-8">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <h3 id="ev-new-prices-title" className="ev-display text-[clamp(26px,2.4vw,34px)]">Novosti 2027</h3>
            <a href="#ponudba" className="ev-link">Poglej vse storitve</a>
          </div>
          <ul className="mt-6 grid gap-x-8 lg:grid-cols-3">
            {landingNewPrices.map((service) => (
              <li key={service.id} className="border-t ev-rule py-4 lg:pb-0">
                <Link href={service.href} className="flex h-full items-baseline justify-between gap-4 lg:flex-col lg:justify-start lg:gap-2">
                  <span className="text-[15px] font-medium leading-snug">{service.name}</span>
                  <span className="shrink-0 text-right lg:text-left">
                    <span className="ev-display ev-price ev-tabular block whitespace-nowrap text-[26px]">
                      <span className="text-[14px]">{service.priceLabel}</span> {service.price} €
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
