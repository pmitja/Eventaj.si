import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";

export function BoothComparison({
  columns,
  rows,
  heading,
  featured,
}: {
  columns: { title: string; href: string }[];
  rows: string[][];
  heading: React.ReactNode;
  featured?: { index: number; label: string };
}) {
  const badge = featured && (
    <span className="inline-flex rounded-full bg-[var(--ev-champagne)] px-3 py-1 text-xs font-semibold tracking-normal text-[var(--ev-night)]">
      {featured.label}
    </span>
  );
  const value = (text: string, index: number) => index === featured?.index ? (
    <span className="flex items-start gap-3 font-medium">
      <Check aria-hidden className="mt-1 shrink-0 text-[var(--ev-wine)]" size={18} />
      {text}
    </span>
  ) : text;
  return (
    <section id="primerjava" aria-labelledby="comparison-title" className="py-24 md:py-32">
      <div className="ev-wrap">
        <h2 id="comparison-title" className="ev-display ev-h2 max-w-[24ch]">
          {heading}
        </h2>
        <table aria-labelledby="comparison-title" className="mt-14 hidden w-full table-fixed text-left leading-relaxed md:table">
          <thead>
            <tr className="border-b border-[var(--ev-night)]">
              <th scope="col" className="w-1/5 pb-5 font-medium">Lastnost</th>
              {columns.map(({ title, href }, i) => (
                <th scope="col" key={href} className={cn("ev-display px-4 pb-5 text-[22px]",
                  i === featured?.index && "rounded-t-2xl bg-[var(--ev-wine)] pt-5 text-white lg:px-7")}>
                  {i === featured?.index && <div className="mb-2">{badge}</div>}
                  {href ? <Link href={href} className="hover:underline">{title}</Link> : title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, ...cells]) => (
              <tr key={label} className={cn("border-b ev-rule align-top", !featured && "first:bg-[var(--ev-blush)] first:font-semibold")}>
                <th scope="row" className="py-5 pr-3 font-medium">{label}</th>
                {cells.map((cell, i) => (
                  <td key={columns[i].href} className={cn("px-4 py-5", i === featured?.index && "bg-[var(--ev-blush)] lg:px-7")}>
                    {value(cell, i)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-10 grid gap-4 md:hidden">
          {columns.map(({ title, href }, i) => (
            <article key={href} className={cn("rounded-[20px] p-6",
              i === featured?.index ? "bg-[var(--ev-blush)] ring-1 ring-[var(--ev-wine)]" : "bg-[var(--ev-white)]")}>
              {i === featured?.index && <div className="mb-3">{badge}</div>}
              <h3 className="ev-display text-[26px]">{href ? <Link href={href}>{title}</Link> : title}</h3>
              <dl className="mt-5">
                {rows.map(([label, ...cells]) => (
                  <div key={label} className="border-t ev-rule py-3 first:font-semibold last:pb-0">
                    <dt className="text-sm text-[var(--ev-stone)]">{label}</dt>
                    <dd className="mt-1">{value(cells[i], i)}</dd>
                  </div>
                ))}
              </dl>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
