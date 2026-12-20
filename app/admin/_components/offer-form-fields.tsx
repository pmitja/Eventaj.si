"use client";

import type { ReactNode } from "react";
import { formatEur, qrGalleryPromoPrice } from "@/lib/offers/pricing";
import {
  isBoothService,
  photographerOffer,
  photographerPackageKeys,
  services,
  tableRental,
  type ServiceConfig,
} from "@/lib/offers/services";
import type { OfferOptions } from "@/lib/offers/schema";

type Props = {
  options: OfferOptions;
  update: <K extends keyof OfferOptions>(key: K, value: OfferOptions[K]) => void;
};

export type PrefillState = { run: () => void; loading: boolean; notes: string[] };

const inputClass =
  "w-full rounded-lg border border-adm-ink/20 bg-adm-card px-3 py-2 text-sm outline-none focus:border-adm-accent disabled:opacity-50";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium uppercase tracking-wider text-adm-muted">{label}</span>
      {children}
    </label>
  );
}

function Segmented<T extends string>({ value, options, onChange }: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={`rounded-full border px-3 py-1.5 text-sm ${
            value === option.value
              ? "border-adm-ink bg-adm-ink text-adm-bg"
              : "border-adm-ink/20 bg-adm-card"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function Check({ checked, onChange, children }: { checked: boolean; onChange: (value: boolean) => void; children: ReactNode }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="h-4 w-4 shrink-0" style={{ appearance: "auto", colorScheme: "light", accentColor: "var(--eventaj-accent)" }} />
      {children}
    </label>
  );
}

function TableFields({ options, update }: Props) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label={`Število miz (${tableRental.unitPrice} €/mizo)`}>
        <input
          type="number"
          min={1}
          max={tableRental.maxTables}
          value={options.tableCount}
          onChange={(event) => update("tableCount", Math.min(tableRental.maxTables, Math.max(1, Number(event.target.value) || 1)))}
          className={inputClass}
        />
      </Field>
      <Field label="Prti">
        <Segmented
          value={options.tableclothColor}
          onChange={(value) => update("tableclothColor", value)}
          options={[
            { value: "", label: "Ni izbrano" },
            { value: "white", label: "Beli" },
            { value: "black", label: "Črni" },
            { value: "mixed", label: "Kombinacija" },
          ]}
        />
      </Field>
    </div>
  );
}

function PhotographerFields({ options, update }: Props) {
  const label = (key: (typeof photographerPackageKeys)[number]) => {
    const pkg = photographerOffer.packages[key];
    return `${pkg.shortName} · ${formatEur(pkg.price).replace(",00", "")}`;
  };
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Paket">
          <Segmented
            value={options.photoPackage}
            onChange={(value) => update("photoPackage", value)}
            options={photographerPackageKeys.map((key) => ({ value: key, label: label(key) }))}
          />
        </Field>
        <Field label="Primerjaj s paketom">
          <Segmented
            value={options.photoComparePackage === options.photoPackage ? "" : options.photoComparePackage}
            onChange={(value) => update("photoComparePackage", value)}
            options={[
              { value: "" as const, label: "Brez" },
              ...photographerPackageKeys
                .filter((key) => key !== options.photoPackage)
                .map((key) => ({ value: key, label: label(key) })),
            ]}
          />
        </Field>
        <Field label="Število dni (paket in prevoz za vsak dan)">
          <input
            type="number"
            min={1}
            max={7}
            value={options.days}
            onChange={(event) => update("days", Math.min(7, Math.max(1, Number(event.target.value) || 1)))}
            className={inputClass}
          />
        </Field>
        <Field label={`Dodatne ure na dan (${photographerOffer.extraHourPrice} €/h)`}>
          <input
            type="number"
            min={0}
            max={12}
            value={options.extraHours}
            onChange={(event) => update("extraHours", Math.max(0, Number(event.target.value) || 0))}
            className={inputClass}
          />
        </Field>
      </div>

      <Check checked={options.qrGallery} onChange={(value) => update("qrGallery", value)}>
        Fotografije takoj prek QR kode (+{photographerOffer.qrLivePrice} €)
      </Check>
    </>
  );
}

function BoothFields({ options, update, service }: Props & { service: ServiceConfig }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Paket">
          <Segmented
            value={options.hours}
            onChange={(value) => update("hours", value)}
            options={(["2", "3", "4"] as const).map((hours) => ({
              value: hours,
              label: `${service.packages[hours].shortName} ${hours} h`,
            }))}
          />
        </Field>
        <Field label="Primerjaj s paketom">
          <Segmented
            value={options.compareHours === options.hours ? "" : options.compareHours}
            onChange={(value) => update("compareHours", value)}
            options={[
              { value: "" as const, label: "Brez" },
              ...(["2", "3", "4"] as const)
                .filter((hours) => hours !== options.hours)
                .map((hours) => ({ value: hours, label: `${service.packages[hours].shortName} ${hours} h` })),
            ]}
          />
        </Field>
        <Field label="Število dni (paket in prevoz za vsak dan)">
          <input
            type="number"
            min={1}
            max={7}
            value={options.days}
            onChange={(event) => update("days", Math.min(7, Math.max(1, Number(event.target.value) || 1)))}
            className={inputClass}
          />
        </Field>
        <Field label={`Dodatne ure na dan (${service.extraHourPrice} €/h)`}>
          <input
            type="number"
            min={0}
            max={12}
            value={options.extraHours}
            onChange={(event) => update("extraHours", Math.max(0, Number(event.target.value) || 0))}
            className={inputClass}
          />
        </Field>
        {service.hasAlbum && (
          <>
            <Field label="Album">
              <Segmented
                value={options.albumSize}
                onChange={(value) => update("albumSize", value)}
                options={[
                  { value: "", label: "Brez" },
                  { value: "small", label: "Mali" },
                  { value: "large", label: "Veliki" },
                ]}
              />
            </Field>
            <Field label="Barva albuma">
              <Segmented
                value={options.albumColor}
                onChange={(value) => update("albumColor", value)}
                options={[
                  { value: "", label: "Ni izbrana" },
                  { value: "black", label: "Črn" },
                  { value: "white", label: "Bel" },
                ]}
              />
            </Field>
          </>
        )}
      </div>

      <div className="flex flex-wrap gap-x-6 gap-y-2">
        <Check checked={options.qrGallery} onChange={(value) => update("qrGallery", value)}>
          QR galerija (+{service.qrGalleryPrice} €)
        </Check>
        {options.qrGallery && service.qrGalleryPrice > qrGalleryPromoPrice && (
          <Check checked={options.qrGalleryPromo} onChange={(value) => update("qrGalleryPromo", value)}>
            Promocija QR galerije ({qrGalleryPromoPrice} € namesto {service.qrGalleryPrice} €)
          </Check>
        )}
      </div>

    </>
  );
}

export function OfferFormFields({ options, update, prefill }: Props & { prefill?: PrefillState }) {
  const isTables = options.service === "tables";
  const isPhotographer = options.service === "photographer";
  const noDistance = options.locationUnknown || options.pickup;
  return (
    <>
      <div className="rounded-xl border border-adm-accent/40 bg-adm-card p-4">
        <p className="text-sm font-medium">Koliko km je do kraja dogodka (v eno smer, iz Lenarta)?</p>
        {isBoothService(options.service) && <p className="text-xs text-adm-muted">Vnesi celotno razdaljo. Prvih 20 km se odšteje samodejno.</p>}
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Field label="Razdalja (km)">
            <input
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              disabled={noDistance}
              value={options.distanceKm ?? ""}
              onChange={(event) => update("distanceKm", event.target.value === "" ? null : Number(event.target.value))}
              className={inputClass}
              autoFocus
            />
          </Field>
          <Field label="Cena na km (€)">
            <input
              type="number"
              min={0}
              step={0.01}
              disabled={noDistance}
              value={options.pricePerKm}
              onChange={(event) => update("pricePerKm", Number(event.target.value))}
              className={inputClass}
            />
          </Field>
        </div>
        <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
          {isTables && (
            <Check checked={options.pickup} onChange={(value) => update("pickup", value)}>
              Osebni prevzem (brez prevoza)
            </Check>
          )}
          <Check checked={options.locationUnknown} onChange={(value) => update("locationUnknown", value)}>
            Ne vemo lokacije (prevoz ne bo zaračunan)
          </Check>
        </div>
      </div>

      {isBoothService(options.service)
        ? <BoothFields options={options} update={update} service={services[options.service]} />
        : isPhotographer
          ? <PhotographerFields options={options} update={update} />
          : <TableFields options={options} update={update} />}

      <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
        <div className="space-y-4">
          <Field label="Veljavnost (dni)">
            <input
              type="number"
              min={1}
              max={90}
              value={options.validityDays}
              onChange={(event) => update("validityDays", Math.max(1, Number(event.target.value) || 1))}
              className={inputClass}
            />
          </Field>
          <Field label="Popust brez prevoza (%)">
            <input
              type="number"
              min={0}
              max={50}
              step={1}
              value={options.discountPercent}
              onChange={(event) => update("discountPercent", Math.min(50, Math.max(0, Number(event.target.value) || 0)))}
              className={inputClass}
            />
          </Field>
        </div>
        <Field label="Dodatna navodila za Claude">
          <textarea
            rows={3}
            value={options.instructions}
            onChange={(event) => update("instructions", event.target.value)}
            placeholder={isTables
              ? "npr. 25. 10. je tudi prost, opozori, da sta oba datuma nedelja"
              : isPhotographer
                ? "npr. poroka, obred ob 14.00 v cerkvi, nato fotografiranje para in svatov"
                : "npr. naročnik je OŠ Lenart, dogodek 17.00–21.00, tema noč čarovnic"}
            className={inputClass}
          />
          {prefill && !isTables && !isPhotographer && (
            <div className="mt-2 space-y-2">
              <button
                type="button"
                onClick={prefill.run}
                disabled={prefill.loading}
                className="rounded-full border border-adm-ink/20 bg-adm-card px-3 py-1.5 text-sm hover:border-adm-accent disabled:opacity-50"
              >
                {prefill.loading ? "Claude bere povpraševanje …" : "Izpolni iz povpraševanja in navodil"}
              </button>
              {prefill.notes.length > 0 && (
                <ul className="list-disc space-y-0.5 pl-5 text-xs text-adm-muted">
                  {prefill.notes.map((note, index) => <li key={index}>{note}</li>)}
                </ul>
              )}
            </div>
          )}
        </Field>
      </div>
    </>
  );
}
