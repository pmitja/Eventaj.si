"use client";

import { landingOrder } from "@/content/eventaj/landing";
import { EVENTS_DONE, REVIEW_COUNT, REVIEW_RATING_LABEL } from "@/content/eventaj/proof";
import { cn } from "@/lib/utils";
import { Pause, Phone, Play } from "lucide-react";
import Link from "next/link";
import { HeroDateCheck } from "./hero-booking-fields";
import { useHeroSlides } from "./hero-slides";
import { LandingVisual } from "./landing-visual";

const proof = [
  `Google ${REVIEW_RATING_LABEL} (${REVIEW_COUNT} ocen)`,
  `${EVENTS_DONE} izvedenih dogodkov`,
  "Ponudba v 24 urah",
];

/** The background follows the service rail, so the first screen shows the whole offer with prices. */
export function LandingHero() {
  const { index, setIndex, paused, setPaused } = useHeroSlides(landingOrder.length);

  return (
    <section id="top" aria-labelledby="ev-landing-title" className="ev-dark relative isolate flex flex-col overflow-hidden lg:min-h-[min(100svh,1040px)]">
      <div className="absolute inset-x-0 top-0 -z-10 h-[480px] overflow-hidden lg:inset-y-0 lg:left-auto lg:h-auto lg:w-[64%] lg:[mask-image:linear-gradient(90deg,transparent_1%,rgba(0,0,0,0.4)_16%,black_38%)]" aria-hidden="true">
        {landingOrder.map((service, position) => {
          const active = position === index;
          return (
            <div
              key={service.id}
              className={cn("absolute inset-0 transition-opacity ease-out [transition-duration:1100ms]", active ? "opacity-100" : "opacity-0")}
            >
              <div className={cn("absolute inset-0", active && "ev-drift")}>
                <LandingVisual
                  visual={service.hero}
                  priority={position === 0}
                  sizes="(max-width: 1023px) 840px, 64vw"
                />
              </div>
            </div>
          );
        })}
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(28,13,23,0.35)_0%,rgba(28,13,23,0)_24%,rgba(28,13,23,0.35)_50%,rgba(28,13,23,1)_88%)] lg:bg-[linear-gradient(180deg,rgba(28,13,23,0.35)_0%,rgba(28,13,23,0)_24%)]" />
        <div className="absolute inset-x-0 bottom-0 hidden h-72 bg-gradient-to-t from-[var(--ev-night)] via-[rgba(28,13,23,0.8)] to-transparent lg:block" />
      </div>

      <div className="ev-wrap flex flex-1 flex-col pb-8 pt-[216px] lg:pt-32">
        <div className="ev-rise my-auto max-w-[620px]">
          <h1 id="ev-landing-title" className="ev-display text-[clamp(40px,5vw,74px)] leading-[1.02]">
            Spomini, ki jih gostje <em>odnesejo domov</em>
          </h1>
          <p className="ev-lede mt-6 text-[var(--ev-porcelain)]/90">
            Foto in video stojnice, vintage kabina in retro kamere za poroke, rojstne dneve in poslovne
            dogodke. Pripeljemo in postavimo po vsej Sloveniji.
          </p>
          <HeroDateCheck className="mt-8" />
          <a href="tel:+38631285143" className="mt-4 hidden min-h-11 items-center gap-2.5 text-[16px] font-medium hover:text-[var(--ev-champagne)] lg:inline-flex">
            <Phone aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
            031 285 143
          </a>
        </div>

        <div className="mt-6 flex items-center justify-between gap-4 max-lg:order-last lg:mt-8">
          <ul className="flex flex-wrap gap-x-6 gap-y-1 text-[14px] text-[var(--ev-mist)]">
            {proof.map((item) => <li key={item} className="ev-tabular">{item}</li>)}
          </ul>
          <button
            type="button"
            onClick={() => setPaused(!paused)}
            aria-label={paused ? "Predvajaj menjavanje fotografij" : "Ustavi menjavanje fotografij"}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--ev-rule-dark)] bg-[rgba(28,13,23,0.55)] transition-colors hover:bg-[var(--ev-night-3)]"
          >
            {paused ? <Play aria-hidden="true" className="ml-0.5 h-4 w-4" /> : <Pause aria-hidden="true" className="h-4 w-4" />}
          </button>
        </div>

        <nav aria-label="Storitve in cene" className="-mx-[var(--ev-gutter)] mt-8 lg:mx-0 lg:mt-4">
          <ul className="flex snap-x scroll-px-[var(--ev-gutter)] gap-3 overflow-x-auto px-[var(--ev-gutter)] pb-2 pt-1 [scrollbar-width:none] lg:grid lg:grid-cols-5 lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden">
            {landingOrder.map((service, position) => {
              const active = position === index;
              return (
                <li key={service.id} className="w-[148px] shrink-0 snap-start lg:w-auto">
                  <Link
                    href={service.href}
                    onPointerEnter={(event) => event.pointerType === "mouse" && setIndex(position)}
                    onFocus={() => setIndex(position)}
                    className="group block"
                  >
                    <span aria-hidden="true" className={cn(
                      "relative block aspect-[2/1] lg:aspect-[5/2] overflow-hidden rounded-[12px] ring-2 transition-[box-shadow,opacity] duration-300",
                      active ? "ring-[var(--ev-champagne)]" : "opacity-75 ring-transparent group-hover:opacity-100",
                    )}>
                      <LandingVisual visual={service.hero} sizes="260px" />
                    </span>
                    <span className="mt-2.5 block text-[15px] font-medium leading-tight">{service.short}</span>
                    <span className="ev-tabular mt-1 block text-[14px] text-[var(--ev-champagne)]">
                      {service.priceLabel} {service.price} €
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </section>
  );
}
