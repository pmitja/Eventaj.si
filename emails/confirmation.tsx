import { Column, Row, Section, Text } from "@react-email/components";
import type { FormField } from "@/components/forms/booking-form";
import { photoBoothQrGalleryPrice, qrGalleryPrice } from "@/content/eventaj/qr-gallery-pricing";
import { albumColorLabels, albumSizeLabels, getAlbumPrice } from "@/content/eventaj/album-pricing";
import { formatSlovenianDate } from "@/lib/slovenian-date";
import { BrandEmail } from "./brand";
import { retroPhoto, retroVideo } from "@/content/eventaj/retro";
import { vintageInquiryType, vintagePackage } from "@/content/eventaj/vintage";

export type ReceiptProps = { formData: FormField; id?: number };

export function InquiryReceipt({ formData: d, id, internalTotal }: ReceiptProps & { internalTotal?: number }) {
  const internal = internalTotal !== undefined;
  const title = internal ? "Novo povpraševanje" : "Hvala za povpraševanje!";
  const service = {
    basic: "Photo Booth",
    "360": "360° Booth",
    both: "Photo Booth + 360° Booth",
    equipment: "Oprema za dogodke",
    photographer: "Fotografiranje dogodkov",
    vintage: vintageInquiryType,
    retroPhoto: retroPhoto.name,
    retroVideo: retroVideo.name,
  }[d.type];
  const album =
    d.albumSize && d.type === "basic"
      ? [
          albumSizeLabels[d.albumSize],
          d.albumColor && albumColorLabels[d.albumColor],
          getAlbumPrice(d.hours, d.albumSize) ? "+" + getAlbumPrice(d.hours, d.albumSize) + " €" : "vključen v paket",
        ]
          .filter(Boolean)
          .join(", ")
      : "";
  const fields = [
    ["Storitev", service],
    ["Datum", d.date && formatSlovenianDate(d.date)],
    ["Lokacija", d.location],
    ["Začetek najema", d.startTime],
    [d.type.startsWith("retro") ? "Paket" : "Trajanje", d.hours && (/^\d+$/.test(d.hours) && d.type !== "equipment" ? d.hours + " h" : d.hours)],
    ["Dogodek", d.eventType],
    ["Gostov", d.guests],
    ["Album", album],
    ["QR galerija", d.qrGallery && (d.type === "vintage" && vintagePackage(d.hours)?.includesQr
      ? "vključena v paket" : "+" + (d.type === "360" || d.type === "retroVideo" || (d.type === "retroPhoto" && d.hours !== retroPhoto.options[1]) ? qrGalleryPrice : photoBoothQrGalleryPrice) + " €")],
    ["Izdelek", d.product],
    ["Količina", d.quantity],
    ["Prt", d.tableclothColor],
    ["Prevzem ali dostava", d.fulfillment],
    ["Oprema", d.equipmentSummary],
    ["Ime", d.name],
    ["E-pošta", d.email],
    ["Telefon", d.phone],
    [d.type === "both" || (d.type === "retroPhoto" && d.hours !== retroPhoto.options[0]) ? "Dodatki in oprema" : "Okvirna cena", internalTotal && internalTotal + " €"],
  ].filter(([, v]) => v);
  return (
    <BrandEmail
      id={id}
      title={title}
      label={internal ? "Spletni obrazec" : "Potrdilo o prejemu"}
      preview={internal ? title : "Prejeli smo vaše povpraševanje in preverjamo termin."}
    >
      {!internal && (
        <Text style={paragraph}>
          Prejeli smo vaše podatke in preverjamo termin. Ponudbo ali vprašanje za dopolnitev vam pošljemo na ta e-naslov.
        </Text>
      )}
      <Section style={{ backgroundColor: "#f8f2eb", borderRadius: "14px", padding: "14px 18px", margin: "18px 0" }}>
        {fields.map(([label, value]) => (
          <Row key={String(label)}>
            <Column
              style={{
                width: "36%",
                padding: "5px 8px 5px 0",
                fontSize: "13px",
                lineHeight: "19px",
                verticalAlign: "top",
                color: "#715d60",
              }}
            >
              {label}
            </Column>
            <Column
              style={{
                fontSize: "14px",
                fontWeight: 600,
                lineHeight: "19px",
                padding: "5px 0",
                wordBreak: "break-word",
                whiteSpace: "pre-line",
              }}
            >
              {value}
            </Column>
          </Row>
        ))}
      </Section>
      {/* Free-form notes only belong in the team's notification. */}
      {internal ? (
        d.message && <Text style={{ ...paragraph, whiteSpace: "pre-line" }}>{d.message}</Text>
      ) : (
        <Text style={paragraph}>
          Želite kaj dopolniti? Odgovorite na to sporočilo. Za rezervacijo termina boste po prejemu ponudbe potrebovali še pisno
          potrditev.
        </Text>
      )}
    </BrandEmail>
  );
}
const paragraph = { margin: "0", color: "#48373e", fontSize: "15px", lineHeight: "23px" };
export const ConfirmationEmail = (props: ReceiptProps) => <InquiryReceipt {...props} />;
export default ConfirmationEmail;
