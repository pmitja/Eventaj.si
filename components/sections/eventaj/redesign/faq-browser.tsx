"use client";

import type { FaqEntry, FaqGroup } from "@/content/eventaj/all-faq";
import { cn } from "@/lib/utils";
import { Plus, Search, X } from "lucide-react";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";

/** Lowercase, without diacritics or punctuation, so "placilo" finds "plačilo". */
const normalize = (text: string) =>
  ` ${text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/[^a-z0-9]+/g, " ").trim()} `;

/** Drops the ending so "miza" also finds "mize" and "miz". */
const stem = (word: string) => (/\d/.test(word) || word.length < 4 ? word : word.slice(0, word.length < 7 ? -1 : -2));

const chip =
  "flex shrink-0 items-center justify-between gap-3 rounded-full border px-4 py-2.5 text-left text-[15px] transition-colors lg:w-full lg:py-[7px]";

export function FaqBrowser({ groups }: { groups: FaqGroup[] }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState("all");
  const input = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLDivElement>(null);

  const index = useMemo(
    () =>
      groups.map((group) => ({
        ...group,
        items: group.items.map((item) => ({ item, text: normalize(`${item.label ?? ""} ${item.q} ${item.a}`) })),
      })),
    [groups],
  );

  const matches = useMemo(() => {
    const words = normalize(query).trim().split(" ").filter(Boolean).map(stem);
    return index.map((group) => ({
      ...group,
      items: group.items.filter(({ text }) => words.every((word) => text.includes(` ${word}`))).map(({ item }) => item),
    }));
  }, [index, query]);

  const total = matches.reduce((sum, group) => sum + group.items.length, 0);
  const visible = matches.filter((group) => group.items.length > 0 && (active === "all" || group.id === active));
  const searching = query.trim() !== "";

  function choose(id: string) {
    setActive(id);
    // Further down the page the shorter list would otherwise leave the reader past its end.
    if (results.current && results.current.getBoundingClientRect().top < 0) results.current.scrollIntoView();
  }

  function clear() {
    setQuery("");
    setActive("all");
    input.current?.focus();
  }

  return (
    <>
      <section className="ev-dark pb-16 pt-36 md:pb-20 md:pt-44">
        <div className="ev-wrap ev-rise">
          <h1 className="ev-display text-[clamp(40px,5.4vw,80px)] leading-[1.02]">
            Pogosta <em>vprašanja</em>
          </h1>
          <p className="ev-lede mt-6 text-[var(--ev-porcelain)]/90">
            Odgovori o najemu, cenah, prevozu in opremi. Poiščite besedo ali izberite temo.
          </p>
          <form role="search" onSubmit={(event) => event.preventDefault()} className="relative mt-9 max-w-[640px]">
            <label htmlFor="faq-search" className="sr-only">
              Išči po vprašanjih
            </label>
            <Search
              aria-hidden="true"
              strokeWidth={1.5}
              className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--ev-stone)]"
            />
            <input
              ref={input}
              id="faq-search"
              type="text"
              enterKeyHint="search"
              autoComplete="off"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActive("all");
              }}
              placeholder="Npr. plačilo, prostor, barske mize"
              className="h-14 w-full !rounded-full border-0 bg-[var(--ev-white)] pl-14 pr-14 text-[16px] text-[var(--ev-night)] placeholder:text-[var(--ev-stone)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--ev-champagne)]"
            />
            {query && (
              <button
                type="button"
                onClick={clear}
                aria-label="Počisti iskanje"
                className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-[var(--ev-night)]"
              >
                <X aria-hidden="true" strokeWidth={1.5} className="h-5 w-5" />
              </button>
            )}
          </form>
        </div>
      </section>

      <section aria-label="Vprašanja in odgovori" className="py-12 md:py-20">
        <div ref={results} className="ev-wrap grid scroll-mt-24 gap-8 lg:grid-cols-12 lg:gap-10">
          <div
            role="group"
            aria-label="Teme"
            className="-mx-[var(--ev-gutter)] flex min-w-0 gap-2 overflow-x-auto px-[var(--ev-gutter)] py-1 lg:sticky lg:top-28 lg:col-span-4 lg:mx-0 lg:max-h-[calc(100vh-8rem)] lg:flex-col lg:self-start lg:gap-1.5 lg:overflow-y-auto lg:px-1 xl:col-span-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {[{ id: "all", title: "Vse teme", count: total }, ...matches.map(({ id, title, items }) => ({ id, title, count: items.length }))].map(
              ({ id, title, count }) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active === id}
                  disabled={count === 0 && active !== id}
                  onClick={() => choose(id)}
                  className={cn(
                    chip,
                    active === id
                      ? "border-[var(--ev-night)] bg-[var(--ev-night)] text-[var(--ev-porcelain)]"
                      : "border-[var(--ev-rule)] hover:border-[var(--ev-night)] disabled:pointer-events-none disabled:opacity-40",
                  )}
                >
                  {title}
                  <span className="ev-tabular text-[13px] opacity-70">{count}</span>
                </button>
              ),
            )}
          </div>

          <div className="min-w-0 lg:col-span-8 xl:col-start-5">
            <p role="status" className={cn("text-[15px] text-[var(--ev-stone)]", searching ? "mb-8" : "sr-only")}>
              {searching && total > 0 && `Zadetki za »${query.trim()}«: ${total}`}
              {searching && total === 0 && `Za »${query.trim()}« ni zadetkov.`}
            </p>

            {total === 0 && (
              <div>
                <p className="max-w-[48ch] text-[16px] leading-relaxed text-[var(--ev-stone)]">
                  Poskusite z drugo besedo ali nam pišite na{" "}
                  <a href="mailto:info@eventaj.si" className="text-[var(--ev-night)] underline underline-offset-4">
                    info@eventaj.si
                  </a>
                  .
                </p>
                <button type="button" onClick={clear} className="ev-btn ev-btn-dark mt-7">
                  Pokaži vsa vprašanja
                </button>
              </div>
            )}

            <div className="space-y-16">
              {visible.map((group) => (
                <section key={group.id} id={group.id} aria-labelledby={`${group.id}-title`} className="scroll-mt-28">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-[var(--ev-night)] pb-5">
                    <h2 id={`${group.id}-title`} className="ev-display text-[clamp(26px,2.6vw,36px)] leading-tight">
                      {group.title}
                    </h2>
                    {group.link && (
                      <Link href={group.link.href} className="text-[15px] underline decoration-1 underline-offset-4">
                        {group.link.label}
                      </Link>
                    )}
                  </div>
                  {group.items.map((item, position) => (
                    <Question
                      key={`${item.label ?? ""}${item.q}`}
                      item={item}
                      showLabel={item.label !== group.items[position - 1]?.label}
                    />
                  ))}
                </section>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function Question({ item, showLabel }: { item: FaqEntry; showLabel: boolean }) {
  return (
    <>
      {showLabel && item.label && item.href && (
        <p className="border-b ev-rule pb-3 pt-9 text-[15px] font-medium text-[var(--ev-wine)]">
          <Link href={item.href} className="underline-offset-4 hover:underline">
            {item.label}
          </Link>
        </p>
      )}
      <details className="group border-b ev-rule">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 [&::-webkit-details-marker]:hidden">
          <h3 className="ev-display text-[18px] leading-[1.3] md:text-[20px]">{item.q}</h3>
          <Plus
            aria-hidden="true"
            strokeWidth={1.25}
            className="h-6 w-6 shrink-0 text-[var(--ev-wine)] transition-transform duration-300 group-open:rotate-45 motion-reduce:transition-none"
          />
        </summary>
        <p className="max-w-[64ch] pb-7 pr-10 text-[16px] leading-relaxed text-[var(--ev-stone)]">{item.a}</p>
      </details>
    </>
  );
}
