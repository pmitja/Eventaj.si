import type { Metadata } from "next";
import { Phone } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EventDetailsForm } from "@/components/event-details/event-details-form";
import { FontScope } from "@/components/sections/eventaj/redesign/font-scope";
import {
  emptyEventDetails,
  getEventDetailsByToken,
} from "@/lib/db/event-details";
import { evDisplay, evSans } from "@/lib/fonts";
import { formatSlovenianDate } from "@/lib/slovenian-date";
import { cn } from "@/lib/utils";
import "@/components/sections/eventaj/redesign/redesign.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Podatki za vaš dogodek | Eventaj.si",
  robots: { index: false, follow: false },
};

export default async function EventDetailsPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const request =
    token.length <= 64 ? await getEventDetailsByToken(token) : null;
  if (!request) notFound();

  const eventDate = request.date ? formatSlovenianDate(request.date) : "";
  const combo = request.combo;
  // Answers saved before a field existed lack it; spreading them over the empty draft fills it with an empty value.
  const empty = emptyEventDetails();

  return (
    <div className={cn("ev min-h-screen", evDisplay.variable, evSans.variable)}>
      <FontScope />

      <header className="ev-dark relative isolate overflow-hidden">
        <div
          className="absolute inset-y-0 right-0 -z-10 hidden w-[34%] lg:block"
          aria-hidden="true"
        >
          <Image
            src="/application/hero-collage/gold-group.webp"
            alt=""
            fill
            priority
            sizes="34vw"
            className="ev-settle object-cover object-center"
          />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,var(--ev-night)_0%,rgba(28,13,23,0.55)_35%,rgba(28,13,23,0.1)_100%)]" />
        </div>

        <div className="ev-wrap">
          <div className="mx-auto max-w-[920px] pb-16 pt-6 md:pb-24 md:pt-8">
            <Link
              href="/"
              className="inline-flex items-center gap-3"
              aria-label="Eventaj.si, domov"
            >
              <Image
                src="/application/logo.svg"
                alt=""
                width={40}
                height={40}
                className="size-10"
              />
              <span className="ev-display text-[24px] leading-none">
                Eventaj.si
              </span>
            </Link>

            <div className="ev-rise mt-14 max-w-[640px] md:mt-20">
              <span className="ev-tag">
                {combo ? "Photo Booth + 360°" : "Photo Booth"}
                {eventDate && <small>{eventDate}</small>}
              </span>
              <h1 className="ev-display mt-6 text-[clamp(44px,6vw,84px)]">
                Podatki za vaš <em>dogodek</em>
              </h1>
              <p className="ev-lede mt-6 text-[var(--ev-mist)]">
                Kmalu se vidimo! Ker se vaš dogodek hitro približuje, vas
                prosimo za naslednje podatke.
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="ev-wrap py-10 md:py-16">
        <div className="mx-auto max-w-[920px]">
          <EventDetailsForm
            token={token}
            initialData={request.data ? { ...empty, ...request.data } : empty}
            files={request.files}
            alreadySubmitted={Boolean(request.submittedAt)}
            combo={combo}
          />
        </div>
      </main>

      <footer className="ev-dark">
        <div className="ev-wrap">
          <div className="mx-auto flex max-w-[920px] flex-col gap-6 py-12 sm:flex-row sm:items-center sm:justify-between">
            <p className="ev-display text-[26px] leading-tight">
              Lep dan,
              <br />
              <em>ekipa Eventaj.si</em>
            </p>
            <a
              href="tel:+38631285143"
              className="ev-btn ev-btn-ghost self-start sm:self-auto"
            >
              <Phone aria-hidden="true" strokeWidth={1.5} className="size-4" />
              031 285 143
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
