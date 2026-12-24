"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { InquiryTrigger } from "@/components/inquiry/inquiry-trigger";
import { VintageHours } from "@/components/inquiry/vintage-hours";
import { retroPhoto, retroVideo, retroDeposit, filmPrice } from "@/content/eventaj/retro";
import { vintageInquiryType, vintagePackage, vintagePackages } from "@/content/eventaj/vintage";

function PriceOption({ type, label, hours, price, secondCamera, estimate = false }: {
  type: string;
  label: string;
  hours: string;
  price: number | null;
  secondCamera?: boolean;
  estimate?: boolean;
}) {
  return (
    <InquiryTrigger defaults={{ type, hours, secondCamera }}
      className="group flex min-h-[72px] w-full items-center gap-3 border-b ev-rule py-3 text-left hover:text-[var(--ev-wine)]">
      <span className="flex-1 text-[15px] sm:text-[17px]">{label}</span>
      <span className="flex flex-col items-end gap-x-2 sm:flex-row sm:items-baseline">
        {estimate && <small className="text-xs text-[var(--ev-stone)]">okvirno</small>}
        <span className="ev-display ev-price ev-tabular text-[21px] sm:text-[26px]">
          {price === null ? "Po dogovoru" : price.toLocaleString("sl-SI", { useGrouping: true }) + " €"}
        </span>
      </span>
      <ArrowRight size={18} aria-hidden className="transition-transform group-hover:translate-x-1" />
    </InquiryTrigger>
  );
}

export function VintagePrices() {
  const [standard, premium, day] = vintagePackages;
  const [hours, setHours] = useState<string>(premium.hours);
  const pkg = vintagePackage(hours) ?? premium;
  return (
    <>
      <PriceOption type={vintageInquiryType} label={standard.duration + " · Standard · " + standard.prints} hours={standard.hours} price={standard.price} />
      <PriceOption type={vintageInquiryType} label={day.duration + " · " + day.prints} hours={day.hours} price={day.price} />
      <div className="mt-5 rounded-2xl bg-[var(--ev-white)] p-5 sm:p-6">
        <h3 className="ev-display text-2xl">Premium z QR galerijo</h3>
        <p aria-live="polite" className="mt-1 text-sm text-[var(--ev-stone)]">Vključuje {pkg.prints}.</p>
        <VintageHours hours={hours} onChange={setHours} />
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <p aria-live="polite" className="ev-display ev-tabular text-2xl">
            {pkg.duration} · <em>{pkg.price.toLocaleString("sl-SI", { useGrouping: true })} €</em>
          </p>
          <InquiryTrigger defaults={{ type: vintageInquiryType, hours }} className="ev-btn ev-btn-dark">
            Izberi Premium <ArrowRight size={16} aria-hidden />
          </InquiryTrigger>
        </div>
      </div>
    </>
  );
}

export function PhotoPrices() {
  return (
    <>
      {retroPhoto.options.map((label, index) => (
        <PriceOption key={label} type={retroPhoto.name} hours={label}
          label={index === 0 ? "5 fotoaparatov za vikend" : label}
          price={index === 0 ? retroPhoto.price : null} estimate={index === 0} />
      ))}
      <p className="mt-5 text-sm text-[var(--ev-stone)]">Ob najemu kabine fotoaparate pripeljemo in odpeljemo na dan dogodka. Vračljiva varščina je {retroDeposit.photoSet} €, ob najemu kabine {retroDeposit.withBooth} €.</p>
    </>
  );
}

export function VideoPrices() {
  const [secondCamera, setSecond] = useState(false);
  return (
    <>
      <button type="button" aria-pressed={secondCamera} onClick={() => setSecond(!secondCamera)}
        className="flex min-h-16 w-full items-center justify-between gap-2 border-b ev-rule py-2 text-left font-medium">
        Druga kamera (+{retroVideo.extraCamera} €)
        <span className="group relative h-7 w-12 shrink-0 rounded-full bg-[var(--ev-stone)] data-[selected=true]:bg-[var(--ev-wine)]" data-selected={secondCamera}>
          <span className="absolute left-1 top-1 size-5 rounded-full bg-white transition-transform group-data-[selected=true]:translate-x-5" />
        </span>
      </button>
      <div aria-live="polite">
        {retroVideo.packages.map(({ length, price }) => (
          <PriceOption key={length} type={retroVideo.name} hours={length} label={"Film " + length}
            secondCamera={secondCamera} price={filmPrice(price, secondCamera)} estimate />
        ))}
      </div>
      <p className="mt-5 text-sm text-[var(--ev-stone)]">Cene vključujejo {secondCamera ? "dve kameri" : "eno kamero"} za vikend in montažo enega filma z glasbo. Vračljiva varščina je {secondCamera ? retroDeposit.twoCameras : retroDeposit.oneCamera} €, ob najemu kabine {retroDeposit.withBooth} €.</p>
    </>
  );
}
