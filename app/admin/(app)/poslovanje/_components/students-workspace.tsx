"use client";

import { useState } from "react";
import { Donut, HBars, PALETTE, plural } from "@/app/admin/_components/charts";
import { FormDialog, type FieldSpec } from "@/app/admin/_components/form-dialog";
import { Panel } from "@/app/admin/_components/panel";
import { formatEur, formatHours, formatPlain, FUND, FUND_CARD, FUND_CASH, payerPair, studentPairRefund } from "@/lib/ledger/compute";
import type { LedgerLists } from "@/lib/ledger/lists";
import type { EventRow, StudentRow, TableRentalRow } from "@/lib/ledger/schema";
import { formatDate } from "./format";
import { LedgerGrid, type GridColumn, type GridRow } from "./ledger-grid";
import { ChartsSection, Facts, matches, SearchBox } from "./ledger-kit";
import { ChartRow, parseAmount, SheetHint, useLedgerRows, WorkspaceHeader } from "./workspace";

type Row = StudentRow & GridRow;

type Target = { link: string; code: string; date: string | null; client: string | null; hours: number | null };

export function StudentsWorkspace({
  year,
  rows: initial,
  events,
  rentals,
  lists,
  today,
}: {
  year: number;
  today: string;
  rows: StudentRow[];
  events: EventRow[];
  rentals: TableRentalRow[];
  lists: LedgerLists;
}) {
  const { rows, setRows, highlight, adding, setAdding, create } = useLedgerRows("students", year, initial as Row[]);
  const [query, setQuery] = useState("");
  // A student works either a photo booth event or a table rental (rentals have no hours).
  const targets: Target[] = [
    ...events.map((e) => ({ link: `e:${e.id}`, code: e.code ?? `#${e.id}`, date: e.date, client: e.client, hours: e.hours })),
    ...rentals.map((t) => ({ link: `t:${t.id}`, code: t.code ?? `#${t.id}`, date: t.date, client: t.client, hours: null })),
  ].sort((a, b) => (a.date ?? "9999").localeCompare(b.date ?? "9999") || a.code.localeCompare(b.code));
  const byLink = new Map(targets.map((target) => [target.link, target]));
  // ='Študenti'!B/C/E  =IFERROR(VLOOKUP(A,Dogodki!$A$2:$L$100,n,FALSE),"")
  const event = (row: Pick<StudentRow, "link">) => (row.link === null ? undefined : byLink.get(row.link));
  // Hours the student logged win over the event's planned hours.
  const hours = (row: Row) => row.workedHours ?? event(row)?.hours ?? 0;
  const loggedOn = (row: Row) => row.student !== null && row.link !== null && (event(row)?.date ?? "9999") <= today;
  const missingReports = rows.filter((r) => loggedOn(r) && r.workedHours === null && r.km === null).length;
  const totalKm = rows.reduce((s, r) => s + (r.km ?? 0), 0);
  const eventOptions = targets.map((t) => ({ value: t.link, label: t.code }));
  // The fund pays a student in cash from the event or with its card.
  const payerOptions = lists.payers.flatMap((payer): { value: string; label: string }[] =>
    payer.toLowerCase() === FUND.toLowerCase()
      ? [{ value: FUND_CASH, label: FUND_CASH }, { value: FUND_CARD, label: FUND_CARD }]
      : [{ value: payer, label: payer }],
  );

  // Three piles: work already done but not paid yet, work still ahead, and paid.
  // A row without an event is unfinished bookkeeping, so it lands with what needs attention.
  const dateOf = (row: Row) => event(row)?.date ?? null;
  const isDue = (row: Row) => !row.paid && (row.link === null || (dateOf(row) ?? "9999") <= today);
  const isAhead = (row: Row) => !row.paid && !isDue(row);
  const isPaid = (row: Row) => Boolean(row.paid);
  const found = (row: Row) => matches(query, [row.student, event(row)?.code, event(row)?.client, row.payer, row.note, dateOf(row) && formatDate(dateOf(row))]);
  const byDate = (dir: 1 | -1) => (a: Row, b: Row) => dir * (dateOf(a) ?? "9999").localeCompare(dateOf(b) ?? "9999");
  const due = rows.filter(isDue);
  const ahead = rows.filter(isAhead);
  const paid = rows.filter(isPaid);
  const dueAmount = due.reduce((sum, r) => sum + (r.amount ?? 0), 0);
  const dueWithoutAmount = due.filter((r) => r.amount === null).length;
  // "3 vnosi · 120,00 €", leaving the amount out while none is entered yet.
  const sectionNote = (list: Row[], extra?: string | null) => {
    const total = list.reduce((sum, r) => sum + (r.amount ?? 0), 0);
    return [plural(list.length, "vnos", "vnosa", "vnosi", "vnosov"), total ? formatEur(total) : null, extra].filter(Boolean).join(" · ");
  };

  const paidCount = paid.length;
  const hoursBy = new Map<string, number>();
  const kmBy = new Map<string, number>();
  for (const r of rows) {
    const who = r.student || "Ni vpisan";
    hoursBy.set(who, (hoursBy.get(who) ?? 0) + hours(r));
    kmBy.set(who, (kmBy.get(who) ?? 0) + (r.km ?? 0));
  }
  const students = [...hoursBy.entries()].sort((a, b) => b[1] - a[1]);
  const studentBar = ([label, value]: [string, number]) => {
    const km = kmBy.get(label) ?? 0;
    return { label, value, color: PALETTE[2], display: km ? `${formatHours(value)} h · ${formatPlain(km)} km` : `${formatHours(value)} h` };
  };

  const columns: GridColumn<Row>[] = [
    { key: "link", label: "ID", type: "select", options: eventOptions, width: 116, sort: (row) => event(row)?.code },
    { key: "date", label: "Datum", type: "computed", width: 116, value: (row) => formatDate(event(row)?.date ?? null), sort: (row) => event(row)?.date },
    { key: "client", label: "Naročnik", type: "computed", width: 230, value: (row) => event(row)?.client ?? "" },
    { key: "student", label: "Študent", type: "select", options: lists.students, width: 140 },
    {
      key: "hours",
      label: "Ure dogodka",
      type: "computed",
      numeric: true,
      width: 104,
      value: (row) => {
        const h = event(row)?.hours;
        return h === null || h === undefined ? "" : formatPlain(h);
      },
    },
    { key: "extension", label: "Podaljšanje", type: "computed", width: 120, value: (row) => row.extensionHours == null ? null : row.extensionHours === 0 ? "Ne" : "+" + row.extensionHours.toLocaleString("sl-SI") + " h" },
    { key: "cartridgeReport", label: "Menjava kartuše", type: "computed", width: 148, value: (row) => row.reportedCartridge == null ? null : row.reportedCartridge ? "Da" : "Ne" },
    { key: "workedHours", label: "Ure (študent)", type: "number", width: 116, hint: "Vpiše študent v Mojem razporedu po dogodku" },
    { key: "km", label: "Km (študent)", type: "number", width: 112, hint: "Vpiše študent v Mojem razporedu po dogodku" },
    { key: "amount", label: "Znesek €", type: "money", width: 110 },
    {
      key: "payer",
      label: "Plačal",
      type: "select",
      options: payerOptions,
      width: 190,
      hint: "Vsako plačilo gre v Stroške. Skupni fond (gotovina) se odšteje od gotovine za delitev, Skupni fond (kartica) od fonda",
    },
    { key: "pair", label: "Par plačnika", type: "computed", width: 140, value: (row) => payerPair(row.payer) },
    { key: "paid", label: "Plačano?", type: "bool", width: 96, hint: "DA z zneskom samodejno zapiše plačilo v Stroške" },
    { key: "refund", label: "Povračilo paru €", type: "computed", numeric: true, strong: true, width: 140, value: studentPairRefund },
    { key: "note", label: "Opomba", type: "text", width: 260 },
  ];

  const fields: FieldSpec[] = [
    {
      key: "link",
      label: "Dogodek ali najem miz",
      kind: "combo",
      required: true,
      wide: true,
      placeholder: "Izberi ali vpiši dogodek ali najem miz",
      options: targets.map((t) => ({
        value: t.link,
        label: [t.code, t.date && formatDate(t.date), t.client ?? "brez naročnika"].filter(Boolean).join(" · "),
      })),
    },
    { key: "student", label: "Študent", kind: "select", options: lists.students, required: true },
    { key: "amount", label: "Znesek €", kind: "money", placeholder: "0,00" },
    { key: "paid", label: "Plačano?", kind: "seg", options: ["NE", "DA"] },
    { key: "payer", label: "Plačal", kind: "select", options: payerOptions, wide: true, initial: FUND_CASH },
    { key: "note", label: "Opomba", kind: "area", wide: true },
  ];

  return (
    <>
      <WorkspaceHeader year={year} title="Študenti" addLabel="Vpiši delo študenta" onAdd={() => setAdding(true)} />

      <SearchBox value={query} onChange={setQuery} placeholder="Išči – študent, naročnik, ID dogodka …" found={rows.filter(found).length} />

      <LedgerGrid
        table="students"
        title="Za izplačilo"
        note={
          due.length
            ? sectionNote(due, dueWithoutAmount ? `${dueWithoutAmount} brez zneska` : null)
            : "dogodek je že bil, študent še ni plačan"
        }
        empty="Vsi študenti za opravljene dogodke so plačani."
        rows={[...rows].sort(byDate(-1))}
        setRows={setRows}
        columns={columns}
        visible={(row) => isDue(row) && found(row)}
        highlight={highlight}
      />

      <LedgerGrid
        table="students"
        title="Prihajajoči dogodki"
        note={ahead.length ? sectionNote(ahead) : "plačilo pride na vrsto po dogodku"}
        empty="Ni prihajajočih dogodkov s študenti."
        rows={[...rows].sort(byDate(-1))}
        setRows={setRows}
        columns={columns}
        visible={(row) => isAhead(row) && found(row)}
        highlight={highlight}
        addLabel="Vpiši delo študenta"
        onAdd={() => setAdding(true)}
      />

      <LedgerGrid
        table="students"
        title="Plačano"
        collapsed={!query}
        note={paid.length ? sectionNote(paid) : undefined}
        empty="Ni še plačanih vnosov."
        rows={[...rows].sort(byDate(-1))}
        setRows={setRows}
        columns={columns}
        visible={(row) => isPaid(row) && found(row)}
        highlight={highlight}
      />

      <ChartsSection note={`${formatHours(rows.reduce((s, r) => s + hours(r), 0))} h v letu ${year}`}>
        <Facts
          items={[
            { label: "Ure študentov", value: rows.reduce((s, r) => s + hours(r), 0) },
            { label: "Km študentov", value: totalKm, sub: missingReports ? `${missingReports} × ure/km še niso vpisani` : "vse vpisano" },
            {
              label: "Izplačano",
              value: paid.reduce((s, r) => s + (r.amount ?? 0), 0),
              format: "eur",
              sub: due.length ? `Še za izplačilo ${formatEur(dueAmount)}` : "vse opravljeno je plačano",
            },
            { label: "Povračilo paru", value: rows.reduce((s, r) => s + (studentPairRefund(r) ?? 0), 0), format: "eur" },
          ]}
        />
        <ChartRow>
          <Panel title="Ure po študentih" className="flex-[3_1_520px]">
            <HBars rows={students.map(studentBar)} />
          </Panel>
          <Panel title="Plačila študentom" className="flex-[2_1_360px]">
            <Donut
              size={170}
              segments={[
                { label: "Plačano", value: paidCount, color: PALETTE[2], display: String(paidCount) },
                { label: "Za izplačilo", value: due.length, color: PALETTE[1], display: String(due.length) },
                { label: "Dogodek še prihaja", value: ahead.length, color: PALETTE[5], display: String(ahead.length) },
              ]}
              center={String(rows.length)}
              sub="vnosov"
            />
          </Panel>
        </ChartRow>
      </ChartsSection>

      <SheetHint title="Plačila študentom in Stroški">
        <p className="m-0">
          Ko je študent plačan (<b>Plačano? = DA</b> z zneskom), se plačilo samodejno zapiše v Stroške, zato ga tam ne vpisuj še enkrat. Tako
          je vsak študent strošek in dobiček je pravilen.
        </p>
        <p className="m-0">
          <b>Skupni fond (kartica)</b>: plačano s kartico fonda. V Stroških je strošek Skupnega fonda in fond se zmanjša; paru se nič ne povrne.
        </p>
        <p className="m-0">
          <b>Skupni fond (gotovina)</b>: plačano na mestu z gotovino z dogodka. V Stroških je strošek gotovine: zmanjša gotovino za delitev
          50/50, fonda na TRR pa ne. Pri dogodku vpiši celotno gotovino, ki jo je dal naročnik, pred izplačilom.
        </p>
        <p className="m-0">Ure in km vpiše študent sam v Mojem razporedu po dogodku; do takrat štejejo ure dogodka.</p>
      </SheetHint>

      <FormDialog
        open={adding}
        onOpenChange={setAdding}
        eyebrow="Nov vnos · Študenti"
        title="Vpiši delo študenta"
        fields={fields}
        summary={(v) => {
          const refund = studentPairRefund({ amount: v.amount ? parseAmount(v.amount) : null, paid: v.paid === "DA", payer: v.payer || null });
          return [
            ["Par plačnika", payerPair(v.payer) ?? "—"],
            ["Povračilo paru", formatEur(refund ?? 0)],
          ];
        }}
        onSubmit={(values) => create(values, (row) => `${row.student ?? "Študent"} je dodan na dogodek`)}
      />
    </>
  );
}
