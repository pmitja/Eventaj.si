import { booth360Packages, photoPackages } from "@/content/eventaj/data";
import { photoBoothQrGalleryPrice, qrGalleryPrice } from "@/content/eventaj/qr-gallery-pricing";
import Link from "next/link";

const columns = [
  { title: "Klasični Photo Booth", href: "#cenik" },
  { title: "360° Photo Booth", href: "/360-photo-booth" },
  { title: "QR galerija", href: "/qr-galerija" },
];

const rows = [
  ["Cena od", `${photoPackages[0].price} € za 2 uri`, `${booth360Packages[0].price} € za 2 uri`, `${qrGalleryPrice} € na dogodek (+${photoBoothQrGalleryPrice} € ob Photo Boothu)`],
  ["Kaj dobijo gostje", "Takoj natisnjene fotografije in digitalno galerijo", "Počasne 360° videoposnetke prek QR kode ali AirDropa", "Skupno galerijo fotografij, videov in glasovnih sporočil gostov"],
  ["Potreben prostor", "Približno 2,5 × 2 m in elektrika", "Približno 3 × 3 m in elektrika", "Samo QR koda na mizah"],
  ["Prisotnost ekipe", "Ves čas najema", "Ves čas najema", "Dostop prek brskalnika brez aplikacije in operaterja"],
  ["Najprimernejše za", "Poroke, rojstne dneve, poslovne dogodke in spominsko knjigo", "Zabave s plesom, promocije in zaključke leta", "Zbiranje spontanih utrinkov vseh gostov s 180 dnevi dostopa"],
];

export function BoothComparison() {
  return (
    <section id="primerjava" aria-labelledby="comparison-title" className="py-24 md:py-32">
      <div className="ev-wrap">
        <h2 id="comparison-title" className="ev-display ev-h2 max-w-[24ch]">
          Klasični Photo Booth, 360° Photo Booth ali <em>QR galerija?</em>
        </h2>
        <table aria-labelledby="comparison-title" className="mt-14 hidden w-full table-fixed text-left leading-relaxed md:table">
          <thead>
            <tr className="border-b border-[var(--ev-night)]">
              <th scope="col" className="w-1/5 pb-5 font-medium">Lastnost</th>
              {columns.map(({ title, href }) => (
                <th scope="col" key={href} className="ev-display px-4 pb-5 text-[22px]">
                  <Link href={href} className="hover:underline">{title}</Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, ...cells]) => (
              <tr key={label} className="border-b ev-rule align-top first:bg-[var(--ev-blush)] first:font-semibold">
                <th scope="row" className="py-5 pr-3 font-medium">{label}</th>
                {cells.map((cell, i) => <td key={columns[i].href} className="px-4 py-5">{cell}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-10 grid gap-4 md:hidden">
          {columns.map(({ title, href }, i) => (
            <article key={href} className="rounded-[20px] bg-[var(--ev-white)] p-6">
              <h3 className="ev-display text-[26px]"><Link href={href}>{title}</Link></h3>
              <dl className="mt-5">
                {rows.map(([label, ...cells]) => (
                  <div key={label} className="border-t ev-rule py-3 first:font-semibold last:pb-0">
                    <dt className="text-sm text-[var(--ev-stone)]">{label}</dt>
                    <dd className="mt-1">{cells[i]}</dd>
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
