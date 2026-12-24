import Image from "next/image";
import Link from "next/link";
import { InquiryTrigger } from "@/components/inquiry/inquiry-trigger";
import { cn } from "@/lib/utils";

export type ComparisonProduct = {
  title: string;
  image: string;
  position?: string;
  price: string;
  unit: string;
  action: { label: string } & ({ href: string } | { inquiry: string });
};

/** Three products side by side at every width. The first one is highlighted. */
export function VisualComparison({ heading, badge, products, rows }: {
  heading: React.ReactNode;
  badge?: string;
  products: readonly ComparisonProduct[];
  rows: ReadonlyArray<readonly [label: string, ...values: string[]]>;
}) {
  // On phones each row becomes a grid with its label above the values. Explicit roles keep the table semantics.
  const row = "max-md:grid max-md:grid-cols-3 max-md:gap-x-3";
  const button = "ev-btn w-full max-md:!min-h-12 max-md:!whitespace-normal max-md:!px-2 max-md:!py-2 max-md:!text-[13px] md:max-lg:!px-3 md:max-lg:!text-sm";
  return (
    <section id="primerjava" aria-labelledby="comparison-title" className="scroll-mt-20 py-24 md:py-32">
      <div className="ev-wrap">
        <h2 id="comparison-title" className="ev-display ev-h2 max-w-[24ch]">{heading}</h2>
        <table role="table" aria-labelledby="comparison-title" className="mt-10 w-full table-fixed border-separate border-spacing-0 text-left max-md:block md:mt-14">
          <thead role="rowgroup" className="max-md:block">
            <tr role="row" className={row}>
              <th role="columnheader" scope="col" className="w-[17%] max-md:sr-only"><span className="sr-only">Lastnost</span></th>
              {products.map(({ title, image, position, price, unit, action }, i) => (
                <th role="columnheader" scope="col" key={title}
                  className={cn("align-top font-normal md:p-4 lg:p-6", i === 0 && "md:rounded-t-[20px] md:bg-[var(--ev-blush)]")}>
                  <div className="flex h-full flex-col">
                    <div className="relative aspect-[4/5] overflow-hidden rounded-xl md:aspect-[5/4] md:rounded-2xl">
                      <Image src={image} alt="" fill sizes="(max-width: 767px) 32vw, 26vw" className="object-cover" style={{ objectPosition: position }} />
                      {i === 0 && badge && (
                        <span className="absolute left-1.5 top-1.5 whitespace-nowrap rounded-full bg-[var(--ev-champagne)] px-2 py-1 text-[11px] font-semibold leading-none text-[var(--ev-night)] md:left-3 md:top-3 md:px-3 md:py-1.5 md:text-[13px]">
                          {badge}
                        </span>
                      )}
                    </div>
                    <p className="ev-display mt-4 text-[17px] max-lg:min-h-[2.1em] md:mt-6 md:text-[clamp(20px,1.9vw,28px)]">{title}</p>
                    <p className="mt-2 md:mt-3">
                      <span className="ev-display ev-price ev-tabular whitespace-nowrap text-[22px] md:text-[clamp(28px,2.8vw,42px)]">
                        <small className="text-[13px] tracking-normal text-[var(--ev-stone)] md:text-base">od </small>{price}
                      </span>{" "}
                      <span className="whitespace-nowrap text-[13px] text-[var(--ev-stone)] md:text-[15px]">{unit}</span>
                    </p>
                    <div className="mt-4 md:mt-5">
                      {"href" in action ? (
                        <Link href={action.href} className={cn(button, "ev-btn-ghost")}>{action.label}</Link>
                      ) : (
                        <InquiryTrigger defaults={{ type: action.inquiry }} className={cn(button, "ev-btn-dark")}>{action.label}</InquiryTrigger>
                      )}
                    </div>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody role="rowgroup" className="max-md:mt-8 max-md:block">
            {rows.map(([label, ...values], n) => (
              <tr role="row" key={label} className={cn(row, "align-top max-md:border-t max-md:py-4 ev-rule")}>
                <th role="rowheader" scope="row" className="ev-rule text-sm font-medium text-[var(--ev-stone)] max-md:col-span-3 max-md:mb-1.5 md:border-t md:py-5 md:pr-3 md:text-base md:text-[var(--ev-night)]">{label}</th>
                {values.map((value, i) => (
                  <td role="cell" key={products[i].title}
                    className={cn("ev-rule text-sm leading-snug [overflow-wrap:anywhere] md:border-t md:px-4 md:py-5 md:text-base md:leading-relaxed lg:px-6",
                      i === 0 && "font-medium md:bg-[var(--ev-blush)]",
                      i === 0 && n === rows.length - 1 && "md:rounded-b-[20px]")}>
                    {value}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
