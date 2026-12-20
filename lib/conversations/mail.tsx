import { render, Text } from "@react-email/components";
import { BrandEmail } from "@/emails/brand";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Offer } from "@/lib/db/offers";
import { formatNumericSlovenianDate } from "@/lib/slovenian-date";

export const mailEnabled = () =>
  process.env.CONVERSATIONS_SEND === "true" ||
  (process.env.CONVERSATIONS_SEND !== "false" && process.env.VERCEL_ENV === "production");

export const replyTo = "info@eventaj.si";

export function reminderText(expires: string) {
  return `Pozdravljeni!\n\nNaša ponudba velja do ${formatNumericSlovenianDate(expires)}. Ste se že odločili glede najema? Če imate še kakšno vprašanje, vam z veseljem pomagamo.\n\nLep pozdrav,\nMitja Pak`;
}

export function timingText(date: string) {
  return `Pozdravljeni!\n\nZa ${formatNumericSlovenianDate(date)} smo prejeli še eno povpraševanje. Nam lahko prosim sporočite, od katere do katere ure načrtujete najem? Tako bomo lažje preverili, ali lahko izvedemo oba dogodka.\n\nHvala in lep pozdrav,\nMitja Pak`;
}

export function declineText(date: string) {
  return `Pozdravljeni!\n\nHvala za povpraševanje. Žal za želeni termin ${formatNumericSlovenianDate(date)} nismo več na voljo. Če vam ustreza drug termin, ga z veseljem preverimo.\n\nLep pozdrav,\nMitja Pak`;
}

export async function brandImages() {
  const [signature, logo] = await Promise.all([
    readFile(path.join(process.cwd(), "email-podpis", "eventaj-podpis-temen.png")),
    readFile(path.join(process.cwd(), "lib", "offers", "assets", "logo.png")),
  ]);
  return [
    {
      filename: "Eventaj.png",
      content: signature.toString("base64"),
      content_id: "eventaj-signature",
      content_type: "image/png",
    },
    { filename: "Eventaj-logo.png", content: logo.toString("base64"), content_id: "eventaj-logo", content_type: "image/png" },
  ];
}

export async function buildMail(id: number, to: string, text: string, offer?: Offer, replyId?: string) {
  const images = await brandImages();
  const html = await render(
    <BrandEmail id={id} label={offer ? "Ponudba " + offer.number : "Povpraševanje"}>
      {text.split(/\n\s*\n/).map((part, i) => (
        <Text key={i} style={{ whiteSpace: "pre-line", fontSize: "15px", lineHeight: "23px", margin: "0 0 15px" }}>
          {part}
        </Text>
      ))}
    </BrandEmail>,
  );
  let pdf: Buffer | undefined;
  if (offer) {
    const [{ renderToBuffer }, { OfferDocument }] = await Promise.all([
      import("@react-pdf/renderer"),
      import("@/lib/offers/pdf/offer-document"),
    ]);
    pdf = await renderToBuffer(<OfferDocument offer={offer} />);
  }
  return {
    from: "Eventaj.si <info@eventaj.si>",
    to: [to],
    reply_to: replyTo,
    subject: `Eventaj.si · ${offer ? "Ponudba " + offer.number : "Povpraševanje"} [P-${id}]`,
    ...(replyId && /^<[^<>\s]+@[^<>\s]+>$/.test(replyId) && { headers: { "In-Reply-To": replyId, References: replyId } }),
    html,
    text: text + "\n\nEventaj.si · +386 31 285 143 · info@eventaj.si · www.eventaj.si",
    attachments: [
      images[0],
      ...(pdf && offer ? [{ filename: `Ponudba-${offer.number}-Eventaj.pdf`, content: pdf.toString("base64") }] : []),
      images[1],
    ],
  };
}

// The installed SDK predates inline attachment IDs. Use Resend's HTTP API for CID and idempotency.
export async function deliver(mail: Awaited<ReturnType<typeof buildMail>>, key: string) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Idempotency-Key": key,
    },
    body: JSON.stringify(mail),
    signal: AbortSignal.timeout(20000),
  });
  const result = await response.json();
  if (!response.ok || !result.id) throw new Error(`Resend HTTP ${response.status}`);
  return result.id as string;
}
