"use client";

import { ArrowLeft, FileText, Paperclip, Plus, Send, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/app/admin/_components/page-header";
import { Panel } from "@/app/admin/_components/panel";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import {
  blankInvoice,
  blankMail,
  emptyItem,
  euro,
  invoiceError,
  lineTotal,
  mailError,
  mailParts,
  nextInvoiceNumber,
  reference,
  stateLabels,
  total,
  type Invoice,
  type InvoiceMail,
  type SavedInvoice,
  type Source,
} from "@/lib/invoices/model";
import { formatNumericSlovenianDate as date } from "@/lib/slovenian-date";
import { cn } from "@/lib/utils";
import { previewInvoice, resolveDelivery, saveInvoice, saveLetter, sendInvoice } from "./actions";
import { field, primary, secondary } from "./list";
import { invoiceCatalog } from "@/lib/invoices/catalog";
import { CompanyInput } from "./company-input";

type Props = {
  lastIssued: Record<string, number>;
  today?: string;
  initial?: { data: Invoice; mail: InvoiceMail; offer?: string };
  saved?: SavedInvoice;
  source?: Source;
};
type Modal = "pdf" | "issue" | "send" | null;

function Label({ title, children, wide = false }: { title: string; children: ReactNode; wide?: boolean }) {
  return (
    <label className={cn("flex min-w-0 flex-col gap-1.5 text-[13px] font-medium text-adm-sub", wide && "sm:col-span-2")}>
      {title}
      {children}
    </label>
  );
}

export function InvoiceEditor({ today, initial, saved, source, lastIssued }: Props) {
  const router = useRouter();
  const [draft, setData] = useState(() => initial?.data ?? blankInvoice(today!));
  const [latest, setLatest] = useState(lastIssued);
  const [mail, setMail] = useState(() => initial?.mail ?? blankMail());
  const [pending, setPending] = useState(false);
  const [modal, setModal] = useState<Modal>(null);
  const [preview, setPreview] = useState("");
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  const issued = !!saved && saved.state !== "draft";
  const data = issued ? draft : { ...draft, number: nextInvoiceNumber(draft.date, latest) };
  const locked = issued && saved.state !== "issued";
  const key = saved ? { id: saved.id, revision: saved.revision } : null;
  const amount = total(data);
  const catalog = invoiceCatalog(data.service);
  const pdf = "/api/admin/invoices?id=" + saved?.id;
  const edit = (index: number, change: Partial<Invoice["items"][number]>) =>
    setData({ ...data, items: data.items.map((v, i) => (i === index ? { ...v, ...change } : v)) });
  const input = (key: Exclude<keyof Invoice, "items">, label: string, type = "text", wide = false) => (
    <Label title={label} wide={wide}>
      <input
        type={type}
        className={field}
        disabled={issued}
        value={data[key]}
        onChange={(e) => setData({ ...data, [key]: e.target.value })}
      />
    </Label>
  );
  const letter = (key: Exclude<keyof InvoiceMail, "review">, label: string, rows?: number) => {
    const props = {
      className: field,
      value: mail[key],
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        setMail({ ...mail, [key]: e.target.value }),
    };
    return (
      <Label title={label}>
        {rows ? (
          <textarea {...props} rows={rows} />
        ) : (
          <input {...props} type={key === "to" ? "email" : "url"} placeholder={key === "to" ? "" : "https://…"} />
        )}
      </Label>
    );
  };

  function check(action: "send" | "issue") {
    const error = action === "send" ? mailError(mail) : invoiceError(data);
    if (error) return toast.error(error);
    setModal(action);
  }

  async function run(action: "preview" | "save" | "issue" | "send" | "verified" | "unlock") {
    if (pending) return;
    setPending(true);
    try {
      if (action === "preview") {
        const result = await previewInvoice(data);
        if (!result.pdf) return toast.error(result.error);
        setLatest(result.latest);
        setPreview(
          URL.createObjectURL(
            new Blob([Uint8Array.from(atob(result.pdf), (c) => c.charCodeAt(0))], { type: "application/pdf" }),
          ),
        );
        setModal("pdf");
        return;
      }
      const result =
        action === "send" && key
          ? await sendInvoice(key, mail)
          : (action === "verified" || action === "unlock") && key
            ? await resolveDelivery(key, action === "verified")
            : issued && key
              ? await saveLetter(key, mail)
              : await saveInvoice({ source: source?.key ?? null, saved: key, data, mail }, action === "issue");
      if ("error" in result) {
        toast.error(result.error);
        if (result.latest) {
          setLatest(result.latest);
          setModal(null);
        }
        if (action === "send") {
          setModal(null);
          router.refresh();
        }
        return;
      }
      toast.success(
        action === "send"
          ? "Račun je poslan."
          : action === "issue"
            ? "Račun je izdan. E-pošta še ni poslana."
            : "Shranjeno.",
      );
      setModal(null);
      if (!saved) router.replace("/admin/racuni?id=" + result.id);
      else router.refresh();
    } catch {
      toast.error("Dejanja ni bilo mogoče potrditi. Osveži stran in preveri stanje.");
      if (action === "send") router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <Link href="/admin/racuni" className="flex w-fit items-center gap-2 text-sm text-adm-muted hover:text-adm-ink">
        <ArrowLeft size={16} />
        Vsi računi
      </Link>
      <PageHeader
        title={issued ? "Račun " + data.number : saved ? "Osnutek računa" : "Nov račun"}
        subtitle={[
          saved ? stateLabels[saved.state] : "Osnutek",
          source && source.name,
          initial?.offer && "Ponudba " + initial.offer,
        ]
          .filter(Boolean)
          .join(" · ")}
        action={
          issued ? (
            <a className={secondary} target="_blank" rel="noopener" href={pdf}>
              <FileText size={17} />
              Odpri PDF
            </a>
          ) : (
            <button className={secondary} disabled={pending} onClick={() => run("preview")}>
              <FileText size={17} />
              Predogled PDF
            </button>
          )
        }
      />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(340px,1fr)]">
        <fieldset disabled={pending} className="grid min-w-0 gap-5">
          <Panel title="Podatki za račun" note={issued ? "Izdani račun je zaklenjen." : "Nakazilo na TRR"}>
            <div className="grid min-w-0 gap-4 sm:grid-cols-2">
              <Label title={issued ? "Številka računa" : "Naslednja številka računa"}>
                <input readOnly className={cn(field, "bg-adm-bg font-semibold tabular")} value={data.number} />
              </Label>
              {input("place", "Kraj izdaje")}
              <CompanyInput
                value={data.name}
                disabled={issued}
                onChange={(change) => setData({ ...data, ...change })}
              />
              {input("address", "Ulica in hišna številka")}
              {input("city", "Poštna številka in kraj")}
              {input("tax", "Davčna št. / ID za DDV (neobvezno)")}
              {input("service", "Datum storitve", "date")}
              {input("date", "Datum izdaje", "date")}
              {input("due", "Rok plačila", "date")}
              {(data.purchaseOrder || !issued) && (
                <Label wide title="Po naročilnici št. (neobvezno)">
                  <input
                    className={field}
                    disabled={issued}
                    value={data.purchaseOrder ?? ""}
                    maxLength={160}
                    placeholder="Npr. 2026-123 z dne 15. 12. 2026"
                    onChange={(e) => setData({ ...data, purchaseOrder: e.target.value })}
                  />
                </Label>
              )}
            </div>
            {!issued && (
              <p className="m-0 text-[13px] text-adm-muted">
                Številka se dodeli ob izdaji. Vsako leto se številčenje začne znova glede na datum izdaje.
              </p>
            )}
          </Panel>
          <Panel
            title="Postavke"
            note={
              source && source.amount != null ? "Nakazilo v evidenci · " + euro(Math.round(source.amount * 100)) : undefined
            }
          >
            {data.items.map((item, i) => (
              <div className="grid min-w-0 grid-cols-3 items-end gap-2 border-b border-adm-line pb-4" key={i}>
                {!issued && (
                  <select
                    className={cn(field, "col-span-3 cursor-pointer")}
                    aria-label={`Izberi iz cenika za postavko ${i + 1}`}
                    value=""
                    onChange={(e) => {
                      const [group, index] = e.target.value.split("-").map(Number);
                      const selected = catalog[group].options[index];
                      edit(i, { ...selected, price: String(selected.price).replace(".", ",") });
                    }}
                  >
                    <option value="" disabled>Izberi iz cenika ali vpiši spodaj</option>
                    {catalog.map((group, g) => (
                      <optgroup key={group.label} label={group.label}>
                        {group.options.map((option, j) => (
                          <option key={j} value={`${g}-${j}`}>
                            {option.description} · {euro(Math.round(option.price * 100))}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                )}
                <label className="col-span-3 flex min-w-0 flex-col gap-1.5 text-[13px] text-adm-sub">
                  Opis storitve {i + 1}
                  <textarea
                    disabled={issued}
                    className={field}
                    rows={item.description.length > 50 ? 2 : 1}
                    value={item.description}
                    onChange={(e) => edit(i, { description: e.target.value })}
                  />
                </label>
                <Label title="Količina">
                  <input
                    disabled={issued}
                    className={field}
                    inputMode="decimal"
                    value={item.quantity}
                    onChange={(e) => edit(i, { quantity: e.target.value })}
                  />
                </Label>
                <Label title="Enota">
                  <input
                    disabled={issued}
                    className={field}
                    value={item.unit}
                    onChange={(e) => edit(i, { unit: e.target.value })}
                  />
                </Label>
                <Label title="Cena (€)">
                  <input
                    disabled={issued}
                    className={field}
                    inputMode="decimal"
                    value={item.price}
                    onChange={(e) => edit(i, { price: e.target.value })}
                  />
                </Label>
                <div className="col-span-3 flex items-center justify-between">
                  {!issued && (
                    <button
                      disabled={data.items.length === 1}
                      aria-label={"Odstrani postavko " + (i + 1)}
                      className="inline-flex min-h-10 items-center gap-1.5 text-xs text-adm-muted hover:text-adm-accent disabled:opacity-40"
                      onClick={() => setData({ ...data, items: data.items.filter((_, j) => i !== j) })}
                    >
                      <Trash2 size={15} />
                      Odstrani
                    </button>
                  )}
                  <strong className="ml-auto text-sm tabular">{euro(lineTotal(item))}</strong>
                </div>
              </div>
            ))}
            <div className="flex flex-wrap items-center justify-between gap-3">
              {!issued && (
                <button
                  className={secondary}
                  disabled={data.items.length >= 50}
                  onClick={() => setData({ ...data, items: [...data.items, { ...emptyItem }] })}
                >
                  <Plus size={16} />
                  Dodaj postavko
                </button>
              )}
              <div className="ml-auto text-right">
                <span className="text-sm text-adm-muted">Skupaj za plačilo</span>
                <strong className="block font-display text-3xl tabular">{euro(amount)}</strong>
              </div>
            </div>
            <div className="text-[13px] text-adm-muted">
              UPN QR · OTP banka {data.number && " · " + reference(data.number)}
            </div>
            {!issued &&
              source &&
              (!!source.cash || source.paid || (source.amount != null && Math.round(source.amount * 100) !== amount)) && (
                <p className="m-0 rounded-xl bg-adm-sand p-3 text-sm">
                  Preveri plačilo v evidenci. {source.paid ? "Dogodek je označen kot plačan. " : ""}
                  {source.cash ? "Vpisana je gotovina. " : ""}QR je namenjen nakazilu celotnega zneska.
                </p>
              )}
          </Panel>
        </fieldset>
        <Panel title="Sporočilo stranki" className="gap-4">
          <fieldset className="grid min-w-0 gap-4" disabled={pending || locked}>
            {letter("to", "Prejemnikov e-naslov")}
            {letter("intro", "Sporočilo", 6)}
            <label className="flex min-h-10 items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="size-4 appearance-auto accent-adm-ink"
                checked={mail.review}
                onChange={(e) => setMail({ ...mail, review: e.target.checked })}
              />
              Dodaj prošnjo za oceno na Googlu
            </label>
            {letter("gallery", "Galerija fotografij (neobvezno)")}
            {letter("zip", "Prenos ZIP · velja 2 dni (neobvezno)")}
            {letter("signature", "Pozdrav in podpis", 2)}
          </fieldset>
          <div className="flex gap-2 text-sm text-adm-muted">
            <Paperclip size={17} />
            {issued ? "Racun-" + data.number + "-Eventaj.pdf" : "Po izdaji bo priložen PDF z UPN QR."}
          </div>
          {!locked ? (
            <div className="grid gap-3 border-t border-adm-line pt-4">
              <button className={secondary} disabled={pending} onClick={() => run("save")}>
                {issued ? "Shrani sporočilo" : "Shrani osnutek"}
              </button>
              {issued ? (
                <button className={primary} disabled={pending} onClick={() => check("send")}>
                  <Send size={16} />
                  Preglej in pošlji
                </button>
              ) : (
                <button className={primary} disabled={pending} onClick={() => check("issue")}>
                  Izdaj račun
                </button>
              )}
              <span className="text-center text-[13px] text-adm-muted">
                {issued ? "Pošlješ šele s klikom na »Pošlji« v predogledu." : "Izdaja računa ne pošlje e-pošte."}
              </span>
            </div>
          ) : saved.state === "uncertain" ? (
            <>
              <p className="text-sm">
                Preveri dostavo v Resend in ročno označi izid. Noben od teh gumbov ne pošlje sporočila.
              </p>
              <button disabled={pending} className={secondary} onClick={() => run("verified")}>
                Preverjeno · poslano
              </button>
              <button disabled={pending} className={secondary} onClick={() => run("unlock")}>
                Preverjeno · ni bilo poslano
              </button>
            </>
          ) : (
            <span className="text-sm font-semibold">
              {saved.state === "sent" ? "Sporočilo je poslano." : "Pošiljanje v teku. Čez dve minuti osveži stanje."}
            </span>
          )}
        </Panel>
      </div>
      {modal && (
        <Dialog
          open={modal !== null}
          onOpenChange={(open) => {
            if (!open && !pending) setModal(null);
          }}
        >
          <DialogContent
            className={cn(
              "admin-root max-h-[92dvh] w-[calc(100vw-24px)] max-w-xl overflow-y-auto rounded-[20px] border-adm-line bg-adm-card sm:rounded-[20px]",
              modal === "pdf" && "max-w-4xl",
            )}
          >
            <DialogTitle className="pr-8 font-display text-2xl">
              {modal === "pdf"
                ? "Predogled osnutka"
                : modal === "issue"
                  ? "Izdaj račun " + data.number + "?"
                  : "Račun " + data.number + " · Eventaj.si"}
            </DialogTitle>
            <DialogDescription className="break-words text-sm text-adm-sub">
              {modal === "send" ? "Prejemnik · " + mail.to : data.name + " · " + euro(amount) + " · rok " + date(data.due)}
            </DialogDescription>
            {modal === "pdf" ? (
              <>
                <iframe title="Predogled računa" className="h-[65dvh] w-full" src={preview} />
                <a className={secondary} href={preview} target="_blank" rel="noopener">
                  Odpri v novem zavihku
                </a>
              </>
            ) : (
              <>
                {modal === "issue" ? (
                  <p className="m-0 text-sm">
                    Številka in PDF bosta trajno shranjena. Izdani račun bo vključen v izvoz za računovodstvo. Stranki se še
                    nič ne pošlje.
                  </p>
                ) : (
                  <div className="grid min-w-0 gap-4 rounded-xl bg-adm-bg p-4 text-sm">
                    {mailParts(mail).map((part, i) => (
                      <div key={i} className="whitespace-pre-line [overflow-wrap:anywhere]">
                        {part.text}
                        {part.url && (
                          <a target="_blank" rel="noreferrer" className="block text-adm-accent underline" href={part.url}>
                            {part.url}
                          </a>
                        )}
                      </div>
                    ))}
                    <a
                      target="_blank"
                      rel="noopener"
                      className="flex items-center gap-2 border-t border-adm-line pt-3 font-semibold"
                      href={pdf}
                    >
                      <Paperclip size={16} />
                      Racun-{data.number}-Eventaj.pdf · {euro(amount)}
                    </a>
                  </div>
                )}
                <div className="flex flex-wrap justify-end gap-3">
                  <button className={secondary} disabled={pending} onClick={() => setModal(null)}>
                    Prekliči
                  </button>
                  {modal === "send" ? (
                    <button type="button" className={primary} disabled={pending} onClick={() => run("send")}>
                      <Send size={16} />
                      {pending ? "Pošiljam …" : "Pošlji"}
                    </button>
                  ) : (
                    <button className={primary} disabled={pending} onClick={() => run("issue")}>
                      {pending ? "Izdajam …" : "Potrdi izdajo"}
                    </button>
                  )}
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
