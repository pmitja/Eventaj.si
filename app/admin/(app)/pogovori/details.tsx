import { BellRing, CalendarDays, Camera, Check, ChevronRight, Clock3, MapPin, PartyPopper } from "lucide-react";
import { useEffect, useState } from "react";
import { changeKnowledge, knowledge } from "./actions";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { formatEur } from "@/lib/offers/pricing";
import { cn } from "@/lib/utils";
import { EmailBody } from "./email-body";
import { reminderDay, type Lead } from "./model";

export type Panel = "rules" | "event" | "offer" | "reminder" | "decline" | "confirm" | "generate" | "unlock";

function Knowledge() {
  const [rules, setRules] = useState<Awaited<ReturnType<typeof knowledge>>>();
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    knowledge().then(setRules).catch(() => toast.error("Pravil ni bilo mogoče naložiti."));
  }, []);
  async function save(id: number, previous: string, value: string | null) {
    if (value === null && !window.confirm("Odstranim to pravilo iz baze znanja?")) return;
    setBusy(true);
    try {
      if (!await changeKnowledge(id, previous, value)) toast.error("Pravilo se je medtem spremenilo.");
      else toast.success(value === null ? "Pravilo odstranjeno." : "Pravilo shranjeno.");
      setRules(await knowledge());
    } catch { toast.error("Spremembe ni bilo mogoče shraniti."); }
    finally { setBusy(false); }
  }
  return <details className="rounded-2xl border border-adm-soft p-3">
    <summary className="cursor-pointer font-semibold">Telegram · baza znanja {rules && " (" + rules.length + ")"}</summary>
    <p className="mt-2 text-adm-muted">Z gumbom »Zapomni si« v Telegramu shrani splošno pravilo za osnutke. Uporabi se zadnjih 40 pravil. Cene in rezervacije ostanejo v aplikaciji.</p>
    {rules?.map(({ id, body }) => (
      <div key={id + body} className="mt-3 space-y-2">
        <textarea id={"rule-" + id} aria-label={"Pravilo " + id} defaultValue={body} maxLength={400}
          className="w-full rounded-xl border border-adm-soft bg-adm-card p-2" />
        <div className="flex gap-2">
          <button type="button" className={primary} disabled={busy} onClick={() =>
            save(id, body, (document.getElementById("rule-" + id) as HTMLTextAreaElement).value)}>Shrani</button>
          <button type="button" className={secondary} disabled={busy} onClick={() => save(id, body, null)}>Odstrani</button>
        </div>
      </div>
    ))}
  </details>;
}
export type Context = {
  lead: Lead;
  before: number;
  enabled: boolean;
  reminders: boolean;
  pending: boolean;
  open: (panel: Panel | null) => void;
};

export const primary =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-adm-ink px-4 py-2 text-sm font-medium text-adm-card transition-colors hover:bg-adm-night-3 disabled:cursor-not-allowed disabled:opacity-40";
export const secondary =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-adm-soft px-4 py-2 text-sm font-medium transition-colors hover:bg-adm-sand";
const heading = "mb-3 text-[11px] font-semibold uppercase tracking-[.12em] text-adm-muted";

function EventInfo({ lead }: { lead: Lead }) {
  const rows = [
    { icon: PartyPopper, value: lead.occasion },
    { icon: CalendarDays, value: lead.eventDate },
    { icon: Clock3, value: lead.slot },
    { icon: MapPin, value: lead.location?.city ?? "Lokacija še ni znana" },
    { icon: Camera, value: lead.label + (lead.qr ? " + QR galerija" : "") },
  ];
  return (
    <div className="space-y-3">
      {rows.map(({ icon: Icon, value }, index) => (
        <div key={index} className="flex items-center gap-2.5">
          <Icon className="size-4 shrink-0 text-adm-muted" />
          {value}
        </div>
      ))}
    </div>
  );
}

export function Details({ lead, before, open, reminders }: Context) {
  const { status, offer } = lead;
  const sent = offer?.sent;
  return (
    <div className="divide-y divide-adm-line text-sm">
      <section className="pb-5">
        <h3 className={heading}>Dogodek</h3>
        <EventInfo lead={lead} />
      </section>
      {offer && (
        <section className="py-5">
          <h3 className={heading}>{sent ? "Ponudba" : "Osnutek ponudbe"}</h3>
          <div className="space-y-2.5">
            {offer.items
              .filter((item) => item.amount !== null || item.key === "transport")
              .map((item, i) => (
                <div key={i} className="flex justify-between gap-2 text-[13px] text-adm-muted">
                  <span>{item.key === "transport" ? "Prevoz" : item.key === "qrGallery" ? "QR galerija" : item.description}</span>
                  <span className="shrink-0 tabular">{formatEur(item.amount ?? 0)}</span>
                </div>
              ))}
            <div className="flex items-baseline justify-between border-t border-adm-line pt-2 font-semibold">
              Skupaj <span className="text-lg tabular">{offer.total}</span>
            </div>
            {sent && (
              <p className="text-[13px] text-adm-muted">
                {lead.expired ? "Potekla" : "Velja do"} {offer.expires}
              </p>
            )}
          </div>
          <button
            onClick={() => open("offer")}
            className="mt-2 flex min-h-9 items-center gap-1 font-semibold text-adm-accent hover:underline"
          >
            {sent ? "Odpri ponudbo" : "Preglej osnutek"} <ChevronRight className="size-4" />
          </button>
        </section>
      )}
      {lead.canGenerate && lead.active && !["sending", "processing", "queued", "uncertain"].includes(status) && (
        <div className="py-4">
          <button className={secondary} onClick={() => open("generate")}>
            {offer ? "Nova različica" : "Pripravi ponudbo"}
          </button>
        </div>
      )}
      {status === "uncertain" && (
        <button className={secondary} onClick={() => open("unlock")}>
          Preveri dostavo
        </button>
      )}
      {status === "open" && (
        <section className="py-5">
          <h3 className={heading}>Samodejni opomnik</h3>
          <button onClick={() => open("reminder")} className="group flex w-full items-center gap-2.5 text-left">
            <BellRing className="size-4 shrink-0 text-adm-muted" />
            <span className="flex-1 font-medium group-hover:text-adm-accent">
              {lead.paused ? "Izklopljen" : !reminders ? "Čaka na povezavo" : reminderDay(lead, before)}
            </span>
            <ChevronRight className="size-4" />
          </button>
          <p className="mt-2 text-[13px] leading-5 text-adm-muted">
            {lead.paused ? "Pogovor vodi ekipa." : "Samo če stranka do takrat ne odgovori."}
          </p>
        </section>
      )}
      {sent && lead.active && status !== "uncertain" && (
        <div className="pt-5">
          <button className={cn(secondary, "w-full")} onClick={() => open("confirm")}>
            <Check className="size-4" /> Označi kot potrjeno
          </button>
        </div>
      )}
      {status === "confirmed" && <p className="pt-5 text-adm-ok-fg">Rezervacija je potrjena. Opomniki so ustavljeni.</p>}
      {status === "answered" && <p className="pt-5 text-adm-muted">Stranka je odgovorila. Pred potrditvijo preveri dogovor.</p>}
    </div>
  );
}

const titles = {
  rules: "Avtomatizacija",
  event: "Podrobnosti",
  offer: "Ponudba",
  reminder: "Opomnik pred iztekom",
  decline: "Zavrni povpraševanje",
  confirm: "Potrditev rezervacije",
  unlock: "Preveri dostavo",
};

type Props = Context & {
  panel: keyof typeof titles;
  sync: () => void;
  run: (kind: "days" | "pause" | "offer" | "busy" | "decline" | "confirmed" | "reminder" | "unlock", days?: 1 | 2, hours?:string, message?: string) => void;
};

export function ConversationPanel(props: Props) {
  const [hours, setHours] = useState<string>();
  const { panel, lead, before, open, run, pending, enabled, reminders } = props;
  const [sendDecline, setSendDecline] = useState(false);
  const [message, setMessage] = useState(lead.busyText);
  const { offer } = lead;
  return (
    <Dialog
      open
      onOpenChange={(visible) => {
        if (!visible && !pending) open(null);
      }}
    >
      <DialogContent className="admin-root w-[calc(100%-24px)] gap-5 rounded-[20px] border-adm-line bg-adm-card p-5 sm:rounded-[20px] sm:p-7 [&>button:last-child]:p-2">
        <div className="space-y-1 pr-7">
          <DialogDescription className="break-all text-xs font-medium text-adm-accent">
            {panel === "rules" ? "info@eventaj.si" : lead.name + " · " + lead.email}
          </DialogDescription>
          <DialogTitle className="font-display text-[28px] leading-tight">
            {panel === "offer" && !offer?.sent ? "Osnutek ponudbe" : titles[panel]}
          </DialogTitle>
        </div>
        {panel === "event" && <Details {...props} />}
        {panel === "rules" && (
          <div className="space-y-4 text-sm leading-6">
              <Knowledge />
            <p>
              <strong>{enabled ? "Samodejno pošiljanje je vključeno." : "Pošiljanje je v tem okolju izključeno."}</strong> Pri
              novih spletnih povpraševanjih za stojnice AI primerja sporočilo z obrazcem. Jasne dodatke obračunamo po ceniku.
              Ob nejasnostih stranko prosimo za dopolnitev. Ko so podatki skladni in termin prost, pošljemo ponudbo z veljavnostjo do 8 dni.
            </p>
            <p>
              Če za isti dan prispe še eno povpraševanje, drugo počaka na pregled. Prvo stranko z odprto samodejno ponudbo
              enkrat vprašamo za uro najema, če je še ne poznamo. Ob potrjeni rezervaciji zavrnemo le jasno prekrivanje
              ali neizvedljiv prevoz.
            </p>
            <p>
              Ob ponudbi prosimo za pisno potrditev. Če stranka samo izbere trajanje iz primerjalne ponudbe, jo še enkrat
              prosimo za potrditev izbrane možnosti. AI ob jasnem soglasju in prostem terminu vpiše rezervacijo v koledar.
              Po telefonskem dogovoru jo lahko potrdiš ročno. Za Photo Booth in kombinacijo s 360° po potrditvi pošljemo obrazec za ozadje in okvir.
            </p>
            <p>
              Za prevoz iz Lenarta odštejemo prvih 20 km v eno smer. Vsak dodatni kilometer stane 0,40 €. Za kraje brez naslova
              uporabimo razdaljo do središča kraja.
            </p>
            <p className="text-xs">
              Razdalje do krajev · OSRM, ©{" "}
              <a className="underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
                OpenStreetMap
              </a>
            </p>
            <button disabled={pending} className={secondary} onClick={props.sync}>
              Osveži prejeto pošto
            </button>
          </div>
        )}
        {panel === "offer" && offer && (
          <div className="space-y-4 text-sm">
            <p>
              {lead.occasion} · {lead.eventDate} · {lead.slot} · {lead.location?.city ?? "Lokacija še ni znana"}
            </p>
            <a href={`/api/admin/offers/${offer.id}/pdf`} target="_blank" rel="noreferrer" className={secondary}>
              Odpri PDF · {offer.number} · {offer.total}
            </a>
            <p>Velja do {offer.expires}</p>
            {lead.inquiry.offers.slice(1).map((o) => (
              <a
                key={o.id}
                className="block text-adm-accent underline"
                target="_blank"
                rel="noreferrer"
                href={`/api/admin/offers/${o.id}/pdf`}
              >
                Starejša različica {o.number}
              </a>
            ))}
            {!!offer.notes.length && <p className="rounded-xl bg-adm-warn p-3">{offer.notes.join(" ")}</p>}
            {lead.offerText && (
              <div className="rounded-xl bg-adm-bg p-4">
                <EmailBody text={lead.offerText} />
              </div>
            )}
            {lead.active && !offer.sent && !lead.expired && (
              <button
                className={primary}
                disabled={!enabled || pending || ["processing", "queued", "sending", "uncertain"].includes(lead.status)}
                onClick={() => run("offer")}
              >
                Termin je izvedljiv · Pošlji ponudbo
              </button>
            )}
          </div>
        )}
        {(panel === "rules" || panel === "reminder") && (
          <fieldset className="space-y-2 border-t border-adm-line pt-3 text-sm">
            <legend className="pr-3 font-semibold">Opomnik za vse odprte ponudbe v Pogovorih</legend>
            <div className="flex gap-2">
              {([1, 2] as const).map((n) => (
                <button
                  key={n}
                  disabled={pending}
                  aria-pressed={before === n}
                  className={before === n ? primary : secondary}
                  onClick={() => run("days", n)}
                >
                  {n === 1 ? "1 dan" : "2 dni"} pred iztekom
                </button>
              ))}
            </div>
            <p className="text-adm-muted">
              {reminders
                ? "Opomnik se ustavi ob odgovoru ali potrditvi."
                : "Za samodejne opomnike poveži IMAP in nastavi CRON_SECRET."}
            </p>
          </fieldset>
        )}
        {panel === "reminder" && (
          <>
            <p className="text-sm">{lead.paused ? "Opomnik je izklopljen." : `Datum opomnika · ${reminderDay(lead, before)}`}</p>
            <div className="rounded-xl bg-adm-bg p-4 text-sm">
              <EmailBody text={lead.reminder} />
            </div>
            <div className="flex flex-wrap gap-2">
              <button disabled={pending} className={secondary} onClick={() => run("pause")}>
                {lead.paused ? "Vklopi opomnik" : "Izklopi opomnik"}
              </button>
              {!lead.paused && (
                <button disabled={pending || !enabled} className={primary} onClick={() => run("reminder")}>
                  Pošlji zdaj
                </button>
              )}
            </div>
          </>
        )}
        {panel === "decline" && (
          <>
            <p className="text-sm">{lead.eventDate} · {lead.occasion}. Pogovor se bo zaprl, opomniki pa se bodo ustavili.</p>
            <fieldset disabled={pending} className="grid gap-2 text-sm">
              <legend className="sr-only">Način zavrnitve</legend>
              {[false, true].map((send) => (
                <label key={String(send)} className={cn("flex cursor-pointer items-center gap-3 rounded-xl border p-3",
                  sendDecline === send ? "border-adm-ink bg-adm-sand" : "border-adm-line")}>
                  <input type="radio" name="decline" className="size-4 appearance-auto accent-adm-ink"
                    checked={sendDecline === send} disabled={send && !enabled} onChange={() => setSendDecline(send)} />
                  {send ? "Zavrni in pošlji odgovor" : "Zavrni brez sporočila"}
                </label>
              ))}
            </fieldset>
            {!enabled && <p className="text-sm text-adm-muted">Pošiljanje e-pošte je izključeno.</p>}
            {sendDecline && (
              <label className="grid gap-2 text-sm">
                Odgovor za {lead.email}
                <textarea className="w-full rounded-xl border border-adm-soft bg-adm-card p-3" rows={7}
                  maxLength={10000} disabled={pending} value={message} onChange={(e) => setMessage(e.target.value)} />
                <span className="text-xs text-adm-muted">Podpis Eventaj.si bo dodan samodejno.</span>
              </label>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              <button disabled={pending} className={secondary} onClick={() => open(null)}>Prekliči</button>
              <button disabled={pending || (sendDecline && (!enabled || !message.trim()))}
                className={cn(primary,"bg-adm-no-fg hover:bg-adm-no-fg/90")}
                onClick={() => sendDecline ? run("busy", undefined, undefined, message) : run("decline")}>
                {sendDecline ? "Pošlji in zavrni" : "Zavrni brez pošiljanja"}
              </button>
            </div>
          </>
        )}
        {panel === "confirm" && offer && (
          <>
            {offer.choices ? (
              <fieldset className="grid gap-2">
                <legend className="mb-3 text-sm">{lead.eventDate} · {lead.location?.city} · Izberi dogovorjeni paket</legend>
                {offer.choices.map(choice => (
                  <label key={choice.hours} className={cn("flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm", hours===choice.hours?"border-adm-ink bg-adm-sand":"border-adm-line")}>
                    <input type="radio" name="hours" className="size-4 appearance-auto accent-adm-ink" checked={hours===choice.hours} onChange={()=>setHours(choice.hours)} disabled={pending || !Number.isFinite(choice.total)} />
                    {choice.hours} {choice.hours==="2"?"uri":"ure"}
                    <strong className="ml-auto">{Number.isFinite(choice.total)?formatEur(choice.total):"Preveri ceno"}</strong>
                  </label>
                ))}
              </fieldset>
            ) : <><EventInfo lead={lead} /><p className="text-sm">Znesek ponudbe · {offer.total}</p></>}
            <p className="text-sm">Rezervacija se vpiše v koledar in opomniki se ustavijo.</p>
            {enabled && lead.autoForm && <p className="text-sm">Obrazec za ozadje in okvir bo takoj poslan na {lead.email}.</p>}
            <button disabled={pending || (!!offer.choices && !hours)} className={primary} onClick={() => run("confirmed", undefined, hours)}>
              Potrdi rezervacijo
            </button>
          </>
        )}
        {panel === "unlock" && (
          <>
            <p>
              Preveri dostavo v Resend. Če je pošta že poslana, označi ponudbo kot poslano v Povpraševanjih. Ponovno pošiljanje
              lahko povzroči dvojnik.
            </p>
            <button disabled={pending} className={primary} onClick={() => run("unlock")}>
              Preveril sem dostavo · Prevzemi ročno
            </button>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
