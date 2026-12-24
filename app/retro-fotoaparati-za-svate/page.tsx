import { Camera, Zap, Images, BatteryFull, RefreshCw, Aperture } from "lucide-react";
import { retroPhoto, retroPhotoDepositNote } from "@/content/eventaj/retro";
import { retroPhotoFaq as faq } from "@/content/eventaj/service-faq";
import { qrGalleryPrice } from "@/content/eventaj/qr-gallery-pricing";
import { FeatureList, PackageCards } from "@/components/sections/eventaj/redesign/service-sections";
import { BoothComparison } from "@/components/sections/eventaj/redesign/booth-comparison";
import { RetroIntro, RetroGallery, RetroPricing, RetroDetails, retroMetadata } from "@/components/sections/eventaj/redesign/retro-rental";

export const metadata = retroMetadata(retroPhoto, "Retro fotoaparati za svate (5× Camp Snap CS-PRO) | Eventaj",
  "Najem 5 retro digitalnih fotoaparatov za svate po Sloveniji. Do 500 posnetkov na polnjenje in zasebna spletna galerija v 3 do 5 dneh po vračilu.");

const cards = [
  {
    name: "5× Camp Snap CS-PRO", hours: retroPhoto.options[0], price: retroPhoto.price,
    featured: true, badge: "Cel vikend", duration: "Od prevzema do vračila po vikendu",
    tagline: "Pet fotoaparatov za različne mize in ena skupna galerija.",
    features: ["Do 2.500 fotografij na komplet", "Napolnjene baterije in paščki", "Navodila za svate", "Zasebna galerija v 3 do 5 dneh"],
  },
  {
    name: "Komplet ob najemu kabine", hours: retroPhoto.options[1], price: null,
    duration: "Na dan dogodka", tagline: "V obrazcu izberita Photo Booth ali 360° Booth. Za vse poskrbimo ob postavitvi.",
    features: ["Vseh pet fotoaparatov in navodila", "Dostava in prevzem s kabino", "Brez dodatne poštnine", "Zasebna galerija v 3 do 5 dneh"],
  },
];

export default function RetroCameras() {
  return (
    <>
      <RetroIntro service={retroPhoto} faq={faq} copy={{
        h1: "Najem petih retro fotoaparatov za svate",
        title: <>Retro <em>fotoaparati</em><br />za svate</>,
        lede: "Na mize razdelita pet fotoaparatov Camp Snap CS-PRO. Svatje fotografirajo brez telefonov, vidva pa v 3 do 5 dneh po vračilu dobita zasebno galerijo vseh fotografij.",
      }} />
      <FeatureList id="fotoaparati" title={<>Pet fotoaparatov, <em>ena galerija</em></>} icons={[Camera, BatteryFull, Zap, Aperture, RefreshCw, Images]} items={[
        { title: "Samo pogled skozi iskalo", desc: "Brez zaslona za pregledovanje fotografij. Ko nekdo pritisne sprožilec, fotoaparat že lahko poda naprej." },
        { title: "Do 2.500 fotografij", desc: "Vsak od petih fotoaparatov zmore do 500 posnetkov na eno polnjenje." },
        { title: "Bliskavica za večer", desc: "Ksenonska bliskavica osvetli obraze za mizo in pomaga ujeti gibanje na plesišču." },
        { title: "Štirje filtri", desc: "Z vrtljivim gumbom lahko svatje izbirajo med barvnimi in črno-belimi posnetki." },
        { title: "Brez razvijanja filma", desc: "Posnetki se shranijo digitalno. Po vračilu aparate očistimo, pregledamo in pripravimo za naslednjo poroko." },
        { title: "Galerija v 3 do 5 dneh", desc: "Po vračilu kompleta zberemo fotografije vseh petih aparatov. Povezavo za ogled in prenos lahko delita s svati." },
      ]} />
      <RetroGallery names={["miza", "svatje", "iskalo", "foto"]} title={<>Kaj se dogaja <em>pri sosednji mizi?</em></>}
        lede="Pri eni mizi nazdravljajo, pri drugi že plešejo. Ob vsak fotoaparat položita kartico z navodili in pustita, da si ga svatje podajajo." />
      <BoothComparison featured={{ index: 0, label: "Naš komplet" }} heading={<>Za enkratno uporabo <em>ali digitalni?</em></>}
        columns={[{ title: "5× Camp Snap CS-PRO", href: "#paketi" }, { title: "5× fotoaparat za enkratno uporabo", href: "" }]}
        rows={[
          ["Število fotografij", "Do 2.500 na eno polnjenje kompleta", "135 pri petih filmih po 27 posnetkov"],
          ["Fotografiranje", "Iskalo in ksenonska bliskavica", "Iskalo, bliskavica je odvisna od modela"],
          ["Po poroki", "Zasebna galerija v 3 do 5 dneh po vračilu", "Filme je treba razviti in za digitalne slike skenirati"],
          ["Ponovna uporaba", "Aparate vrneta za naslednji dogodek", "Po koncu filma aparat oddata v razvijanje"],
          ["Strošek", "Okvirno " + retroPhoto.price + " € z galerijo", "Nakup aparatov, razvijanje in skeniranje"],
        ]} />
      <RetroPricing deposit={retroPhotoDepositNote} title={<>Najem za <em>vajino poroko</em></>} lede="Komplet najameta za vikend ali ga dodata k najemu kabine na dan poroke.">
        <PackageCards packages={cards} type={retroPhoto.name} qrPrice={qrGalleryPrice} />
      </RetroPricing>
      <RetroDetails service={retroPhoto} faq={faq} steps={[
        ["Povpraševanje", "Pošljita datum in kraj poroke. V 24 urah preverimo razpoložljivost kompleta in vama pošljemo pisno ponudbo."],
        ["Prevzem", "Pripravimo pet napolnjenih fotoaparatov s paščki in navodili. Dogovorimo se za prevzem v Lenartu ali pošiljanje po Sloveniji."],
        ["Na poroki", "Fotoaparate položita na mize ali jih izročita pričama. Med večerom jih prestavita še med druge skupine."],
        ["Zasebna galerija", "Po vračilu prenesemo vse fotografije in vama v 3 do 5 dneh pošljemo povezavo do posnetkov v polni ločljivosti."],
      ]} />
    </>
  );
}
