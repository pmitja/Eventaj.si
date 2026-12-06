import { ArrowUpRight, Check } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { AttentionItem } from "./attention";

/**
 * »Za narediti«: what is waiting today, above the year's numbers. The first open tile is dark so the
 * eye lands on it; tiles with nothing left go quiet with a check.
 */
export function AttentionRow({ items }: { items: AttentionItem[] }) {
  const lead = items.find((item) => !item.clear)?.key;
  return (
    <section aria-labelledby="za-narediti" className="flex flex-col gap-3">
      <h2 id="za-narediti" className="m-0 font-display text-[22px] font-normal leading-none">
        Za narediti
      </h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {items.map((item) => {
          const dark = item.key === lead;
          return (
            <Link
              key={item.key}
              href={item.href}
              className={cn(
                "group flex min-h-[132px] flex-col gap-2 rounded-[20px] border px-4 py-4 transition-[border-color,transform] duration-200 hover:-translate-y-0.5 sm:px-5",
                dark ? "border-adm-ink bg-adm-ink !text-adm-bg" : "border-adm-line bg-adm-card hover:border-adm-soft",
              )}
            >
              <span className="flex items-start justify-between gap-3">
                <span className={cn("whitespace-nowrap font-display text-[30px] leading-none tabular", item.clear && "text-adm-faint")}>{item.value}</span>
                {item.clear ? (
                  <Check className="size-5 text-adm-ok-fg" aria-hidden />
                ) : (
                  <ArrowUpRight
                    className={cn("size-5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5", dark ? "text-adm-champagne" : "text-adm-muted")}
                    aria-hidden
                  />
                )}
              </span>
              <span className={cn("text-[15px] font-medium leading-snug", item.clear && "text-adm-muted")}>{item.label}</span>
              <span className={cn("mt-auto text-[13px] leading-snug", dark ? "text-adm-mist" : "text-adm-muted")}>{item.detail}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
