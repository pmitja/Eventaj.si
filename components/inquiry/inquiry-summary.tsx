import { albumColorLabels, albumSizeLabels } from "@/content/eventaj/album-pricing";
import { getSelectionsFulfillmentLabel } from "@/content/eventaj/equipment";
import { photographerQrLivePrice } from "@/content/eventaj/photographer";
import { formatSlovenianDate } from "@/lib/slovenian-date";
import { formatPrice, type InquiryQuote } from "./inquiry-quote";
import type { InquiryData } from "./inquiry-types";

export function InquirySummary({ data, quote, onEdit }: {
  data: InquiryData;
  quote: InquiryQuote;
  onEdit: (step: 1 | 2) => void;
}) {
  const editClass = "min-h-11 shrink-0 font-medium text-[var(--ev-wine)] underline underline-offset-4";
  return (
    <section aria-label="Povzetek povpraševanja" className="mb-6 divide-y divide-[var(--ev-rule)] rounded-[14px] bg-[var(--ev-porcelain)] px-4 text-sm [overflow-wrap:anywhere]">
      <div className="flex items-start justify-between gap-3 py-1">
        <div className="py-3">
          <h3 className="font-semibold">{quote.serviceLabel}</h3>
          <ul className="space-y-1 text-[var(--ev-stone)] [&:not(:empty)]:mt-1">
            {data.eventType && <li>{data.eventType}</li>}
            {quote.serviceType === "basic" && data.albumSize && (
              <li>
                {albumSizeLabels[data.albumSize]}{data.albumColor && `, ${albumColorLabels[data.albumColor]}`}
                {" · "}{quote.albumPrice ? `+${formatPrice(quote.albumPrice)}` : "vključen"}
              </li>
            )}
            {quote.qrGallery && <li>QR galerija · {quote.galleryPrice ? `+${formatPrice(quote.galleryPrice)}` : "vključena"}</li>}
            {quote.livePhotos && <li>Fotografije takoj prek QR kode · +{formatPrice(photographerQrLivePrice)}</li>}
            {quote.selectedExtras.map(({ key, label, price }) => <li key={key}>{label} · +{formatPrice(price)}</li>)}
            {quote.equipment.items.map(({ product, quantity, details, price }) => (
              <li key={product.id}>
                {quantity} × {product.name}{details && `, ${details}`} · {formatPrice(price)}
              </li>
            ))}
          </ul>
        </div>
        <button type="button" aria-label="Uredi storitev in dodatke" className={editClass} onClick={() => onEdit(1)}>Uredi</button>
      </div>
      <div className="flex items-start justify-between gap-3 py-1">
        <div className="py-3">
          <p className="font-semibold">{formatSlovenianDate(data.date)}{data.startTime && quote.serviceType !== "equipment" && ` ob ${data.startTime}`}</p>
          <p className="text-[var(--ev-stone)]">{data.location}</p>
          {quote.equipment.items.length > 0 && <p className="text-[var(--ev-stone)]">{getSelectionsFulfillmentLabel(data.equipmentSelections)}</p>}
        </div>
        <button type="button" aria-label="Uredi datum in kraj" className={editClass} onClick={() => onEdit(2)}>Uredi</button>
      </div>
    </section>
  );
}
