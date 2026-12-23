import { photoBoothLocations } from "@/content/eventaj/locations";
import { ArrowRight } from "lucide-react";
import Link from "next/link";

export function PhotoBoothLocations() {
  return (
    <section aria-labelledby="locations-title" className="border-t ev-rule py-16 md:py-20">
      <div className="ev-wrap grid items-start gap-8 lg:grid-cols-2">
        <div>
          <h2 id="locations-title" className="ev-display text-[clamp(32px,3vw,48px)]">
            Photo booth najem <em>po Sloveniji</em>
          </h2>
          <p className="mt-4 max-w-[48ch] leading-relaxed text-[var(--ev-stone)]">
            Iz Lenarta pripeljemo Photo Booth po vsej Sloveniji. Za svoj kraj preveri pakete, pogoje prevoza in postavitev.
          </p>
        </div>
        <ul className="border-t border-[var(--ev-night)]">
          {Object.values(photoBoothLocations).map(({ name, href }) => (
            <li key={href} className="border-b ev-rule">
              <Link href={href} className="ev-display group flex items-center justify-between gap-4 py-4 text-[22px]">
                Photo booth {name}
                <ArrowRight aria-hidden="true" className="ev-accent h-5 w-5 transition-transform group-hover:translate-x-1" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
