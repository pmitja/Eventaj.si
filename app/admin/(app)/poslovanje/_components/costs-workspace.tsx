"use client";

import { useState } from "react";
import { Donut, HBars, PALETTE } from "@/app/admin/_components/charts";
import { FormDialog, type FieldSpec } from "@/app/admin/_components/form-dialog";
import { Panel } from "@/app/admin/_components/panel";
import { costRemaining, costSource, formatEur, FUND, FUND_CASH, isCash, isFundPot, PAIRS, payerPair } from "@/lib/ledger/compute";
import type { LedgerLists } from "@/lib/ledger/lists";
import type { CostRow } from "@/lib/ledger/schema";
import { FilterChips, LedgerGrid, type GridColumn, type GridRow } from "./ledger-grid";
import { formatDate } from "./format";
import { ChartsSection, Facts, matches, SearchBox, WaitingNotice } from "./ledger-kit";
import { ChartRow, parseAmount, SheetHint, useLedgerRows, WorkspaceHeader } from "./workspace";

type Row = CostRow & GridRow;

const isFund = (payer: string | null) => (payer ?? "").toLowerCase() === FUND.toLowerCase();
// Skupni fond in the list stands for both of its pots in Stroški: the fund (TRR) and cash from events.
const costPayers = (payers: string[]) => payers.flatMap((payer) => (isFund(payer) ? [FUND, FUND_CASH] : [payer]));

export function CostsWorkspace({ year, rows: initial, lists }: { year: number; rows: CostRow[]; lists: LedgerLists }) {
  const { rows, setRows, highlight, adding, setAdding, create } = useLedgerRows("costs", year, initial as Row[]);
  const payerOptions = costPayers(lists.payers);
  const [filter, setFilter] = useState("Vse");
  const [query, setQuery] = useState("");
  const [onlyRefunds, setOnlyRefunds] = useState(false);
  // Personally paid and not yet returned, per pair: what the fund still owes Maja + Jan and Julija + Mitja.
  const owed = (row: Row) => (costRemaining(row) ?? 0) > 0;
  const refundByPair = PAIRS.map((pair) => ({
    pair,
    amount: rows.filter((row) => owed(row) && payerPair(row.payer) === pair).reduce((sum, row) => sum + (costRemaining(row) ?? 0), 0),
  })).filter((entry) => entry.amount > 0);
  const refundTotal = refundByPair.reduce((sum, entry) => sum + entry.amount, 0);
  const shown = (row: Row) =>
    (filter === "Vse" || row.category === filter) &&
    (!onlyRefunds || owed(row)) &&
    matches(query, [row.description, row.category, row.payer, row.date && formatDate(row.date), row.amount]);
  const newestFirst = [...rows].sort((a, b) => (b.date ?? "").localeCompare(a.date ?? "") || b.id - a.id);

  const total = rows.reduce((s, c) => s + (c.amount ?? 0), 0);
  const fromFund = rows.filter((c) => isFund(c.payer)).reduce((s, c) => s + (c.amount ?? 0), 0);
  const fromCash = rows.filter((c) => isCash(c.payer)).reduce((s, c) => s + (c.amount ?? 0), 0);
  const personal = rows.filter((c) => c.payer && !isFundPot(c.payer)).reduce((s, c) => s + (c.amount ?? 0), 0);

  const byCategory = new Map<string, number>();
  for (const c of rows) {
    if (c.category) byCategory.set(c.category, (byCategory.get(c.category) ?? 0) + (c.amount ?? 0));
  }
  const categories = [...byCategory.entries()].sort((a, b) => b[1] - a[1]);
  const rest = categories.slice(6).reduce((s, [, v]) => s + v, 0);
  const categorySegments = [
    ...categories.slice(0, 6).map(([label, value], i) => ({ label, value, color: PALETTE[i], display: formatEur(value) })),
    ...(rest > 0 ? [{ label: "Ostalo", value: rest, color: PALETTE[6], display: formatEur(rest) }] : []),
  ];

  const payers = payerOptions
    .map((payer, i) => ({ payer, value: rows.filter((c) => (c.payer ?? "").toLowerCase() === payer.toLowerCase()).reduce((s, c) => s + (c.amount ?? 0), 0), color: PALETTE[i % PALETTE.length] }))
    .filter((p) => p.value > 0 || isFund(p.payer));

  const columns: GridColumn<Row>[] = [
    { key: "date", label: "Datum", type: "date", width: 150 },
    { key: "category", label: "Kategorija", type: "select", options: lists.costCategories, width: 220 },
    { key: "description", label: "Opis", type: "text", width: 290 },
    { key: "amount", label: "Znesek €", type: "money", width: 110 },
    { key: "payer", label: "Plačal", type: "select", options: payerOptions, width: 190 },
    { key: "source", label: "Vir sredstev", type: "computed", width: 160, value: costSource, tone: (row) => (isFundPot(row.payer) ? "n" : "no") },
    { key: "pair", label: "Par", type: "computed", width: 140, value: (row) => payerPair(row.payer) },
    { key: "refunded", label: "Povrnjeno €", type: "money", width: 112 },
    { key: "remaining", label: "Še za povračilo €", type: "computed", numeric: true, strong: true, width: 150, value: costRemaining },
  ];

  const fields: FieldSpec[] = [
    { key: "date", label: "Datum", kind: "date", required: true, initial: new Date().toISOString().slice(0, 10) },
    { key: "amount", label: "Znesek €", kind: "money", required: true, placeholder: "0,00" },
    { key: "category", label: "Kategorija", kind: "select", options: lists.costCategories, required: true, wide: true, placeholder: "Izberi kategorijo" },
    { key: "description", label: "Opis", kind: "text", required: true, wide: true, placeholder: "Npr. Canva, papir, prispevki" },
    { key: "payer", label: "Plačal", kind: "seg", options: payerOptions, wide: true },
  ];

  return (
    <>
      <WorkspaceHeader year={year} title="Stroški" addLabel="Dodaj strošek" onAdd={() => setAdding(true)} />

      {refundTotal > 0 && (
        <WaitingNotice
          label="Še za povračilo"
          value={formatEur(refundTotal)}
          text={refundByPair.map((entry) => `${entry.pair}: ${formatEur(entry.amount)}`).join(" · ")}
          active={onlyRefunds}
          onShow={() => setOnlyRefunds(!onlyRefunds)}
          showLabel="Prikaži za povračilo"
        />
      )}

      <SearchBox value={query} onChange={setQuery} placeholder="Išči – opis, kategorija, kdo je plačal, datum …" found={rows.filter(shown).length} />

      <LedgerGrid
        table="costs"
        rows={newestFirst}
        setRows={setRows}
        columns={columns}
        addLabel="Dodaj strošek"
        onAdd={() => setAdding(true)}
        highlight={highlight}
        empty={query ? `Ni zadetkov za »${query.trim()}«.` : undefined}
        visible={shown}
        toolbar={<FilterChips options={["Vse", ...categories.map(([c]) => c)]} value={filter} onChange={setFilter} />}
      />

      <ChartsSection note={`${formatEur(total)} v letu ${year}`}>
        <Facts
          items={[
            { label: "Vsi stroški", value: total, format: "eur" },
            { label: "Iz skupnega fonda", value: fromFund, format: "eur" },
            { label: "Iz gotovine", value: fromCash, format: "eur" },
            { label: "Osebno plačano", value: personal, format: "eur" },
            { label: "Vnosi", value: rows.length, format: "int" },
          ]}
        />
        <ChartRow>
          <Panel title="Kdo je plačal" note="osebna plačila se povrnejo paroma" className="flex-[3_1_520px]">
            <HBars rows={payers.map((p) => ({ label: p.payer, value: p.value, color: p.color, display: formatEur(p.value) }))} />
          </Panel>
          <Panel title="Stroški po kategorijah" className="flex-[2_1_360px]">
            <Donut size={170} segments={categorySegments} center={formatEur(total)} sub="vsi stroški" />
          </Panel>
        </ChartRow>
      </ChartsSection>

      <SheetHint title="Logika stroškov">
        <p className="m-0">Par 1: Maja + Jan. Par 2: Julija + Mitja.</p>
        <p className="m-0">Stroški iz skupnega fonda so normalni poslovni stroški, vendar ne ustvarjajo povračila paru.</p>
        <p className="m-0">
          Skupni fond (gotovina) je plačano z gotovino z dogodka (študent na mestu, gorivo …). Je strošek, a ne zmanjša fonda na TRR, ampak
          gotovino, ki si jo para razdelita 50/50. Pri dogodku zato vedno vpiši celotno gotovino, ki jo je dal naročnik.
        </p>
        <p className="m-0">Če kdo od štirih osebno plača strošek ali študenta, se to pripiše njegovemu paru. Ko se znesek vrne, ga vpiši v Povrnjeno €.</p>
        <p className="m-0">»Še za povračilo« se izračuna samo, če je izpolnjen Opis.</p>
      </SheetHint>

      <FormDialog
        open={adding}
        onOpenChange={setAdding}
        eyebrow="Nov vnos · Stroški"
        title="Dodaj strošek"
        fields={fields}
        summary={(v) => {
          const own = Boolean(v.payer) && !isFundPot(v.payer);
          return [
            ["Vir sredstev", costSource({ payer: v.payer || null }) ?? FUND],
            ["Par", payerPair(v.payer) ?? "—"],
            ["Še za povračilo", formatEur(own ? parseAmount(v.amount) : 0)],
          ];
        }}
        onSubmit={(values) => create(values, () => "Strošek je dodan")}
      />
    </>
  );
}
