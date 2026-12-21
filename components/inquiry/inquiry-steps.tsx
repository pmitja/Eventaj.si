import { Check, ChevronDown, Pencil, Plus } from "lucide-react";
import { useState } from "react";
import { SlovenianDatePicker } from "@/components/ui/slovenian-date-picker";
import { getSelectionsFulfillmentLabel } from "@/content/eventaj/equipment";
import { photographerHourOptions, photographerInquiryType, photographerQrLivePrice } from "@/content/eventaj/photographer";
import { cn } from "@/lib/utils";
import { EquipmentPicker } from "./equipment-picker";
import { Field, PillGrid } from "./inquiry-fields";
import { durationLabel, formatPrice, type InquiryQuote } from "./inquiry-quote";
import type { InquiryData } from "./inquiry-types";
import { QrGalleryInfo } from "./qr-gallery-info";

type StepProps = {
  data: InquiryData;
  update: <K extends keyof InquiryData>(key: K, value: InquiryData[K]) => void;
};

function AddControl({ selected, edit = false }: { selected: boolean; edit?: boolean }) {
  const Icon = selected ? (edit ? Pencil : Check) : Plus;
  return (
    <span className={cn(
      "grid size-9 shrink-0 place-items-center rounded-full border transition-colors",
      selected
        ? "border-[var(--ev-night)] bg-[var(--ev-night)] text-[var(--ev-white)]"
        : "border-[var(--ev-rule)] group-hover:bg-[var(--ev-porcelain)]",
    )}>
      <Icon aria-hidden="true" size={selected && edit ? 15 : 18} />
    </span>
  );
}

export function InquiryStepService({ data, update, quote }: StepProps & { quote: InquiryQuote }) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const equipmentOnly = quote.serviceType === "equipment";
  const photographer = quote.serviceType === "photographer";
  const hasEquipment = quote.equipment.items.length > 0;
  const hasQr = photographer ? quote.livePhotos : quote.qrGallery;
  const qrName = photographer ? "Fotografije prek QR kode" : "QR galerija";
  const extended = !photographer && Number(data.hours) > 4;

  return (
    <div className="grid grid-cols-1 gap-6">
      <PillGrid
        columns="grid-cols-2 [&>button:last-child]:col-span-2"
        items={["Photo Booth", "360° Booth", "Oba", photographerInquiryType, "Oprema za dogodke"]}
        value={data.type}
        onChange={(value) => {
          update("type", value);
          if (value === "Oprema za dogodke") setPickerOpen(true);
        }}
      />
      {data.type && !equipmentOnly && (
        <Field label={photographer ? "Trajanje fotografiranja" : "Trajanje najema"} required>
          <PillGrid
            columns={photographer ? "grid-cols-3" : "grid-cols-4"}
            items={photographer ? photographerHourOptions : ["2", "3", "4"]}
            format={durationLabel}
            value={data.hours}
            onChange={(value) => update("hours", value)}
          >
            {!photographer && (
              <div className={cn(
                "relative flex items-center justify-center gap-1 rounded-[12px] border text-sm font-medium focus-within:ring-2 focus-within:ring-[var(--ev-wine)]",
                extended ? "border-[var(--ev-night)] bg-[var(--ev-night)] text-[var(--ev-white)]" : "border-[var(--ev-rule)]",
              )}>
                {extended ? durationLabel(data.hours) : "Več"}
                <ChevronDown size={14} aria-hidden="true" />
                <select
                  aria-label="Trajanje nad štiri ure"
                  className="absolute inset-0 h-full w-full cursor-pointer text-base opacity-0"
                  value={extended ? data.hours : ""}
                  onChange={(event) => update("hours", event.target.value)}
                >
                  <option value="" disabled>Izberi trajanje</option>
                  {["5", "6", "7", "8"].map((hours) => <option key={hours} value={hours}>{durationLabel(hours)}</option>)}
                </select>
              </div>
            )}
          </PillGrid>
          {photographer && <p className="mt-2 text-sm text-[var(--ev-stone)]">Urejanje fotografij je vključeno v ceno.</p>}
        </Field>
      )}
      {data.type && (
        <Field label={equipmentOnly ? "Izbrana oprema" : "Dodatki po želji"} required={equipmentOnly}>
          <div className="divide-y divide-[var(--ev-rule)] border-y border-[var(--ev-rule)]">
            {!equipmentOnly && (
              <div className="flex items-center gap-1">
                <div className="min-w-0 flex-1 py-3">
                  <div className="flex items-center">
                    <span className="font-medium">{qrName}</span>
                    {!photographer && (
                      <QrGalleryInfo selected={hasQr} price={quote.galleryPrice} onAdd={() => update("qrGallery", true)} />
                    )}
                  </div>
                  <p className="text-[13px] text-[var(--ev-stone)]">
                    {photographer ? "Dostop že med dogodkom" : "Fotografije in videi gostov"}
                  </p>
                </div>
                <button
                  type="button"
                  className="group flex min-h-14 shrink-0 items-center gap-3 text-sm font-medium"
                  aria-label={qrName}
                  aria-pressed={hasQr}
                  onClick={() => update(photographer ? "photographerQrLive" : "qrGallery", !hasQr)}
                >
                  +{formatPrice(photographer ? photographerQrLivePrice : quote.galleryPrice)}
                  <AddControl selected={hasQr} />
                </button>
              </div>
            )}
            {quote.configuredExtras.map(({ key, label, price, selected }) => (
              <button
                key={key}
                type="button"
                className="group flex w-full items-center gap-3 py-3 text-left"
                aria-pressed={selected}
                onClick={() => update(key, !selected)}
              >
                <span className="flex-1 font-medium">{label}</span>
                <span className="text-sm font-medium">+{formatPrice(price)}</span>
                <AddControl selected={selected} />
              </button>
            ))}
            <button type="button" onClick={() => setPickerOpen(true)} className="group flex w-full items-center justify-between gap-3 py-3 text-left">
              <span className="min-w-0 [overflow-wrap:anywhere]">
                <span className="block font-medium">{hasEquipment ? "Uredi opremo" : equipmentOnly ? "Izberi opremo" : "Dodaj opremo"}</span>
                <span className="block text-[13px] text-[var(--ev-stone)]">
                  {hasEquipment
                    ? quote.equipment.items.map(({ product, quantity }) => `${quantity} × ${product.name}`).join(", ")
                    : "Mize, table, igre in drugo"}
                </span>
              </span>
              {hasEquipment && <span className="ml-auto shrink-0 text-sm font-medium">{!equipmentOnly && "+"}{formatPrice(quote.equipment.total)}</span>}
              <AddControl selected={hasEquipment} edit />
            </button>
          </div>
        </Field>
      )}
      {pickerOpen && (
        <EquipmentPicker
          selections={data.equipmentSelections}
          onConfirm={(selections) => {
            update("equipmentSelections", selections);
            setPickerOpen(false);
          }}
          onClose={() => setPickerOpen(false)}
        />
      )}
    </div>
  );
}

export function InquiryStepDetails({ data, update }: StepProps) {
  const deliveryLabel = getSelectionsFulfillmentLabel(data.equipmentSelections);

  return (
    <div className="grid grid-cols-1 gap-6">
      <Field label="Datum dogodka" required>
        <SlovenianDatePicker
          value={data.date}
          onChange={(value) => update("date", value)}
          required
        />
      </Field>
      {data.type !== "Oprema za dogodke" && (
        <Field label="Ura začetka najema (neobvezno)" htmlFor="inquiry-start">
          <input id="inquiry-start" type="time" value={data.startTime} onChange={(event) => update("startTime", event.target.value)} className="eventaj-input" />
        </Field>
      )}
      <Field label="Kraj dogodka" htmlFor="inquiry-location" required>
        <input
          id="inquiry-location"
          type="text"
          placeholder="npr. Ljubljana"
          value={data.location}
          onChange={(event) => update("location", event.target.value)}
          className="eventaj-input"
          required
        />
      </Field>
      {data.equipmentSelections.length > 0 && (
        <Field label="Način dostave">
          <div className="eventaj-input flex items-center text-sm">{deliveryLabel}</div>
          <p className="mt-3 text-xs leading-relaxed text-[var(--eventaj-muted)]">
            Strošek dostave oziroma prevoza potrdimo v ponudbi.
          </p>
        </Field>
      )}
    </div>
  );
}

export function InquiryStepContact({ data, update }: StepProps) {
  return (
    <div className="grid grid-cols-1 gap-6">
      <Field label="Ime in priimek" htmlFor="inquiry-name" required>
        <input
          id="inquiry-name"
          type="text"
          autoComplete="name"
          value={data.name}
          onChange={(event) => update("name", event.target.value)}
          className="eventaj-input"
          required
        />
      </Field>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field label="E-pošta" htmlFor="inquiry-email" required>
          <input
            id="inquiry-email"
            type="email"
            autoComplete="email"
            value={data.email}
            onChange={(event) => update("email", event.target.value)}
            className="eventaj-input"
            required
          />
        </Field>
        <Field label="Telefon" htmlFor="inquiry-phone" required>
          <input
            id="inquiry-phone"
            type="tel"
            autoComplete="tel"
            value={data.phone}
            onChange={(event) => update("phone", event.target.value)}
            className="eventaj-input"
            required
          />
        </Field>
      </div>
      <Field label="Dodatne informacije (opcijsko)" htmlFor="inquiry-notes">
        <textarea
          id="inquiry-notes"
          rows={3}
          placeholder="Npr. želena postavitev, personalizacija, dodatne ure ali posebne želje."
          value={data.notes}
          onChange={(event) => update("notes", event.target.value)}
          className="eventaj-input resize-y"
        />
      </Field>
    </div>
  );
}
