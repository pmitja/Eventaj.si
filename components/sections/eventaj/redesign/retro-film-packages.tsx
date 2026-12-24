"use client";

import { useState } from "react";
import { filmPrice, retroVideo } from "@/content/eventaj/retro";
import { qrGalleryPrice } from "@/content/eventaj/qr-gallery-pricing";
import { PackageCards } from "./service-sections";

export function FilmPackages() {
  const [secondCamera, setSecond] = useState(false);
  const cards = retroVideo.packages.map(({ length, price, tagline }, i) => ({
    name: "Film " + length, hours: length, price: filmPrice(price, secondCamera), secondCamera,
    duration: secondCamera ? "2 kameri za vikend" : "1 kamera za vikend",
    featured: i === 1, badge: "Z zdravicami", tagline,
    features: ["Camp Snap CS-8 s paščkom", "Polna baterija in spominska kartica", "Kartica z navodili za svate", "Montaža z glasbo v 5 do 7 dneh"],
  }));
  return (
    <>
      <div role="group" aria-label="Število kamer" className="mt-10 flex flex-wrap gap-2">
        {["1 kamera", "2 kameri (+" + retroVideo.extraCamera + " €)"].map((item, i) => (
          <button type="button" key={item} aria-pressed={secondCamera === Boolean(i)} onClick={() => setSecond(Boolean(i))}
            className="rounded-full border border-[var(--ev-night)] px-5 py-3 text-sm font-medium aria-pressed:bg-[var(--ev-night)] aria-pressed:text-white">
            {item}
          </button>
        ))}
      </div>
      <p className="sr-only" aria-live="polite">{cards.map((card) => card.name + " " + card.price + " €").join(", ")}</p>
      <PackageCards packages={cards} type={retroVideo.name} qrPrice={qrGalleryPrice} />
    </>
  );
}
