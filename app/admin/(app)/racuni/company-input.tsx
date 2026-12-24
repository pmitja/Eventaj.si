"use client";

import { useEffect, useState } from "react";
import type { Company } from "@/lib/invoices/companies";
import { field } from "./list";

type Props = {
  value: string;
  disabled: boolean;
  onChange: (change: Company | Pick<Company, "name">) => void;
};

export function CompanyInput({ value, disabled, onChange }: Props) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Company[]>([]);
  const [status, setStatus] = useState("");
  const open = !disabled && query.length >= 3;

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch("/api/admin/invoices/companies", {
          method: "POST",
          body: query,
          signal: controller.signal,
        });
        if (!response.ok) throw new Error();
        const companies: Company[] = await response.json();
        if (controller.signal.aborted) return;
        setResults(companies);
        setStatus(companies.length ? "" : "Ni zadetkov v seznamih FURS. Podatke lahko vpišeš ročno.");
      } catch {
        if (!controller.signal.aborted) setStatus("Iskanje po FURS trenutno ni na voljo. Podatke vpiši ročno.");
      }
    }, 350);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [open, query]);

  function search(name: string) {
    setQuery(name);
    setResults([]);
    setStatus("Iščem po seznamih FURS …");
  }

  return (
    <div
      className="relative min-w-0 sm:col-span-2"
      onFocus={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) search(value);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setQuery("");
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.currentTarget.querySelector("input")?.focus();
          setQuery("");
        } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          const controls = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("input,button"));
          const next = controls[controls.indexOf(e.target as HTMLElement) + (e.key === "ArrowDown" ? 1 : -1)];
          if (next) {
            e.preventDefault();
            next.focus();
          }
        }
      }}
    >
      <label className="flex flex-col gap-1.5 text-[13px] font-medium text-adm-sub">
        Ime in priimek ali naziv podjetja
        <input
          className={field}
          autoComplete="off"
          disabled={disabled}
          maxLength={160}
          placeholder="Za iskanje podjetja vpiši vsaj 3 znake"
          value={value}
          onChange={(e) => {
            onChange({ name: e.target.value });
            search(e.target.value);
          }}
        />
      </label>
      {open && (
        <div className="absolute inset-x-0 top-full z-20 mt-1 max-h-64 overflow-auto rounded-xl border border-adm-line bg-adm-card text-sm shadow-lg">
          <div role="status" className="px-3 py-2 text-xs text-adm-muted">
            {status || "FURS · Izberi podjetje za vnos naziva, naslova in davčne številke"}
          </div>
          {results.map((company) => (
            <button
              type="button"
              key={company.tax}
              className="block w-full border-t border-adm-line px-3 py-2 text-left hover:bg-adm-bg focus:bg-adm-bg"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onChange(company);
                setQuery("");
              }}
            >
              <span className="block font-medium">{company.name}</span>
              <span className="text-xs text-adm-sub">
                {[company.address, company.city].filter(Boolean).join(", ")} · DŠ {company.tax}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
