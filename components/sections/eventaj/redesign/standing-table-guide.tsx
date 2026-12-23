import { standingTable } from "@/content/eventaj/equipment";
import Link from "next/link";
import { SpecList } from "./service-sections";

const examples = [
  { guests: "25–40", event: "Manjši sprejem ali vrtna zabava", count: 5 },
  { guests: "50–80", event: "Poroka ali poslovni dogodek", count: 10 },
  { guests: "90–140", event: "Večji sprejem ali otvoritev", count: 17 },
];

const price = new Intl.NumberFormat("sl-SI", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function StandingTableGuide() {
  return (
    <>
      <section id="paketi" aria-labelledby="tables-title" className="ev-dark py-20 md:py-28">
        <div className="ev-wrap">
          <h2 id="tables-title" className="ev-display ev-h2 max-w-[24ch]">
            Koliko stoječih barskih miz <em>potrebuješ?</em>
          </h2>
          <p className="ev-lede mt-6 text-[var(--ev-mist)]">
            Za sproščen sprejem ob pijači računaj približno eno mizo na 6 do 8 gostov.
          </p>
          <ul className="mt-12 grid gap-4 md:grid-cols-3">
            {examples.map(({ guests, event, count }) => (
              <li key={count} className="ev-wine-bg flex flex-col rounded-[20px] p-6 lg:p-8">
                <h3 className="ev-display text-[26px]">{guests} gostov</h3>
                <p className="mt-2 text-[var(--ev-mist)]">{event}</p>
                <p className="ev-display ev-tabular mt-auto pt-10 text-[clamp(34px,3.4vw,48px)]">
                  <em>{price.format(standingTable.price * count)} €</em> <span className="text-[16px]">/ dan</span>
                </p>
                <p className="mt-5 border-t ev-rule pt-4">{count} miz in {count} prtov</p>
              </li>
            ))}
          </ul>
          <p className="mt-8 max-w-[64ch] leading-relaxed text-[var(--ev-mist)]">
            Najem ene mize za en dan stane {standingTable.priceLabel}. Bel ali črn prt je vključen.
            Barvi lahko kombiniraš, za pranje po dogodku poskrbimo mi.
          </p>
        </div>
      </section>
      <SpecList
        id="delivery-title"
        title={<>Dostava in <em>osebni prevzem</em></>}
        items={[
          {
            label: "Dostava od 5 miz",
            icon: "truck",
            value: "Dostavljamo v radiju 50 km od Maribora, med drugim v Lenart, na Ptuj, v Slovensko Bistrico, Gornjo Radgono in Mursko Soboto. Prevoz obračunamo posebej po 0,40 €/km.",
          },
          {
            label: "Prevzem v Lenartu",
            icon: "clock",
            value: "Za manj kot 5 miz je na voljo samo osebni prevzem v Lenartu v Slovenskih goricah. Tudi pri večjih naročilih lahko za prevoz poskrbiš sam. Termin prevzema in vračila dogovorimo vnaprej.",
          },
          {
            label: "Izven 50 km",
            icon: "truck",
            value: "Za večje dogodke ali ob najemu Photo Bootha oziroma 360° Bootha se lahko dogovorimo za dostavo tudi v Celje, Ljubljano in druge bolj oddaljene kraje.",
          },
        ]}
      />
      <section aria-labelledby="tables-booth-title" className="border-t ev-rule py-16 md:py-20">
        <div className="ev-wrap grid gap-6 lg:grid-cols-2">
          <h2 id="tables-booth-title" className="ev-display text-[clamp(32px,3vw,48px)]">
            Kombiniraj stoječe barske mize s <em>Photo Boothom</em>
          </h2>
          <p className="ev-lede text-[var(--ev-stone)]">
            Za poroko ali poslovni sprejem lahko ob mizah najameš še{" "}
            <Link href="/photo-booth" className="ev-link">Photo Booth</Link> ali{" "}
            <Link href="/360-photo-booth" className="ev-link">360° Booth</Link>.
            Z enim povpraševanjem uskladiš dostavo miz in postavitev opreme na lokaciji.
          </p>
        </div>
      </section>
    </>
  );
}
