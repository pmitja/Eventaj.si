"use client";

import { AnimatePresence, motion } from "framer-motion";
import { LoaderCircle } from "lucide-react";
import { useActionState, useState } from "react";
import { toast } from "sonner";
import { ease, Stagger, StaggerItem } from "@/app/admin/_components/motion";
import { Textarea } from "@/components/ui/textarea";
import { LIST_DEFS, type LedgerLists, type ListKey } from "@/lib/ledger/lists";
import { cn } from "@/lib/utils";
import { saveLists } from "../actions";

// Grouped by what they feed, each with where its values show up, so it is clear what a change touches.
const GROUPS: { title: string; lists: { key: ListKey; usedIn: string }[] }[] = [
  {
    title: "Dogodki in ekipa",
    lists: [
      { key: "services", usedIn: "Storitev v Dogodkih. Vintage in retro najemi so vedno na voljo" },
      { key: "executions", usedIn: "Kdo izvede dogodek – Dogodki, Koledar, povpraševanja" },
      { key: "initialHelp", usedIn: "Kdo pride samo na postavitev" },
      { key: "students", usedIn: "Študenti na dogodkih, v Študentih in dostopih" },
    ],
  },
  {
    title: "Denar",
    lists: [
      { key: "costCategories", usedIn: "Kategorija v Stroških" },
      { key: "payers", usedIn: "Kdo je plačal – Stroški, Študenti" },
    ],
  },
  {
    title: "Oprema in zaloga",
    lists: [
      { key: "tableDrivers", usedIn: "Kdo pelje ali prevzame opremo – Najem opreme" },
      { key: "stockTypes", usedIn: "Tip artikla v Zalogi; artikli tipa Album se ponudijo pri dogodkih" },
    ],
  },
];

const ALL_KEYS = GROUPS.flatMap((group) => group.lists.map((list) => list.key));
const toText = (lists: LedgerLists) => Object.fromEntries(ALL_KEYS.map((key) => [key, lists[key].join("\n")])) as Record<ListKey, string>;
const count = (text: string) => new Set(text.split("\n").map((item) => item.trim()).filter(Boolean)).size;

export function ListsForm({ lists }: { lists: LedgerLists }) {
  const [saved, setSaved] = useState(() => toText(lists));
  const [values, setValues] = useState(saved);
  const [, action, pending] = useActionState(async (previous: string | null, formData: FormData) => {
    const result = await saveLists(previous, formData);
    setSaved(Object.fromEntries(ALL_KEYS.map((key) => [key, String(formData.get(key) ?? "")])) as Record<ListKey, string>);
    toast.success("Seznami so shranjeni");
    return result;
  }, null);
  const changed = ALL_KEYS.filter((key) => values[key] !== saved[key]);

  return (
    <form action={action} className="flex flex-col gap-7">
      {GROUPS.map((group) => (
        <section key={group.title} className="flex flex-col gap-3">
          <h3 className="m-0 text-[11px] font-semibold uppercase tracking-[.08em] text-adm-faint">{group.title}</h3>
          <Stagger className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
            {group.lists.map(({ key, usedIn }) => {
              const dirty = values[key] !== saved[key];
              return (
                <StaggerItem
                  key={key}
                  className={cn(
                    "flex flex-col gap-2.5 rounded-2xl border bg-adm-card p-4 transition-colors",
                    dirty ? "border-adm-champagne shadow-[0_0_0_3px_#F6E9CC]" : "border-adm-line",
                  )}
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <label htmlFor={`list-${key}`} className="text-sm font-semibold">
                      {LIST_DEFS[key].label}
                    </label>
                    <span className="shrink-0 text-xs tabular text-adm-faint">{count(values[key])}</span>
                  </div>
                  <span className="-mt-1.5 text-xs leading-snug text-adm-muted">{usedIn}</span>
                  <Textarea
                    id={`list-${key}`}
                    name={key}
                    value={values[key]}
                    onChange={(event) => setValues((current) => ({ ...current, [key]: event.target.value }))}
                    rows={Math.max(values[key].split("\n").length + 1, 5)}
                    className="resize-y rounded-xl border-adm-line bg-adm-bg text-sm leading-relaxed focus-visible:border-adm-ink focus-visible:shadow-[0_0_0_3px_#E9DAD5] focus-visible:ring-0 focus-visible:ring-offset-0"
                  />
                </StaggerItem>
              );
            })}
          </Stagger>
        </section>
      ))}

      <p className="m-0 text-xs text-adm-muted">
        Ena vrednost na vrstico. Izračuni parov (Maja + Jan, Julija + Mitja), skupnega fonda in pregleda Jan / Mitja so vezani na ta imena, tako kot v Excelu.
      </p>

      <AnimatePresence>
        {(changed.length > 0 || pending) && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.25, ease }}
            className="sticky bottom-4 z-20 flex flex-wrap items-center gap-3 self-start rounded-full bg-adm-ink py-2 pl-5 pr-2 text-sm text-adm-bg shadow-[0_14px_34px_rgba(28,13,23,.28)]"
          >
            <span>
              {pending
                ? "Shranjujem …"
                : `Neshranjene spremembe: ${changed.map((key) => LIST_DEFS[key].label).join(", ")}`}
            </span>
            <button
              type="button"
              onClick={() => setValues(saved)}
              disabled={pending}
              className="rounded-full px-3.5 py-2 text-adm-soft transition-colors hover:text-adm-bg disabled:opacity-50"
            >
              Prekliči
            </button>
            <button
              type="submit"
              disabled={pending}
              className="flex items-center gap-2 rounded-full bg-adm-champagne px-4 py-2 font-medium text-adm-ink transition-colors hover:bg-adm-champagne-hi disabled:opacity-70"
            >
              {pending && <LoaderCircle className="size-4 animate-spin" />}
              Shrani
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </form>
  );
}
