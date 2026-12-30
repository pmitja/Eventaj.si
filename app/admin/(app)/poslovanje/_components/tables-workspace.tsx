"use client";

import { ClientPrice } from "@/app/admin/_components/client-price";
import { Check } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Donut, HBars, PALETTE, plural } from "@/app/admin/_components/charts";
import { FormDialog, type FieldSpec } from "@/app/admin/_components/form-dialog";
import { Panel } from "@/app/admin/_components/panel";
import { priceCell, formatEur, formatNumber, isOwed, isPaid, paidCash, paidTransfer, paymentMethod, rentalKm, rowTotal, transportSummary, unpaidAmount } from "@/lib/ledger/compute";
import { NO_DELIVERY, type LedgerLists } from "@/lib/ledger/lists";
import type { TableRentalRow } from "@/lib/ledger/schema";
import { formatDate } from "./format";
import { LedgerGrid, useLedgerSave, type GridColumn, type GridRow } from "./ledger-grid";
import { awaitingColumns, ChartsSection, Facts, matches, pick, RowDrawer, SearchBox, ViewTabs, type DrawerGroup } from "./ledger-kit";
import { ChartRow, nextCode, parseAmount, SheetHint, UnpaidAlert, useLedgerRows, WorkspaceHeader } from "./workspace";

type Row = TableRentalRow & GridRow;

const VIEWS = ["Najem", "Plačilo", "Prevoz", "Vsi stolpci"] as const;
type View = (typeof VIEWS)[number];
const VIEW_KEYS: Record<Exclude<View, "Vsi stolpci">, string[]> = {
  Najem: ["date", "client", "code", "item", "tableCount", "location", "price", "paid", "notes"],
  Plačilo: ["date", "client", "code", "item", "transfer", "cash", "paid", "total", "unpaid", "method"],
  Prevoz: ["date", "client", "code", "location", "tableCount", "deliveredBy", "kmDelivery", "pickedBy", "kmPickup", "km"],
};
const DRAWER_GROUPS: DrawerGroup[] = [
  { title: "Najem", keys: ["date", "client", "code", "item", "tableCount", "location", "notes"] },
  { title: "Plačilo", keys: ["transfer", "cash", "paid", "total", "unpaid", "method"] },
  { title: "Prevoz", keys: ["deliveredBy", "kmDelivery", "pickedBy", "kmPickup", "km"] },
];

// Oprema (the sheet was "Najem miz"): one row per rental or sale of an item from /oprema-za-dogodke.
// Rows without an Artikel are standing tables, as before the column existed.
export function TablesWorkspace({
  year,
  rows: initial,
  lists,
  equipment,
  today,
}: {
  year: number;
  rows: TableRentalRow[];
  lists: LedgerLists;
  equipment: string[];
  today: string;
}) {
  const { rows, setRows, highlight, adding, setAdding, create } = useLedgerRows("tables", year, initial as Row[]);
  const { save } = useLedgerSave("tables", setRows);
  const [view, setView] = useState<View>("Najem");
  const [query, setQuery] = useState("");
  const searchParams = useSearchParams();
  const [openId, setOpenId] = useState<number | null>(() => Number(searchParams.get("odpri")) || null);
  const tablesItem = equipment.find((name) => /stoječ/i.test(name)) ?? "Stoječa barska miza";
  const isTables = (row: Pick<TableRentalRow, "item">) => !row.item || row.item.toLowerCase() === tablesItem.toLowerCase();
  const byItem = new Map<string, { revenue: number; count: number }>();
  for (const row of rows) {
    const name = row.item || tablesItem;
    const entry = byItem.get(name) ?? { revenue: 0, count: 0 };
    entry.revenue += rowTotal(row) ?? 0;
    entry.count += 1;
    byItem.set(name, entry);
  }
  const drivers = [...lists.tableDrivers, NO_DELIVERY];
  const transfers = rows.reduce((s, r) => s + paidTransfer(r), 0);
  const cash = rows.reduce((s, r) => s + paidCash(r), 0);
  // Neplačano: done but not paid. A booked rental's amount is only expected until its day.
  const unpaidRows = rows.filter((r) => isOwed(r, today));
  const unpaid = unpaidRows.reduce((s, r) => s + (unpaidAmount(r) ?? 0), 0);
  const [onlyUnpaid, setOnlyUnpaid] = useState(false);
  // Like Dogodki: still ahead, done but not paid, and closed. Undated rows are still being arranged.
  const past = (row: Row) => row.date !== null && row.date < today;
  const isAhead = (row: Row) => !past(row);
  const isAwaiting = (row: Row) => past(row) && !isPaid(row);
  const isClosed = (row: Row) => past(row) && isPaid(row);
  const byFilter = (row: Row) =>
    (!onlyUnpaid || isOwed(row, today)) && matches(query, [row.code, row.client, row.location, row.item, row.notes, row.deliveredBy, row.pickedBy, row.date && formatDate(row.date)]);
  const newestFirst = [...rows].sort((a, b) => (b.date ?? "9999").localeCompare(a.date ?? "9999") || (b.code ?? "").localeCompare(a.code ?? ""));
  const sectionNote = (list: Row[], money: (row: Row) => number | null) => {
    if (!list.length) return undefined;
    const total = list.reduce((s, r) => s + (money(r) ?? 0), 0);
    return [plural(list.length, "najem", "najema", "najemi", "najemov"), total ? formatEur(total) : null].filter(Boolean).join(" · ");
  };
  const shownIn = (section: (row: Row) => boolean) => rows.filter((row) => section(row) && byFilter(row));
  const transport = lists.tableDrivers.map((person) => transportSummary(rows, person)).filter((t) => t.trips > 0);

  const columns: GridColumn<Row>[] = [
    { key: "date", label: "Datum", type: "date", width: 150 },
    { key: "client", label: "Naročnik", type: "text", width: 200 },
    { key: "price", label: "Cena za stranko €", type: "computed", numeric: true, strong: true, width: 180, value: priceCell },
    { key: "code", label: "ID", type: "text", width: 110, sort: true },
    { key: "location", label: "Lokacija", type: "text", width: 230 },
    { key: "item", label: "Artikel", type: "select", options: equipment, width: 200 },
    { key: "tableCount", label: "Količina", type: "number", width: 92 },
    { key: "transfer", label: "Nakazilo €", type: "money", width: 110 },
    { key: "cash", label: "Gotovina €", type: "money", width: 110 },
    { key: "paid", label: "Plačano?", type: "bool", alertOff: past, width: 92, hint: "NE = naročnik še ni plačal; znesek se ne šteje v prihodke in fond, dokler ne preklopite na DA. Pred dogodkom NE ni opozorilo" },
    { key: "total", label: "Skupaj €", type: "computed", numeric: true, strong: true, width: 104, value: rowTotal },
    { key: "unpaid", label: "Neplačano €", type: "computed", numeric: true, width: 116, value: unpaidAmount, tone: (row) => (unpaidAmount(row) !== null ? "alert" : null) },
    { key: "method", label: "Način plačila", type: "computed", width: 170, value: paymentMethod, tone: () => "n" },
    { key: "deliveredBy", label: "Dostavil / peljal", type: "select", options: drivers, width: 160 },
    { key: "kmDelivery", label: "Km dostava", type: "number", width: 104 },
    { key: "pickedBy", label: "Prevzel / šel po", type: "select", options: drivers, width: 160 },
    { key: "kmPickup", label: "Km prevzem", type: "number", width: 104 },
    {
      key: "km",
      label: "Skupni km",
      type: "computed",
      numeric: true,
      width: 100,
      value: (row) => {
        const km = rentalKm(row);
        return km === null ? "" : formatNumber(km, 1);
      },
    },
    { key: "notes", label: "Opombe", type: "text", width: 230 },
  ];

  const shownColumns = view === "Vsi stolpci" ? columns : pick(columns, VIEW_KEYS[view]);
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
          onClick={() => save(row, "paid", true, true).then((ok) => ok && toast.success(`${row.code ?? "Najem"} je označen kot plačan`))}
          className="flex items-center gap-1.5 whitespace-nowrap rounded-full border border-adm-ink px-3 py-1 text-xs font-medium transition-colors hover:bg-adm-ink hover:text-adm-bg"
        >
          <Check className="size-3.5" /> Označi plačano
        </button>
      ),
  };
  const awaiting = awaitingColumns(shownColumns, columns, markPaid);
  const openRow = openId === null ? null : (rows.find((row) => row.id === openId) ?? null);

  const code = nextCode("OPR", rows.map((r) => r.code));
  const fields: FieldSpec[] = [
    {
      key: "item",
      label: "Artikel",
      kind: "combo",
      free: true,
      required: true,
      options: equipment,
      wide: true,
      initial: tablesItem,
      placeholder: "Vpiši ali izberi artikel",
    },
    { key: "date", label: "Datum", kind: "date", required: true },
    { key: "tableCount", label: "Količina", kind: "number", required: true, placeholder: "0" },
    { key: "client", label: "Naročnik", kind: "text", wide: true, placeholder: "Ime ali podjetje" },
    { key: "location", label: "Lokacija", kind: "text", required: true, wide: true, placeholder: "Naslov" },
    { key: "transfer", label: "Nakazilo €", kind: "money", placeholder: "0,00" },
    { key: "cash", label: "Gotovina €", kind: "money", placeholder: "0,00" },
    { key: "paid", label: "Plačano", kind: "seg", options: ["DA", "NE"], wide: true },
    { key: "deliveredBy", label: "Dostavil / peljal", kind: "select", options: drivers },
    { key: "kmDelivery", label: "Km dostava", kind: "number", placeholder: "0" },
    { key: "pickedBy", label: "Prevzel / šel po", kind: "select", options: drivers },
    { key: "kmPickup", label: "Km prevzem", kind: "number", placeholder: "0" },
    { key: "notes", label: "Opombe", kind: "area", wide: true },
  ];

  return (
    <>
      <WorkspaceHeader year={year} title="Najem opreme" addLabel="Dodaj najem" onAdd={() => setAdding(true)} />

      <UnpaidAlert
        amount={unpaid}
        what={unpaidRows.length ? plural(unpaidRows.length, "najem", "najema", "najemi", "najemov") : null}
        active={onlyUnpaid}
        onShow={() => setOnlyUnpaid(!onlyUnpaid)}
      />

      <div className="flex flex-wrap items-center gap-3">
        <SearchBox value={query} onChange={setQuery} placeholder="Išči – naročnik, artikel, lokacija, ID …" found={rows.filter(byFilter).length} className="flex-[1_1_260px]" />
        <div className="no-scrollbar -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <ViewTabs options={VIEWS} value={view} onChange={setView} label="Stolpci najema" />
        </div>
      </div>

      <LedgerGrid
        table="tables"
        title="Prihajajoči"
        note={sectionNote(shownIn(isAhead), (r) => (r.transfer ?? 0) + (r.cash ?? 0))}
        empty={query ? "Ni zadetkov med prihajajočimi." : "Ni prihajajočih najemov."}
        rows={newestFirst}
        setRows={setRows}
        columns={shownColumns}
        frozen={2}
        onOpen={(row) => setOpenId(row.id)}
        addLabel="Dodaj najem"
        onAdd={() => setAdding(true)}
        highlight={highlight}
        visible={(row) => isAhead(row) && byFilter(row)}
      />

      <LedgerGrid
        table="tables"
        title="Opravljeni, čaka plačilo"
        note={sectionNote(shownIn(isAwaiting), unpaidAmount)}
        empty={query ? "Ni zadetkov med neplačanimi." : "Vsi opravljeni najemi so plačani."}
        rows={newestFirst}
        setRows={setRows}
        columns={awaiting}
        frozen={2}
        onOpen={(row) => setOpenId(row.id)}
        highlight={highlight}
        visible={(row) => isAwaiting(row) && byFilter(row)}
      />

      <LedgerGrid
        table="tables"
        title="Zaključeni"
        collapsed={!query}
        note={sectionNote(shownIn(isClosed), rowTotal)}
        empty={query ? "Ni zadetkov med zaključenimi." : "Ni še zaključenih najemov."}
        rows={newestFirst}
        setRows={setRows}
        columns={shownColumns}
        frozen={2}
        onOpen={(row) => setOpenId(row.id)}
        editButton
        highlight={highlight}
        visible={(row) => isClosed(row) && byFilter(row)}
      />

      <ChartsSection note={`${formatEur(transfers + cash)} v letu ${year}`}>
        <Facts
          items={[
            { label: "Najemi", value: rows.length, format: "int" },
            { label: "Mize skupaj", value: rows.filter(isTables).reduce((s, r) => s + (r.tableCount ?? 0), 0) },
            { label: "Prihodki", value: transfers + cash, format: "eur" },
            { label: "Km prevozov", value: rows.reduce((s, r) => s + (rentalKm(r) ?? 0), 0), format: "km" },
          ]}
        />
        <Panel title="Prihodki po artiklih" note={plural(rows.length, "najem", "najema", "najemi", "najemov")}>
          <HBars
            labelWidth="minmax(120px,220px)"
            valueWidth="minmax(84px,auto)"
            rows={[...byItem.entries()]
              .sort((a, b) => b[1].revenue - a[1].revenue || b[1].count - a[1].count)
              .map(([name, t], i) => ({
                label: name,
                value: t.revenue,
                color: PALETTE[i % PALETTE.length],
                display: formatEur(t.revenue),
                extra: <span className="w-10 text-right text-[13px] text-adm-muted tabular">{t.count}×</span>,
              }))}
          />
        </Panel>
        <ChartRow>
          <Panel title="Prevozi opreme" note="km skupaj · prevozi se ne vštevajo v pregled izvedb" className="flex-[3_1_520px]">
            <HBars
              rows={transport.map((t, i) => ({
                label: `${t.person} · ${plural(t.trips, "vožnja", "vožnji", "vožnje", "voženj")}`,
                value: t.km,
                color: PALETTE[i % PALETTE.length],
                display: `${formatNumber(t.km, 1)} km`,
              }))}
            />
          </Panel>
          <Panel title="Način plačila" className="flex-[2_1_360px]">
            <Donut
              size={170}
              segments={[
                { label: "Nakazilo", value: transfers, color: PALETTE[0], display: formatEur(transfers) },
                { label: "Gotovina", value: cash, color: PALETTE[1], display: formatEur(cash) },
              ]}
              center={formatEur(transfers + cash)}
              sub="skupaj"
            />
          </Panel>
        </ChartRow>
      </ChartsSection>

      <SheetHint title="Kako beležiti najem opreme">
        <p className="m-0">Stoječe mize in vsa ostala oprema s strani Oprema za dogodke (tabla dobrodošlice, igre, kozarci …). Za vsak artikel posebej vnesite svojo vrstico; Količina je število miz oziroma kosov.</p>
        <p className="m-0">Vsak najem vnesite v eno vrstico. Nakazila se avtomatsko prištejejo skupnemu fondu na Pregledu; gotovina se, tako kot pri drugih storitvah, ne všteva v fond.</p>
        <p className="m-0">Plačano? = NE: znesek se ne šteje v prihodke in fond, dokler ne preklopite na DA – do takrat je v stolpcu Neplačano €.</p>
        <p className="m-0">Prevozi miz se ne vštevajo v glavni Jan/Mitja pregled izvedb; njihov ločen pregled je zgoraj.</p>
      </SheetHint>

      <RowDrawer
        table="tables"
        row={openRow}
        setRows={setRows}
        columns={columns}
        groups={DRAWER_GROUPS}
        title={(row) => <>{row.client ?? row.code ?? "Najem"}<span className="block font-sans"><ClientPrice row={row} /></span></>}
        subtitle={(row) => [row.date ? formatDate(row.date) : "brez datuma", row.code, row.item || tablesItem].filter(Boolean).join(" · ")}
        onClose={() => setOpenId(null)}
      />

      <FormDialog
        open={adding}
        onOpenChange={setAdding}
        eyebrow={`Nov vnos · ${code}`}
        title="Dodaj najem"
        fields={fields}
        summary={(v) => [
          [v.paid === "NE" ? "Neplačano" : "Skupaj", formatEur(parseAmount(v.transfer) + parseAmount(v.cash))],
          ["Skupni km", formatNumber(parseAmount(v.kmDelivery) + parseAmount(v.kmPickup), 1)],
        ]}
        onSubmit={(values) => create({ ...values, code }, (row) => `Najem ${row.code} je dodan`)}
      />
    </>
  );
}
