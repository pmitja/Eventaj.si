import { Film, Mic, Video, Users, Clapperboard, Download } from "lucide-react";
import { retroVideo, retroVideoDepositNote } from "@/content/eventaj/retro";
import { retroVideoFaq as faq } from "@/content/eventaj/service-faq";
import { FeatureList } from "@/components/sections/eventaj/redesign/service-sections";
import { FilmPackages } from "@/components/sections/eventaj/redesign/retro-film-packages";
import { RetroIntro, RetroGallery, RetroPricing, RetroDetails, retroMetadata } from "@/components/sections/eventaj/redesign/retro-rental";

export const metadata = retroMetadata(retroVideo, "Retro video kamera za poroko (Retro Handycam) | Eventaj",
  "Najem ene ali dveh kamer Camp Snap CS-8 po Sloveniji. Svatje snemajo, mi pa v 5 do 7 dneh po vračilu zmontiramo vajin retro poročni film.");

export default function RetroFilm() {
  return (
    <>
      <RetroIntro service={retroVideo} faq={faq} copy={{
        h1: "Retro video kamera za poroko in montaža filma",
        title: <>Retro kamera <em className="block">za poroko</em></>,
        lede: "Svatje si podajajo kamero Camp Snap CS-8 in posnamejo vajin dan. V 5 do 7 dneh po vračilu iz njihovih posnetkov zmontiramo vajin poročni film.",
      }} />
      <FeatureList id="film" title={<>Poroka skozi <em>oči svatov</em></>} icons={[Video, Film, Mic, Users, Clapperboard, Download]} items={[
        { title: "En sprožilec", desc: "Svat pogleda skozi iskalo, stisne sprožilec in snema. Ko ga spusti, kamera shrani posnetek." },
        { title: "Videz filma Super 8", desc: "Topli toni in zrnatost domačih filmov. Kamera snema digitalno, zato odpade razvijanje filmskih trakov." },
        { title: "Glasovi prijateljev", desc: "Vgrajeni mikrofon ujame tudi zdravico pri sosednji mizi, smeh med pripravami in voščila za vaju." },
        { title: "Iz rok v roke", desc: "Na kameri ni zaslona za ogled ali brisanje. Ko se prizor konča, je na vrsti naslednji gost." },
        { title: "Montaža z glasbo", desc: "Izbereta dolžino filma, mi pa pregledamo posnetke in povežemo trenutke od jutra do zadnjega plesa." },
        { title: "Film v 5 do 7 dneh", desc: "Po vračilu kamere pripravimo film in vama pošljemo povezavo za prenos v visoki ločljivosti." },
      ]} />
      <RetroGallery names={["ples", "kamera", "paket", "film"]} title={<>Ena kamera <em>ali dve?</em></>}
        lede="Za približno 60 gostov običajno zadošča ena. Če se pripravljata vsak na svojem koncu, lahko z dvema hkrati ujameta priprave na obeh lokacijah." />
      <RetroPricing deposit={retroVideoDepositNote} title={<>Kako dolg naj bo <em>vajin film?</em></>} lede="Izberita število kamer in dolžino filma. Vsi paketi vključujejo vikend najem in montažo.">
        <FilmPackages />
      </RetroPricing>
      <RetroDetails service={retroVideo} faq={faq} steps={[
        ["Izbira paketa", "Sporočita datum, kraj, okvirno število gostov in želeno dolžino filma. V 24 urah pošljemo pisno ponudbo."],
        ["Prevzem", "Kamero z napolnjeno baterijo, paščkom, kartico in navodili prevzameta v Lenartu ali se dogovorimo za pošiljanje po Sloveniji."],
        ["Snemanje", "Priči naj začneta s pripravami. Med večerjo povabita svate, da v kamero povedo, kako so vaju spoznali."],
        ["Vračilo in film", "Po vikendu vrneta opremo. Iz posnetkov zmontiramo en film in vama v 5 do 7 dneh pošljemo povezavo za prenos."],
      ]} />
    </>
  );
}
