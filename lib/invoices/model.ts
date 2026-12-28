import { z } from "zod";

export const issuer = {
  name: "MIPA, računalniško programiranje, Mitja Pak s.p.",
  shortName: "MIPA, Mitja Pak s.p.",
  address: "Slomškova ulica 1",
  city: "2230 Lenart v Slov. goricah",
};

const field = (length: number) =>
  z
    .string()
    .trim()
    .max(length, "Predolgo polje.")
    .regex(/^[^\r\n\t]*$/, "Odstrani prelom vrstice.");
export const invoiceSchema = z.object({
  number: field(12),
  preferredNumber: z.string().regex(/^\d{2}-\d{4,8}$/).optional(),
  name: field(160),
  address: field(100),
  city: field(70),
  tax: field(30),
  purchaseOrder: field(160).optional(),
  place: field(50),
  date: z.iso.date(),
  service: z.iso.date(),
  due: z.iso.date(),
  items: z
    .array(
      z.object({
        description: field(300),
        quantity: field(10),
        unit: field(10),
        price: field(12),
      }),
    )
    .min(1)
    .max(50),
});

export const mailSchema = z.object({
  to: field(254),
  intro: z.string().trim().max(6000),
  review: z.boolean(),
  gallery: field(2048),
  zip: field(2048),
  signature: z.string().trim().max(400),
});
export type Invoice = z.infer<typeof invoiceSchema>;
export type InvoiceMail = z.infer<typeof mailSchema>;
export type SavedInvoice = {
  id: number;
  revision: number;
  source: string | null;
  data: Invoice;
  mail: InvoiceMail;
  state: "draft" | "issued" | "sending" | "uncertain" | "sent";
};

export const stateLabels = {
  draft: "Osnutek",
  issued: "Izdan",
  sending: "Pošiljanje",
  uncertain: "Preveri dostavo",
  sent: "Poslan",
};
export const reviewUrl = "https://g.page/r/CVcvCdR4KEYAEAE/review";
export const emptyItem = { description: "", quantity: "1", unit: "kos", price: "" };

export function blankInvoice(today: string): Invoice {
  const due = new Date(today + "T12:00:00Z");
  due.setUTCDate(due.getUTCDate() + 14);
  return {
    number: "",
    name: "",
    address: "",
    city: "",
    tax: "",
    purchaseOrder: "",
    place: "Maribor",
    date: today,
    service: today,
    due: due.toISOString().slice(0, 10),
    items: [{ ...emptyItem }],
  };
}

export function blankMail(): InvoiceMail {
  return {
    to: "",
    review: true,
    gallery: "",
    zip: "",
    intro: "Pozdravljeni,\n\nše enkrat hvala za vse. Bili ste super!\nV priponki vam pošiljamo račun za naše storitve.",
    signature: "Lep pozdrav,\nMaja | Eventaj.si",
  };
}

export function mailParts(mail: InvoiceMail) {
  const parts: { text: string; url?: string }[] = [{ text: mail.intro }];
  if (mail.review)
    parts.push({ text: "Zelo bi nam pomagalo, če bi si vzeli dve minuti in nas ocenili na Googlu.", url: reviewUrl });
  if (mail.gallery) parts.push({ text: "Tukaj si lahko ogledate galerijo fotografij.", url: mail.gallery });
  if (mail.zip)
    parts.push({ text: "Fotografije si lahko prenesete tudi v datoteki ZIP. Povezava velja 2 dni.", url: mail.zip });
  if (mail.signature) parts.push({ text: mail.signature });
  return parts;
}

export function mailError(mail: InvoiceMail) {
  if (!z.email().safeParse(mail.to).success) return "Vpiši veljaven e-naslov prejemnika.";
  if (!mail.intro) return "Vpiši spremno sporočilo.";
  for (const url of [mail.gallery, mail.zip]) {
    if (!url) continue;
    if (!/^https:\/\/[^\s]+$/i.test(url) || !URL.canParse(url) || new URL(url).username || new URL(url).password)
      return "Za galerijo in ZIP uporabi veljavni povezavi HTTPS ali pusti polji prazni.";
  }
}

export function cents(value: string) {
  if (!/^-?\d+([.,]\d{1,2})?$/.test(value)) return NaN;
  const [whole, fraction = ""] = value.replace(",", ".").split(".");
  return (value.startsWith("-") ? -1 : 1) * (Math.abs(Number(whole)) * 100 + Number(fraction.padEnd(2, "0")));
}
export function lineTotal(item: Invoice["items"][number]) {
  const product = cents(item.quantity) * cents(item.price);
  return Math.sign(product) * Math.round(Math.abs(product) / 100);
}
export function total(data: Invoice) {
  return data.items.reduce((sum, item) => sum + lineTotal(item), 0);
}
export const euro = (value: number) =>
  Number.isFinite(value)
    ? (value / 100).toLocaleString("sl-SI", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €"
    : "–";
export const reference = (number: string) => "SI00 " + number.replace("-", "");

// Last number issued outside Eventaj before the switch. Later years start at one.
export function nextInvoiceNumber(date: string, lastIssued: Record<string, number>, preferredNumber?: string) {
  const year = date.slice(0, 4);
  if (!/^\d{4}$/.test(year)) return "";
  const last = Math.max(lastIssued[year] ?? 0, year === "2026" ? 41 : 0);
  const format = (n: number) => year.slice(-2) + "-" + String(n).padStart(4, "0");
  // A draft may request the following slot, but never reuse an issued number.
  return preferredNumber === format(last + 2) ? preferredNumber : format(last + 1);
}

export function invoiceError(data: Invoice) {
  if (!/^\d{2}-\d{4,8}$/.test(data.number) || !data.number.startsWith(data.date.slice(2, 4) + "-"))
    return "Preveri datum izdaje in številko računa.";
  if (!data.name || !data.address || !data.city || !data.place)
    return "Dopolni naziv, naslov, pošto naročnika in kraj izdaje.";
  if (data.due < data.date) return "Rok plačila ne sme biti pred izdajo.";
  for (const item of data.items) {
    if (
      !item.description ||
      !item.unit ||
      !/^\d{1,5}([.,]\d{1,2})?$/.test(item.quantity) ||
      cents(item.quantity) <= 0 ||
      !/^-?\d{1,7}([.,]\d{1,2})?$/.test(item.price)
    )
      return "Preveri opis, enoto, količino in ceno vsake postavke. Uporabi največ dve decimalki.";
  }
  if (total(data) < 1 || total(data) > 99999999999) return "Preveri skupni znesek za nakazilo.";
}

export type Source = {
  key: string;
  date: string;
  name: string;
  service: string;
  email: string;
  amount: number | null;
  cash: number | null;
  paid: boolean | null;
};
type CashEvent = Pick<Source, "date" | "name" | "service">;
export type CashSettlement = CashEvent & {
  id: number;
  revision: number;
  source: string;
  hasDraft: boolean;
};

export type InvoiceSummary = Pick<SavedInvoice, "id" | "revision" | "state" | "source"> & {
  date: string;
  number: string;
  name: string;
  amount: number;
  due: string;
};

// Cash markers use the same unique source as drafts to prevent duplicate billing.
// A marker may stand alone or sit alongside the original draft until restored.
export type InvoiceRow = Pick<SavedInvoice, "id" | "revision" | "source" | "state"> & {
  data: Invoice | { cashSettlement: CashEvent };
};

export function splitInvoiceRows(rows: InvoiceRow[]) {
  const invoices: InvoiceSummary[] = [];
  const cash: CashSettlement[] = [];
  for (const { id, revision, source, state, data } of rows) {
    if ("cashSettlement" in data) {
      if (!source) throw new Error("Manjka povezava gotovinskega plačila z dogodkom.");
      cash.push({ id, revision, source, hasDraft: "items" in data, ...data.cashSettlement });
      continue;
    }
    invoices.push({
      id,
      revision,
      source,
      state,
      name: data.name,
      date: data.date,
      due: data.due,
      number: state === "draft" ? "" : data.number,
      amount: total(data),
    });
  }
  return { invoices, cash };
}
