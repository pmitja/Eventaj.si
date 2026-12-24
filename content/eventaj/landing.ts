import { booth360Packages, faqItems, photoPackages } from "./data";
import { retroPhoto, retroVideo } from "./retro";
import { vintageInquiryType, vintagePackages, vintagePath } from "./vintage";

export type LandingVisual = { src: string; alt: string; position?: string; video?: string };

export type LandingService = {
  id: string;
  name: string;
  short: string;
  href: string;
  /** Value the inquiry dialog accepts. */
  inquiryType: string;
  isNew?: boolean;
  priceLabel: string;
  price: number;
  desc: string;
  hero: LandingVisual;
  card: LandingVisual;
};

export const landingServices = {
  photo: {
    id: "photo-booth", name: "Photo Booth", short: "Photo Booth", href: "/photo-booth", inquiryType: "Photo Booth",
    priceLabel: "od", price: photoPackages[0].price,
    desc: "Odprta stojnica z DSLR fotoaparatom, neomejenim takojšnjim tiskom, okvirjem po meri in rekviziti.",
    hero: { src: "/application/hero-collage/gold-group.webp", alt: "Skupina gostov z rekviziti pred zlatim ozadjem", position: "55% 35%" },
    card: { src: "/application/photo-booth-hero/druzba-z-napisi.webp", alt: "Družba z lesenimi napisi in očali v Photo Boothu", position: "38% 40%" },
  },
  spin: {
    id: "360-booth", name: "360° Booth", short: "360° Booth", href: "/360-photo-booth", inquiryType: "360° Booth",
    priceLabel: "od", price: booth360Packages[0].price,
    desc: "Slow-motion videi z osvetlitvijo in animacijami. Gostje jih takoj prenesejo prek QR kode.",
    hero: { src: "/application/360-photo-booth-videos/posters/video-1.webp", alt: "Slavljenka med snemanjem na 360° Boothu", position: "50% 22%" },
    card: { src: "/application/360-photo-booth-videos/posters/video-1.webp", alt: "360° posnetek s praznovanja 50. rojstnega dne", video: "/application/360-photo-booth-videos/video-1.mp4" },
  },
  vintage: {
    id: "vintage", name: vintageInquiryType, short: "Vintage kabina", href: vintagePath, inquiryType: vintageInquiryType, isNew: true,
    priceLabel: "od", price: vintagePackages[0].price,
    desc: "Zaprta retro kabina z zaveso za dve osebi. Klasični foto trakovi in album sta vključena v ceno.",
    hero: { src: "/application/vintage/par.webp", alt: "Mladoporočenca v vintage foto kabini", position: "50% 42%" },
    card: { src: "/application/vintage/par.webp", alt: "Mladoporočenca v vintage foto kabini" },
  },
  film: {
    id: "retro-kamera", name: retroVideo.name, short: retroVideo.name, href: retroVideo.path, inquiryType: retroVideo.name, isNew: true,
    priceLabel: "okvirno od", price: retroVideo.packages[0].price,
    desc: "Ena ali dve digitalni kameri v slogu Super 8, ki si ju svatje podajajo ves dan. Iz njihovih posnetkov zmontiramo retro film.",
    hero: { src: "/application/retro/film.webp", alt: "Ženin snema z retro kamero", position: "50% 35%" },
    card: { src: "/application/retro/kamera.webp", alt: "Nevesta z retro kamero snema svate na plesišču" },
  },
  still: {
    id: "retro-fotoaparati", name: "Retro fotoaparati za svate", short: retroPhoto.name, href: retroPhoto.path, inquiryType: retroPhoto.name, isNew: true,
    priceLabel: "okvirno", price: retroPhoto.price,
    desc: "Komplet petih digitalnih fotoaparatov brez zaslona namesto aparatov za enkratno uporabo. Vse fotografije prejmeš v spletni galeriji.",
    hero: { src: "/application/retro/foto.webp", alt: "Svatinja fotografira z retro fotoaparatom", position: "50% 35%" },
    card: { src: "/application/retro/foto.webp", alt: "Svatinja fotografira z retro fotoaparatom", position: "50% 32%" },
  },
} satisfies Record<string, LandingService>;

const s: Record<keyof typeof landingServices, LandingService> = landingServices;

export const landingOrder = [s.photo, s.spin, s.vintage, s.film, s.still];
export const landingBooths = [s.photo, s.spin, s.vintage];
export const landingNovelties = [s.film, s.still];
export const landingNewPrices = landingOrder.filter((service) => service.isNew);

export const landingEvents = [
  {
    title: "Poroka", href: "/photo-booth-za-poroko",
    desc: "Kabina za intimne trenutke, stojnica za celo družbo in kamere za poglede svatov.",
    image: { src: "/application/retro/ples.webp", alt: "Prvi ples mladoporočencev med svati" },
    services: [s.vintage, s.photo, s.film, s.still],
  },
  {
    title: "Poslovni dogodek in sejem", href: "/photo-booth-za-poslovni-dogodek",
    desc: "Videi in fotografije z logotipom podjetja, ki jih gostje takoj delijo ali odnesejo s seboj.",
    image: { src: "/application/busniess-booths/poslovna-7.webp", alt: "Udeleženke poslovnega dogodka v Photo Boothu" },
    services: [s.spin, s.photo, s.vintage],
  },
  {
    title: "Rojstni dan in zabava", href: "/photo-booth-za-rojstni-dan",
    desc: "Fotografije s takojšnjim tiskom ali 360° video za deljenje s prijatelji.",
    image: { src: "/application/photo-booth-hero/jozek-50.webp", alt: "Gostje na praznovanju 50. rojstnega dne" },
    services: [s.photo, s.spin],
  },
];

export const landingFaq = [
  ...faqItems,
  {
    q: "Ali lahko kombiniramo več storitev na enem dogodku?",
    a: "Da. Za poroke se dobro ujameta Vintage kabina in Retro video kamera, za poslovne dogodke in zabave pa Photo Booth in 360° Booth. Pri dveh ali več storitvah pripravimo paketno ceno.",
  },
  {
    q: "Kako deluje najem retro kamer in fotoaparatov brez operaterja?",
    a: "Napolnjeno in pripravljeno opremo pripeljemo skupaj z ostalimi storitvami ali pa jo prevzamete pred dogodkom. Po dogodku jo vrnete, mi pa pripravimo digitalno galerijo fotografij oziroma zmontiramo retro film.",
  },
];
