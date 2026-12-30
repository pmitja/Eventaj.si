"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { ColumnBars, Donut, monthOf, MONTHS, PALETTE, plural } from "@/app/admin/_components/charts";
import { EventFormCell } from "@/app/admin/_components/event-form-link";
import { FormDialog, type FieldSpec } from "@/app/admin/_components/form-dialog";
import { Panel } from "@/app/admin/_components/panel";
import { ClientPrice } from "@/app/admin/_components/client-price";
import { type StudentFeedback, priceCell, formatHours, formatEur, isOwed, isPaid, paymentMethod, rowTotal, unpaidAmount } from "@/lib/ledger/compute";
import { STUDENTS_NEEDED } from "@/lib/ledger/lists";
import { cn } from "@/lib/utils";
import type { EventDetailsRequest } from "@/lib/db/event-details";
import type { LedgerLists } from "@/lib/ledger/lists";
import type { EventRow } from "@/lib/ledger/schema";
import { updateRowStudents } from "../actions";
import { EventStudentsCell } from "./event-students-cell";
import { formatDate } from "./format";
import { FilterChips, LedgerGrid, useLedgerSave, type GridColumn, type GridRow } from "./ledger-grid";
import { awaitingColumns, ChartsSection, Facts, matches, pick, RowDrawer, SearchBox, ViewTabs, type DrawerGroup } from "./ledger-kit";
import { ChartRow, nextCode, parseAmount, SheetHint, UnpaidAlert, useLedgerRows, WorkspaceHeader } from "./workspace";

type Row = EventRow & GridRow;

const NO_ALBUM = "Brez albuma";
const FILTERS = ["Vsi", "Nakazilo", "Gotovina", "Nakazilo + gotovina", "Neplačano"] as const;

// Each section shows only what its job needs: before the event who, when and where, after it the money.
// The other columns stay in the database and in the row drawer; "Vsi stolpci" brings them back.
// Date and client always lead and stay put.
const VIEWS = ["Pregled", "Vsi stolpci"] as const;
type View = (typeof VIEWS)[number];
const AHEAD_KEYS = ["date", "client", "price", "code", "readiness", "startTime", "location", "execution", "students", "onsiteContact", "hours"];
const DONE_KEYS = ["date", "client", "price", "extra", "transfer", "cash", "code", "studentCash"];

const DRAWER_GROUPS: DrawerGroup[] = [
  { title: "Dogodek", keys: ["date", "client", "code", "contact", "service", "eventType", "location", "onsiteContact", "startTime", "hours", "km"] },
  { title: "Izvedba", keys: ["readiness", "execution", "initialHelp", "studentsNeeded", "students", "executionNotes"] },
  { title: "Priprava", keys: ["form", "background", "frame", "frame360", "music", "albumUsed", "album", "cartridgeChanged", "cartridge", "cartridgeNote", "notes"] },
  { title: "Plačilo", keys: ["transfer", "cash", "paid", "total", "unpaid", "method", "studentCash"] },
];

// Only a photo booth prints, so only it needs the form and a background.
const prints = (service: string | null) => service === "Photo Booth" || service === "Bundle";

type ReadyCheck = { label: string; ok: boolean };

/** Five things an event needs before the day; the ones that do not apply to it are left out. */
function readiness(row: Row, students: string[], form: EventDetailsRequest | undefined): ReadyCheck[] {
  const studentsNeeded = (row.execution ?? "").includes("Študenti");
  const needed = row.studentsNeeded ?? STUDENTS_NEEDED;
  return [
    { label: "Izvedba", ok: Boolean(row.execution) },
    ...(studentsNeeded ? [{ label: `Študenti ${students.length}/${needed}`, ok: students.length >= needed }] : []),
    { label: "Ura pričetka", ok: Boolean(row.startTime) },
    ...(prints(row.service) ? [{ label: "Obrazec", ok: Boolean(form?.submittedAt) }, { label: "Ozadje", ok: Boolean(row.background) }] : []),
  ];
}

function ReadinessDots({ checks }: { checks: ReadyCheck[] }) {
  const missing = checks.filter((check) => !check.ok);
  const title = missing.length ? `Manjka: ${missing.map((check) => check.label.toLowerCase()).join(", ")}` : "Vse pripravljeno";
  return (
    <span className="flex items-center gap-2" title={title}>
      <span className="flex gap-1" aria-hidden>
        {checks.map((check) => (
          <span key={check.label} className={cn("size-2.5 rounded-full", check.ok ? "bg-adm-ok-fg" : "border-[1.5px] border-adm-accent")} />
        ))}
      </span>
      <span className={cn("text-xs", missing.length ? "text-adm-accent" : "text-adm-ok-fg")}>
        {missing.length ? `manjka ${missing.length}` : "pripravljeno"}
      </span>
      <span className="sr-only">{title}</span>
    </span>
  );
}

type Props = {
  year: number;
  rows: EventRow[];
  lists: LedgerLists;
  albums: string[];
  cartridges: string[];
  reports: Record<number, StudentFeedback[]>;
  studentsByEvent: Record<number, string[]>;
  studentCash: Record<number, number>;
  forms: Record<number, EventDetailsRequest>;
  today: string;
};

export function EventsWorkspace({ reports, year, rows: initial, lists, albums, cartridges, studentsByEvent, studentCash, forms, today }: Props) {
  const { rows, setRows, highlight, adding, setAdding, create } = useLedgerRows("events", year, initial as Row[]);
  const [crew, setCrew] = useState(studentsByEvent);
  const setStudents = (id: number, students: string[]) => setCrew((current) => ({ ...current, [id]: students }));
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("Vsi");
  const [view, setView] = useState<View>("Pregled");
  const [query, setQuery] = useState("");
  const searchParams = useSearchParams();
  const [openId, setOpenId] = useState<number | null>(() => Number(searchParams.get("odpri")) || null);
  const { save } = useLedgerSave("events", setRows);

  const dated = rows.filter((e) => e.date);
  const paidRows = dated.filter(isPaid);
  const revenue = paidRows.reduce((s, e) => s + (rowTotal(e) ?? 0), 0);
  // Neplačano: done but not paid. A booked event's amount is only expected until its day.
  const unpaidRows = dated.filter((e) => isOwed(e, today));
  const unpaid = unpaidRows.reduce((s, e) => s + (unpaidAmount(e) ?? 0), 0);
  const perMonth = MONTHS.map((label, i) => ({ label, value: dated.filter((e) => monthOf(e.date) === i).length }));
  const albumCounts = new Map<string, number>();
  for (const e of dated) {
    const key = e.albumUsed && e.album ? e.album : NO_ALBUM;
    albumCounts.set(key, (albumCounts.get(key) ?? 0) + 1);
  }
  // Three sections, newest first (December at the top): still ahead, done but not paid, and closed (done and paid).
  // An event without a date is still being arranged, so it counts as ahead.
  const past = (row: Row) => row.date !== null && row.date < today;
  const isAhead = (row: Row) => !past(row);
  const isAwaiting = (row: Row) => past(row) && !isPaid(row);
  const isClosed = (row: Row) => past(row) && isPaid(row);
  const found = (row: Row) => matches(query, [row.code, row.client, row.contact, row.location, row.eventType, row.onsiteContact, row.notes, row.service, row.date && formatDate(row.date)]);
  const byFilter = (row: Row) => found(row) && (filter === "Vsi" ? true : filter === "Neplačano" ? isOwed(row, today) : paymentMethod(row) === filter);
  const newestFirst = [...rows].sort((a, b) => (b.date ?? "9999").localeCompare(a.date ?? "9999") || (b.code ?? "").localeCompare(a.code ?? ""));
  const shownIn = (section: (row: Row) => boolean) => rows.filter((row) => section(row) && byFilter(row));
  const sectionNote = (list: Row[], money: (row: Row) => number | null) => {
    if (!list.length) return undefined;
    const total = list.reduce((s, e) => s + (money(e) ?? 0), 0);
    return [plural(list.length, "dogodek", "dogodka", "dogodki", "dogodkov"), total ? formatEur(total) : null].filter(Boolean).join(" · ");
  };

  let colorIndex = 0;
  const albumSegments = [...albumCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([label, value]) => ({ label, value, display: String(value), color: label === NO_ALBUM ? PALETTE[5] : PALETTE[colorIndex++ % 5] }));

  const columns: GridColumn<Row>[] = [
    { key: "date", label: "Datum", type: "date", width: 150 },
    { key: "client", label: "Naročnik", type: "text", width: 230 },
    { key: "price", label: "Cena za stranko €", type: "computed", numeric: true, strong: true, width: 180,
      value: priceCell, tone: (row) => isOwed(row, today) ? "alert" : null },
    { key: "extra", label: "Podaljšanje", type: "computed", width: 126,
      value: (row) => {
        const hours = new Set((reports[row.id] ?? []).map((r) => r.extensionHours).filter((h) => h !== null));
        if (hours.size > 1) return "Preveri vnose";
        const [h] = hours;
        return h == null ? null : h === 0 ? "Ne" : "+" + formatHours(h) + " h";
      },
      tone: (row) => reports[row.id]?.some((r) => (r.extensionHours ?? 0) > 0) ? "alert" : null },
    { key: "code", label: "ID", type: "text", width: 100, sort: true },
    {
      key: "readiness",
      label: "Pripravljenost",
      type: "computed",
      width: 170,
      hint: "Izvedba, študenti, ura pričetka, obrazec in ozadje – polna pika je urejeno",
      value: (row) => (past(row) ? "" : <ReadinessDots checks={readiness(row, crew[row.id] ?? [], forms[row.id])} />),
      sort: (row) => (past(row) ? null : readiness(row, crew[row.id] ?? [], forms[row.id]).filter((check) => !check.ok).length),
    },
    { key: "contact", label: "Kontakt", type: "text", width: 220, hint: "Kje smo se dogovarjali: e-naslov, Instagram, telefon …" },
    { key: "startTime", label: "Ura pričetka", type: "text", width: 110, hint: "npr. 19:00 – študenti jo vidijo v svojem razporedu" },
    { key: "location", label: "Lokacija", type: "text", width: 230, hint: "Naslov za študente; klik pri njih odpre zemljevid" },
    { key: "onsiteContact", label: "Kontaktna oseba", type: "text", width: 210, hint: "Kdo je kontakt na dogodku – iz obrazca s podatki za dogodek" },
    { key: "eventType", label: "Vrsta dogodka", type: "text", width: 150, hint: "Iz obrazca s podatki za dogodek" },
    { key: "km", label: "Km", type: "number", width: 72 },
    { key: "hours", label: "Ure", type: "number", width: 64 },
    { key: "transfer", label: "Nakazilo €", type: "money", width: 110 },
    { key: "cash", label: "Gotovina €", type: "money", width: 110 },
    {
      key: "studentCash",
      label: "Gotovina študentom €",
      type: "computed",
      numeric: true,
      width: 170,
      hint: "Koliko smo študentom plačali iz gotovine – samodejno iz lista Študenti (Plačal = Skupni fond (gotovina), Plačano = DA)",
      value: (row) => studentCash[row.id] ?? null,
      sort: (row) => studentCash[row.id] ?? null,
    },
    { key: "paid", label: "Plačano?", type: "bool", alertOff: past, width: 92, hint: "NE = naročnik še ni plačal; znesek se ne šteje v prihodke in fond, dokler ne preklopite na DA. Pred dogodkom NE ni opozorilo" },
    { key: "total", label: "Skupaj €", type: "computed", numeric: true, strong: true, width: 104, value: rowTotal },
    { key: "unpaid", label: "Neplačano €", type: "computed", numeric: true, width: 116, value: unpaidAmount, tone: (row) => (unpaidAmount(row) !== null ? "alert" : null) },
    { key: "method", label: "Način plačila", type: "computed", width: 180, value: paymentMethod, tone: () => "n" },
    { key: "service", label: "Storitev", type: "select", options: lists.services, width: 140 },
    { key: "albumUsed", label: "Album?", type: "bool", width: 84 },
    { key: "album", label: "Kateri album?", type: "select", options: albums, width: 250 },
    {
      key: "form",
      label: "Obrazec",
      type: "computed",
      width: 160,
      hint: "Povezava do obrazca, kjer stranka izbere ozadje, okvir in album – tudi za dogodke brez povpraševanja. Odgovori se vpišejo v to vrstico.",
      value: (row) => <EventFormCell key={row.id} eventId={row.id} request={forms[row.id] ?? null} />,
    },
    { key: "background", label: "Ozadje", type: "text", width: 200, hint: "Ozadje, ki ga je stranka izbrala v obrazcu s podatki za dogodek" },
    { key: "frame", label: "Okvir", type: "text", width: 260, hint: "Ideja za okvir fotografij iz obrazca s podatki za dogodek" },
    { key: "frame360", label: "Okvir 360°", type: "text", width: 220, hint: "Bundle: okvir za 360° video iz obrazca" },
    { key: "music", label: "Glasba 360°", type: "text", width: 200, hint: "Bundle: glasba za 360° video iz obrazca" },
    { key: "cartridgeChanged", label: "Kartuša?", type: "bool", width: 92 },
    {
      key: "cartridge",
      label: "Katera kartuša?",
      type: "select",
      options: cartridges,
      width: 220,
      hint: `Katera kartuša je bila menjana – šteje se pri njej na Zalogi${cartridges[0] ? `. Prazno = ${cartridges[0]}` : ""}`,
    },
    { key: "cartridgeNote", label: "Opomba kartuša/papir", type: "text", width: 190 },
    { key: "notes", label: "Opombe", type: "text", width: 210 },
    { key: "execution", label: "Izvedba dogodka", type: "select", options: lists.executions, width: 150, hint: "Kdo je izvedel celoten dogodek" },
    { key: "initialHelp", label: "Začetna pomoč", type: "select", options: lists.initialHelp, width: 140, hint: "Kdo je prišel samo na začetno pomoč/postavitev" },
    {
      key: "studentsNeeded",
      label: "Št. študentov",
      type: "number",
      width: 104,
      hint: "Koliko študentov potrebujemo (prazno = 2). Če je izvedba Študenti in jih je manj, se dogodek pokaže študentom za prijavo.",
    },
    {
      key: "students",
      label: "Študenti",
      type: "computed",
      width: 200,
      hint: "Kateri študenti gredo na dogodek – vsak dobi vrstico v Študenti",
      value: (row) => (
        <EventStudentsCell eventId={row.id} value={crew[row.id] ?? []} options={lists.students} onChange={(students) => setStudents(row.id, students)} />
      ),
    },
    { key: "executionNotes", label: "Opombe izvedbe", type: "text", width: 260 },
  ];

  const all = view === "Vsi stolpci";
  const aheadColumns = all ? columns : pick(columns, AHEAD_KEYS);
  const doneColumns = all ? columns.filter((column) => column.key !== "readiness") : pick(columns, DONE_KEYS);
  // After the event the usual job is to confirm the payment: one click in the row.
  const markPaid: GridColumn<Row> = {
    key: "markPaid",
    label: "",
    type: "computed",
    width: 168,
    value: (row) =>
      isPaid(row) ? (
        ""
      ) : (
        <button
          type="button"
          onClick={() => save(row, "paid", true, true).then((ok) => ok && toast.success(`${row.code ?? "Dogodek"} je označen kot plačan`))}
          className="flex items-center gap-1.5 whitespace-nowrap rounded-full border border-adm-ink px-3 py-1 text-xs font-medium transition-colors hover:bg-adm-ink hover:text-adm-bg"
        >
          <Check className="size-3.5" /> Označi plačano
        </button>
      ),
  };
  const awaiting = all ? awaitingColumns(doneColumns, columns, markPaid) : [...doneColumns, markPaid];
  const openRow = openId === null ? null : (rows.find((row) => row.id === openId) ?? null);

  const code = nextCode("EVT", rows.map((r) => r.code));
  const fields: FieldSpec[] = [
    { key: "date", label: "Datum", kind: "date", required: true },
    { key: "client", label: "Naročnik", kind: "text", required: true, placeholder: "Ime ali podjetje" },
    { key: "contact", label: "Kontakt", kind: "text", wide: true, placeholder: "E-naslov, Instagram, telefon …" },
    { key: "km", label: "Km", kind: "number", placeholder: "0" },
    { key: "hours", label: "Ure", kind: "number", required: true, placeholder: "0" },
    { key: "startTime", label: "Ura pričetka", kind: "text", placeholder: "npr. 19:00" },
    { key: "location", label: "Lokacija", kind: "text", placeholder: "Naslov dogodka" },
    { key: "service", label: "Storitev", kind: "select", options: lists.services, wide: true, initial: lists.services[0] ?? "" },
    { key: "transfer", label: "Nakazilo €", kind: "money", placeholder: "0,00" },
    { key: "cash", label: "Gotovina €", kind: "money", placeholder: "0,00" },
    { key: "paid", label: "Plačano", kind: "seg", options: ["DA", "NE"], wide: true },
    { key: "album", label: "Album", kind: "select", options: [NO_ALBUM, ...albums], initial: NO_ALBUM },
    { key: "eventType", label: "Vrsta dogodka", kind: "text", placeholder: "npr. Poroka" },
    { key: "onsiteContact", label: "Kontaktna oseba", kind: "text", placeholder: "Ime, telefon" },
    { key: "background", label: "Ozadje", kind: "text", wide: true },
    { key: "frame", label: "Okvir", kind: "area", wide: true, placeholder: "Ideja za okvir fotografij" },
    { key: "frame360", label: "Okvir 360°", kind: "area", wide: true, when: (v) => v.service === "Bundle" },
    { key: "music", label: "Glasba 360°", kind: "text", wide: true, when: (v) => v.service === "Bundle" },
    { key: "cartridgeChanged", label: "Kartuša", kind: "seg", options: ["NE", "DA"] },
    {
      key: "cartridge",
      label: "Katera kartuša",
      kind: "select",
      options: cartridges,
      initial: cartridges[0] ?? "",
      when: (v) => v.cartridgeChanged === "DA" && cartridges.length > 1,
    },
    { key: "execution", label: "Izvedba dogodka", kind: "select", options: lists.executions, required: true },
    { key: "initialHelp", label: "Začetna pomoč", kind: "seg", options: lists.initialHelp },
    {
      key: "studentsNeeded",
      label: "Št. potrebnih študentov",
      kind: "seg",
      options: ["1", "2", "3", "4"],
      initial: "2",
      wide: true,
      when: (v) => v.execution === "Študenti",
    },
    { key: "students", label: "Študenti", kind: "multi", wide: true, options: lists.students },
    { key: "notes", label: "Opombe", kind: "area", wide: true },
    { key: "executionNotes", label: "Opombe izvedbe", kind: "area", wide: true, placeholder: "Kdo je bil prisoten, posebnosti …" },
  ];

  return (
    <>
      <WorkspaceHeader year={year} title="Dogodki" addLabel="Dodaj dogodek" onAdd={() => setAdding(true)} />

      <UnpaidAlert
        amount={unpaid}
        what={unpaidRows.length ? plural(unpaidRows.length, "dogodek", "dogodka", "dogodki", "dogodkov") : null}
        active={filter === "Neplačano"}
        onShow={() => setFilter(filter === "Neplačano" ? "Vsi" : "Neplačano")}
      />

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <SearchBox value={query} onChange={setQuery} placeholder="Išči – naročnik, ID, lokacija, kontakt …" found={rows.filter(byFilter).length} className="flex-[1_1_260px]" />
          <div className="no-scrollbar -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <ViewTabs options={VIEWS} value={view} onChange={setView} label="Stolpci" />
          </div>
        </div>
        <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0 [&>button]:shrink-0 [&>button]:whitespace-nowrap">
          <FilterChips options={[...FILTERS]} value={filter} onChange={setFilter} />
        </div>
      </div>

      <LedgerGrid
        table="events"
        title="Prihajajoči"
        note={sectionNote(shownIn(isAhead), (e) => (e.transfer ?? 0) + (e.cash ?? 0))}
        empty={query ? "Ni zadetkov med prihajajočimi." : "Ni prihajajočih dogodkov."}
        rows={newestFirst}
        setRows={setRows}
        columns={aheadColumns}
        frozen={2}
        onOpen={(row) => setOpenId(row.id)}
        addLabel="Dodaj dogodek"
        onAdd={() => setAdding(true)}
        highlight={highlight}
        visible={(row) => isAhead(row) && byFilter(row)}
      />

      <LedgerGrid
        table="events"
        title="Opravljeni, čaka plačilo"
        note={sectionNote(shownIn(isAwaiting), unpaidAmount)}
        empty={query ? "Ni zadetkov med neplačanimi." : "Vsi opravljeni dogodki so plačani."}
        rows={newestFirst}
        setRows={setRows}
        columns={awaiting}
        frozen={2}
        onOpen={(row) => setOpenId(row.id)}
        highlight={highlight}
        visible={(row) => isAwaiting(row) && byFilter(row)}
      />

      <LedgerGrid
        table="events"
        title="Zaključeni"
        collapsed={!query}
        note={sectionNote(shownIn(isClosed), rowTotal)}
        empty={query ? "Ni zadetkov med zaključenimi." : "Ni še zaključenih dogodkov."}
        rows={newestFirst}
        setRows={setRows}
        columns={doneColumns}
        frozen={2}
        onOpen={(row) => setOpenId(row.id)}
        editButton
        highlight={highlight}
        visible={(row) => isClosed(row) && byFilter(row)}
      />

      <ChartsSection note={`${dated.length} dogodkov v letu ${year}`}>
        <Facts
          items={[
            { label: "Dogodki", value: dated.length, format: "int" },
            { label: "Povprečno na plačan dogodek", value: paidRows.length ? revenue / paidRows.length : 0, format: "eur" },
            { label: "Ure skupaj", value: dated.reduce((s, e) => s + (e.hours ?? 0), 0) },
            { label: "Km skupaj", value: dated.reduce((s, e) => s + (e.km ?? 0), 0), format: "km" },
          ]}
        />
        <ChartRow>
          <Panel title="Dogodki po mesecih" note="število dogodkov" className="flex-[3_1_520px]">
            <ColumnBars columns={perMonth} />
          </Panel>
          <Panel title="Albumi na dogodkih" className="flex-[2_1_360px]">
            <Donut size={170} segments={albumSegments} center={String(dated.length - (albumCounts.get(NO_ALBUM) ?? 0))} sub="z albumom" />
          </Panel>
        </ChartRow>
      </ChartsSection>

      <SheetHint title="Kako beležiti izvedbo">
        <p className="m-0">Izvedba dogodka = kdo je izvedel celoten dogodek.</p>
        <p className="m-0">Začetna pomoč = kdo je prišel samo na začetno pomoč/postavitev.</p>
        <p className="m-0">Če študenti vse izvedejo sami: Izvedba = Študenti, Začetna pomoč = Brez.</p>
        <p className="m-0">Plačano? = NE: znesek ostane vpisan, a se ne šteje v Skupaj, prihodke in fond – pokaže se v stolpcu Neplačano €. Ko naročnik plača, preklopite na DA.</p>
        <p className="m-0">Skupaj in način plačila se izračunata samo, ko je vnesen datum. Albumi za izbiro so artikli tipa Album na listu Zaloga.</p>
      </SheetHint>

      <RowDrawer
        table="events"
        row={openRow}
        setRows={setRows}
        columns={columns}
        groups={DRAWER_GROUPS}
        title={(row) => <>{row.client ?? row.code ?? "Dogodek"}<span className="block font-sans"><ClientPrice row={row} reports={reports[row.id]} /></span></>}
        subtitle={(row) => [row.date ? formatDate(row.date) : "brez datuma", row.code, row.service].filter(Boolean).join(" · ")}
        onClose={() => setOpenId(null)}
      />

      <FormDialog
        open={adding}
        onOpenChange={setAdding}
        eyebrow={`Nov vnos · ${code}`}
        title="Dodaj dogodek"
        fields={fields}
        summary={(v) => {
          const transfer = parseAmount(v.transfer);
          const cash = parseAmount(v.cash);
          const stock = [v.album && v.album !== NO_ALBUM ? `1 × ${v.album.toLowerCase()}` : null, v.cartridgeChanged === "DA" ? `1 × ${(v.cartridge || "kartuša").toLowerCase()}` : null].filter(Boolean);
          return [
            [v.paid === "NE" ? "Neplačano" : "Skupaj", formatEur(transfer + cash)],
            ["Način plačila", paymentMethod({ date: "x", transfer, cash }) ?? "—"],
            ["Iz zaloge", stock.join(", ") || "—"],
          ];
        }}
        onSubmit={({ album, students, studentsNeeded, cartridge, ...values }) =>
          create(
            {
              ...values,
              code,
              cartridge: values.cartridgeChanged === "DA" && cartridge ? cartridge : null,
              album: album && album !== NO_ALBUM ? album : null,
              albumUsed: album && album !== NO_ALBUM ? "DA" : "NE",
              studentsNeeded: values.execution === "Študenti" ? studentsNeeded : null,
            },
            (row) => `Dogodek ${row.code} je dodan`,
            async (row) => {
              if (!students) return;
              const result = await updateRowStudents("event", row.id, students.split("\n"));
              if (result.ok) setStudents(row.id, result.value);
              else toast.error(`Študentov ni bilo mogoče shraniti: ${result.error}`);
            },
          )
        }
      />
    </>
  );
}
