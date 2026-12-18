// Photo Booth backdrops with a photo in public/application/ozadja. The title is what the event form saves.
export type Backdrop = {
  title: string;
  description: string;
  image: string;
  category: "elegant" | "fun" | "minimal";
};

export const backdrops: Backdrop[] = [
  {
    title: "Belo ozadje",
    description: "Klasično belo ozadje za eleganten in vsestranski videz",
    image: "/application/ozadja/belo (1).webp",
    category: "elegant",
  },
  {
    title: "Zlato ozadje",
    description: "Glamurozno zlato ozadje za posebne priložnosti",
    image: "/application/ozadja/zlato (1).webp",
    category: "elegant",
  },
  {
    title: "Zlato ozadje s krogci",
    description: "Bleščeče ozadje z zlatimi krogci",
    image: "/application/ozadja/zlato-krogci.webp",
    category: "elegant",
  },
  {
    title: "Srebrno ozadje s krogci",
    description: "Bleščeče ozadje s srebrnimi krogci",
    image: "/application/ozadja/srebrno-krogci.webp",
    category: "elegant",
  },
  {
    title: "Rožnato ozadje",
    description: "Zabavno rožnato ozadje za rojstne dneve in zabave",
    image: "/application/ozadja/roza.webp",
    category: "fun",
  },
  {
    title: "Črno ozadje",
    description: "Elegantno črno ozadje za sofisticiran videz",
    image: "/application/ozadja/crno.webp",
    category: "elegant",
  },
  {
    title: "Črno ozadje s krogci",
    description: "Bleščeče ozadje s črnimi krogci",
    image: "/application/ozadja/crno-krogci.webp",
    category: "elegant",
  },
  {
    title: "Rožno-zlato ozadje",
    description: "Priljubljeno rožno zlato ozadje za poroke in posebne dogodke",
    image: "/application/ozadja/gold-rose.webp",
    category: "elegant",
  },
  {
    title: "Travnato ozadje",
    description: "Naravno travnato ozadje za poletne dogodke na prostem",
    image: "/application/ozadja/travnato-ozadje.webp",
    category: "minimal",
  },
];
