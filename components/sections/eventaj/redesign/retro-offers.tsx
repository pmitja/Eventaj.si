import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { retroPhoto, retroVideo } from "@/content/eventaj/retro";
import { vintageInquiryType, vintagePackages, vintagePath } from "@/content/eventaj/vintage";
import { SectionHead } from "./service-sections";

export const retroOffers = [
  {
    id: "vintage", name: vintageInquiryType, path: vintagePath, image: "/application/vintage/kabina-mobile.webp",
    description: "Za zaveso je prostor za dva. En foto trak odneseta domov, drugega prilepita v album.",
    priceLabel: "Od", price: vintagePackages[0].price,
  },
  {
    id: "fotoaparati", name: retroPhoto.name, path: retroPhoto.path, image: "/application/retro/foto.webp",
    description: "Pet fotoaparatov za svate. Vse fotografije prejmeš v zasebni galeriji v 3 do 5 dneh po vračilu.",
    priceLabel: "Okvirno", price: retroPhoto.price,
  },
  {
    id: "kamera", name: retroVideo.name, path: retroVideo.path, image: "/application/retro/film.webp",
    description: "Gostje snemajo, mi montiramo. Poročni film prejmeš v 5 do 7 dneh po vračilu kamere.",
    priceLabel: "Okvirno od", price: retroVideo.packages[0].price,
  },
] as const;

export function RetroOffers() {
  return (
    <section id="retro" aria-labelledby="retro-title" className="ev-blush-bg scroll-mt-16 py-20 md:py-28">
      <div className="ev-wrap">
        <SectionHead id="retro-title"
          title={<>Novosti <em>za sezono 2027</em></>}
          lede="Stopi za zaveso, razdeli fotoaparate po mizah ali predaj kamero priči. Tako lahko po poroki vidiš še trenutke, ki so jih ujeli svatje."
        />
        <div className="mt-12 grid gap-8 lg:grid-cols-3 lg:gap-5">
          {retroOffers.map(({ name, path, image, description, priceLabel, price }) => (
            <article key={path} className="flex flex-col">
              <Link href={path} className="group">
                <div className="ev-photo relative mb-6 aspect-[5/4] rounded-[20px]">
                  <Image src={image} alt="" fill sizes="(max-width: 1023px) 94vw, 31vw" className="object-cover object-center transition duration-500 group-hover:scale-105" />
                </div>
                <h3 className="ev-display text-[clamp(23px,2vw,32px)]">{name}</h3>
              </Link>
              <p className="mb-6 mt-3 max-w-[48ch] leading-relaxed text-[var(--ev-stone)]">{description}</p>
              <p className="ev-display ev-price mt-auto border-t ev-rule pt-5 text-3xl">
                <span className="text-sm text-[var(--ev-stone)]">{priceLabel}</span> {price} €
              </p>
              <Link href={path + "#paketi"} className="ev-link mt-3 min-h-11 self-start">
                Poglej pakete<ArrowRight size={16} aria-hidden />
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
