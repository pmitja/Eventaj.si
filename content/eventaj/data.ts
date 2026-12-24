import { EVENTS_DONE, REVIEW_RATING_LABEL } from "./proof";
import { retroPhoto, retroVideo } from "@/content/eventaj/retro";
export const eventajNav = [
  { label: "Photo Booth", href: "/photo-booth" },
  { label: "360° Booth", href: "/360-photo-booth" },
  { label: "Vintage Photo Booth", href: "/vintage-photo-booth", isNew: true },
  { label: retroPhoto.name, href: retroPhoto.path, isNew: true },
  { label: retroVideo.name, href: retroVideo.path, isNew: true },
  { label: "Fotografiranje", href: "/fotografiranje-dogodkov" },
  { label: "QR galerija", href: "/qr-galerija" },
  {
    label: "Oprema za dogodke",
    href: "/oprema-za-dogodke",
    children: [
      {
        label: "Stoječe barske mize",
        description: "12,50 € na mizo za en dan",
        href: "/oprema-za-dogodke/najem-stojecih-miz",
        icon: "standing-table",
        group: "pogostitev",
      },
      {
        label: "Kozarci za šampanjec",
        description: "Komplet 20 kozarcev za 30 €",
        href: "/oprema-za-dogodke/kozarci-za-sampanjec",
        icon: "champagne-glasses",
        group: "pogostitev",
      },
      {
        label: "Igre za dogodke",
        description: "Paket štirih iger od 149 €",
        href: "/oprema-za-dogodke/igre-za-dogodke",
        icon: "games",
        group: "zabava",
      },
      {
        label: "Beer pong miza",
        description: "Poročna ali LED izvedba",
        href: "/oprema-za-dogodke/beer-pong-miza",
        icon: "beer-pong",
        group: "zabava",
      },
      {
        label: "Tabla dobrodošlice",
        description: "Najem ali izdelava po meri",
        href: "/oprema-za-dogodke/tabla-dobrodoslice",
        icon: "sign",
        group: "poroka",
      },
      {
        label: "Številke miz",
        description: "Akrilne številke s podstavki",
        href: "/oprema-za-dogodke/stevilke-miz",
        icon: "numbers",
        group: "poroka",
      },
      {
        label: "Imena za na krožnik",
        description: "Lesena ali akrilna imena",
        href: "/oprema-za-dogodke/imena-za-na-kroznik",
        icon: "names",
        group: "poroka",
      },
      {
        label: "Knjiga gostov v okvirju",
        description: "Personalizirana, srce ali drevo",
        href: "/oprema-za-dogodke/knjiga-gostov-v-okvirju",
        icon: "guest-book",
        group: "poroka",
      },
      {
        label: "Poročni puzzle",
        description: "Personaliziran, 90 ali 160 koščkov",
        href: "/oprema-za-dogodke/porocni-puzzle",
        icon: "puzzle",
        group: "poroka",
      },
      {
        label: "Pahljače za goste",
        description: "Obojestranski tisk po meri",
        href: "/oprema-za-dogodke/pahljace-za-goste",
        icon: "fans",
        group: "poroka",
      },
    ],
  },
] as const;

/** Direct links alongside the product menu. */
export const eventajInfoNav = {
  label: "Informacije",
  children: [
    { label: "Cenik", description: "Vse cene in paketi na enem mestu", href: "/cenik" },
    { label: "Nasveti", description: "Vodiči za poroke in dogodke", href: "/nasveti" },
    { label: "Pogosta vprašanja", description: "Odgovori pred rezervacijo", href: "/pogosta-vprasanja" },
  ],
} as const;

/** Headings for the grouped Oprema menu, in display order. */
export const equipmentNavGroups = [
  { id: "pogostitev", label: "Pogostitev" },
  { id: "zabava", label: "Zabava" },
  { id: "poroka", label: "Poročni detajli" },
] as const;

export const marqueeItems = [
  "Poroke",
  "Poslovni dogodki",
  "Rojstni dnevi",
  "Maturantski plesi",
  "Zasebne zabave",
  "Praznovanja",
] as const;

export const homeStats = [
  [EVENTS_DONE, "izvedenih dogodkov"],
  [`${REVIEW_RATING_LABEL}★`, "ocena na Googlu"],
  ["24h", "čas odziva"],
  ["Vsa", "Slovenija"],
] as const;

export const services = [
  {
    id: "photo-booth",
    tag: "Klasika",
    title: "Photo",
    italicWord: "Booth",
    description:
      "Profesionalni Photo Booth z DSLR fotoaparatom in takojšnjim tiskom fotografij. Popolna izbira za poroke, praznovanja in poslovne dogodke.",
    features: [
      "Neomejeno ustvarjenih in natisnjenih spominov",
      "Personalizirana zasnova fotografij po meri dogodka",
      "Skrbno izbrani rekviziti in dodatki",
      "Prisotnost naše ekipe skozi celoten dogodek",
      "Dostop do vseh fotografij po dogodku",
    ],
    price: 299,
    accent: "var(--eventaj-accent)",
    media: [
      {
        type: "image",
        src: "/application/hero-collage/doba-35.webp",
        alt: "Gostje s Photo Booth rekviziti pred bleščečim ozadjem",
      },
      {
        type: "image",
        src: "/application/hero-collage/gold-group.webp",
        alt: "Skupina gostov s Photo Booth rekviziti pred zlatim ozadjem",
      },
    ],
    href: "/photo-booth",
    linkLabel: "Photo booth najem",
  },
  {
    id: "360-booth",
    tag: "Premium",
    title: "360°",
    italicWord: "Booth",
    description:
      "Dinamični videoposnetki, ki ujamejo vsak detajl. 360° Booth ustvari kratke filme, ki jih gostje takoj delijo na družbenih omrežjih.",
    features: [
      "Dinamični 360° videoposnetki v slow-motion tehniki",
      "Personalizirane animacije in zvočni efekti",
      "Takojšnji dostop in deljenje prek QR kode",
      "Profesionalna osvetlitev",
      "Vključena oprema in podpora naše ekipe",
      "Izvedba po vsej Sloveniji",
    ],
    price: 319,
    accent: "var(--eventaj-accent)",
    media: [
      {
        type: "video",
        src: "/application/360-photo-booth-videos/video-1.mp4",
        poster: "/application/360-photo-booth-videos/posters/video-1.webp",
        alt: "360° Booth video z gostjo in rekviziti",
      },
      {
        type: "video",
        src: "/application/360-photo-booth-videos/video-2.mp4",
        poster: "/application/360-photo-booth-videos/posters/video-2.webp",
        alt: "360° Booth video na prazničnem dogodku",
      },
    ],
    href: "/360-photo-booth",
    linkLabel: "360 photo booth najem",
    reverse: true,
  },
] as const;

export const processSteps = [
  {
    n: "01",
    title: "Pošlji povpraševanje",
    desc: "Sporoči nam datum, lokacijo in tip dogodka. Povpraševanje oddaš v manj kot dveh minutah.",
  },
  {
    n: "02",
    title: "Prejmi ponudbo v 24h",
    desc: "Pripravimo ponudbo, prilagojeno tvojemu dogodku, z jasno predstavljenimi možnostmi in brez skritih stroškov.",
  },
  {
    n: "03",
    title: "Mi poskrbimo za vse",
    desc: "Pridemo, postavimo, izvedemo. Ti uživaš dogodek, gostje pa ustvarjajo nepozabne spomine.",
  },
] as const;

export const galleryItems = [
  {
    type: "video",
    src: "/application/360-photo-booth-videos/video-1.mp4",
    poster: "/application/360-photo-booth-videos/posters/video-1.webp",
    label: "360° trenutek",
    category: "Video",
    alt: "Prva sličica 360° Booth videa z gostjo in rekviziti",
  },
  {
    type: "image",
    src: "/application/hero-collage/doba-35.webp",
    label: "Photo Booth",
    category: "Dogodek",
    alt: "Gostje s Photo Booth rekviziti pred bleščečim ozadjem",
  },
  {
    type: "image",
    src: "/application/birthday-parties/20260801_204550714.webp",
    label: "Okrogli jubilej",
    category: "Zasebna zabava",
    alt: "Družba z lesenimi napisi in očali v foto boxu na 50. rojstnem dnevu na vrtu",
  },
  {
    type: "video",
    src: "/application/360-photo-booth-videos/video-2.mp4",
    poster: "/application/360-photo-booth-videos/posters/video-2.webp",
    label: "Slow-motion",
    category: "Video",
    alt: "Prva sličica 360° Booth videa na prazničnem dogodku",
  },
  {
    type: "image",
    src: "/application/primeri/msi-primer.webp",
    label: "Photo Booth",
    category: "Dogodek",
    alt: "Gostje na dogodku Mlada Slovenija s Photo Booth rekviziti",
  },
  {
    type: "image",
    src: "/application/primeri/forvis-mazars-primer.webp",
    label: "Korporativni utrinek",
    category: "Poslovni dogodek",
    alt: "Photo Booth fotografija s poslovnega dogodka Forvis Mazars",
  },
  {
    type: "video",
    src: "/application/360-photo-booth-videos/video-3.mp4",
    poster: "/application/360-photo-booth-videos/posters/video-3.webp",
    label: "360° zabava",
    category: "Video",
    alt: "Prva sličica 360° Booth videa z gosti na dogodku",
  },
  {
    type: "image",
    src: "/application/primeri/maja-primer.webp",
    label: "Rojstni dan",
    category: "Zasebna zabava",
    alt: "Nasmejani gostje na rojstnodnevni zabavi s Photo Booth rekviziti",
  },
  {
    type: "image",
    src: "/application/wedding-photos/20260619_234714086.webp",
    label: "Poroka",
    category: "Poročni dan",
    alt: "Mladoporočenca z lesenim napisom Ljubezen je v zraku v foto boxu na poroki",
  },
  {
    type: "video",
    src: "/application/360-photo-booth-videos/video-6.mp4",
    poster: "/application/360-photo-booth-videos/posters/video-6.webp",
    label: "Slow-motion",
    category: "Video",
    alt: "Prva sličica dinamičnega 360° Booth videa",
  },
  {
    type: "image",
    src: "/application/birthday-parties/20260807_230302676.webp",
    label: "Večerna zabava",
    category: "Zabava",
    alt: "Oče in hčerka z rekviziti pred zlato bleščečo steno v foto boxu na 70. rojstnem dnevu",
  },
  {
    type: "image",
    src: "/application/wedding-photos/20260620_233009774.webp",
    label: "Skupinski spomin",
    category: "Poročna zabava",
    alt: "Svatje z rekviziti pred neonskim napisom Better Together v foto boxu na poroki",
  },
  {
    type: "video",
    src: "/application/360-photo-booth-videos/video-8.mp4",
    poster: "/application/360-photo-booth-videos/posters/video-8.webp",
    label: "360° trenutek",
    category: "Video",
    alt: "Prva sličica kratkega 360° Booth videa",
  },
] as const;

export const testimonials = [
  {
    quote:
      "Najem Photo Bootha in 360° Bootha je bil vrhunec našega zaključka leta. Gostje so se zabavali ob ustvarjanju spominov, ki jih bomo lahko obujali še leta.",
    author: "Mojca Šauperl",
    role: "ŠKSG · Poslovni dogodek",
  },
  {
    quote:
      "360° Booth je dodal posebno čarobnost našemu dogodku, gostje so bili navdušeni. Priporočilo gre z veseljem naprej.",
    author: "Jure Tadina",
    role: "AutoDelta · Poslovni dogodek",
  },
  {
    quote:
      "360° Booth je bil absolutni hit na najinem 30. rojstnem dnevu. Gostje so govorili, da česa tako zabavnega še niso doživeli.",
    author: "Eva in Ana",
    role: "Rojstnodnevna zabava",
  },
  {
    quote:
      "Zelo korektna in profesionalna izkušnja, od začetne komunikacije do izvedbe. Z ekipo Eventaj poteka vse gladko in brez zapletov.",
    author: "Daniel",
    role: "Forvis Mazars · Poslovni dogodek",
  },
  {
    quote:
      "Photo Booth je bil odlična popestritev. Gostje so se res zabavali, slike pa so čudovit spomin za ta dan.",
    author: "Manuela",
    role: "Rojstnodnevna zabava",
  },
  {
    quote:
      "Super storitev, prijazen in profesionalen odnos, prilagoditev in upoštevanje želja. Priporočam!",
    author: "Anja Bračič",
    role: "Google ocena",
  },
  {
    quote:
      "Zaslužena 5ka! Odlična storitev, vse želje upoštevane in definitivno se še vidimo. Pa priporočilo je že šlo dalje :)",
    author: "Suzie Potočnik",
    role: "Google ocena",
  },
  {
    quote: "Priporočam! Super storitev, poskrbijo za vse!",
    author: "Mitja Hamler",
    role: "Google ocena",
  },
  {
    quote:
      "Bilo je enkratno ❣️ Mitja je super dečko. Vse sva se lepo dogovorila in vse želje so bile upoštevane. Še enkrat hvala 🙏 Z veseljem priporočam ❣️",
    author: "Polonca Ploč",
    role: "Google ocena",
  },
] as const;

export const trustedNames = [
  "ŠKSG",
  "AutoDelta",
  "Forvis Mazars",
  "Mlada Slovenija",
  "KPMG",
  "Kelag",
  "Halcom",
  "Kronoterm",
  "Vigros",
  "UM FGPA",
  "DOBA",
  "Orbtio",
] as const;

export const faqItems = [
  {
    q: "Koliko časa pred dogodkom moram rezervirati?",
    a: "Priporočamo rezervacijo čim prej, zlasti za poletne termine, december in vikende. Največ rezervacij prejmemo 2–4 mesece pred dogodkom, vendar je včasih na voljo tudi kakšen prost termin v zadnjem trenutku.",
  },
  {
    q: "Kakšen prostor potrebujete za postavitev?",
    a: "Za postavitev Photo Bootha potrebujemo približno 2,5 × 2 m prostora, za 360° Booth pa približno 3 × 3 m. Potreben je tudi dostop do električne vtičnice v bližini. Vse podrobnosti uskladimo pred dogodkom.",
  },
  {
    q: "Ali je prevoz vključen v ceno?",
    a: "Prevoz in postavitev sta brezplačna do 20 km od Lenarta v Slovenskih goricah. Za druge lokacije potne stroške navedemo vnaprej v ponudbi, brez skritih doplačil.",
  },
  {
    q: "Ali photo booth pripeljete tudi v Ljubljano, Maribor ali Celje?",
    a: "Da. Photo booth najem izvajamo po vsej Sloveniji: v Mariboru, Ljubljani, Celju, na Ptuju, v Murski Soboti, na Gorenjskem in Primorskem. Ekipa pride na lokacijo, postavi booth in je prisotna ves čas najema.",
  },
  {
    q: "Koliko časa traja postavitev?",
    a: "Za postavitev potrebujemo približno 30–45 minut. Poskrbimo, da je vse pripravljeno ob dogovorjeni uri začetka.",
  },
  {
    q: "Kaj se zgodi s fotografijami po dogodku?",
    a: "Vse fotografije prejmete v zasebni digitalni galeriji najkasneje v 48 urah po dogodku. Natisnjene fotografije so na voljo takoj, digitalne različice pa lahko gostje med dogodkom delijo tudi prek QR kode.",
  },
  {
    q: "Lahko personaliziramo zasnovo fotografij?",
    a: "Seveda. Okvir fotografij prilagodimo vašemu dogodku z imeni, datumom, logotipom ali izbranim motivom. Predlog zasnove pripravimo in uskladimo pred dogodkom.",
  },
] as const;

export const booth360FaqItems = [
  {
    q: "Koliko časa pred dogodkom moram rezervirati?",
    a: "Priporočamo rezervacijo čim prej, zlasti za poletne termine, december in vikende. Največ rezervacij prejmemo 2–4 mesece pred dogodkom, vendar je včasih na voljo tudi kakšen prost termin v zadnjem trenutku.",
  },
  {
    q: "Koliko prostora potrebuje 360° Booth?",
    a: "Približno 3 × 3 m ravnih in trdih tal ter dostop do električne vtičnice. Postavitev traja 30–45 minut in se ne šteje v čas najema.",
  },
  {
    q: "Koliko oseb gre lahko na platformo?",
    a: "Platforma ima premer 100 cm in sprejme posameznike, pare ali skupine do 4 osebe hkrati.",
  },
  {
    q: "Kako gostje dobijo svoje videe?",
    a: "Takoj po snemanju prek QR kode ali AirDropa, zato jih lahko še med dogodkom delijo na družbenih omrežjih. Po dogodku prejmete vse posnetke v polni ločljivosti v zasebni galeriji.",
  },
  {
    q: "Ali 360° Booth tiska fotografije?",
    a: "Ne. 360° Booth snema kratke slow-motion videe za telefon. Če želite natisnjene fotografije, izberite photo booth ali oba hkrati.",
  },
  {
    q: "Lahko prilagodimo glasbo in videz videov?",
    a: "Da. Vsak video dobi digitalni okvir z imeni, datumom ali logotipom, glasbo uskladimo pred dogodkom. Personalizirane animacije so na voljo za 59 €.",
  },
  {
    q: "Ali je prevoz vključen v ceno?",
    a: "Prevoz in postavitev sta brezplačna do 20 km od Lenarta v Slovenskih goricah. Za druge lokacije po Sloveniji potne stroške navedemo vnaprej v ponudbi.",
  },
] as const;

export const photoFeatures = [
  {
    title: "Neomejeno fotografij in takojšnjega tiska",
    desc: "Fotografiramo s fotoaparatom DSLR in studijsko osvetlitvijo. Vsak gost lahko takoj dobi svoj izvod.",
  },
  {
    title: "Operater ves čas najema",
    desc: "Naša ekipa pripravi opremo, pomaga gostom pri fotografiranju in skrbi za tisk.",
  },
  {
    title: "Personaliziran okvir",
    desc: "Na vsako fotografijo dodamo imena, datum dogodka ali logotip podjetja.",
  },
  {
    title: "Izbor zabavnih rekvizitov",
    desc: "Gostje lahko izbirajo med očali, klobuki in tablicami s šaljivimi napisi.",
  },
  {
    title: "Zasebna galerija v 48 urah",
    desc: "Vse fotografije prejmeš v polni ločljivosti. Med dogodkom je možno tudi deljenje prek QR kode.",
  },
  {
    title: "Brezplačen prevoz do 20 km",
    desc: "Do 20 km od Lenarta pri Mariboru sta prevoz in postavitev brezplačna. Za druge kraje po Sloveniji strošek navedemo vnaprej v ponudbi.",
  },
] as const;

export const photoSpecs = [
  { label: "Trajanje", value: "Paketi za 2, 3 ali 4 ure z možnostjo podaljšanja najema.", icon: "clock" },
  { label: "Prostor", value: "Za postavitev potrebujemo približno 2,5 × 2 m prostora in dostop do električne vtičnice.", icon: "space" },
  { label: "Postavitev", value: "Photo Booth pripravimo in postavimo 30–45 minut pred začetkom dogodka.", icon: "setup" },
  { label: "Tisk fotografij", value: "Neomejen tisk fotografij v formatu 10 × 15 cm ali foto trakovih 5 × 15 cm.", icon: "print" },
  { label: "Digitalna galerija", value: "Po dogodku prejmete vse fotografije v polni ločljivosti v zasebni galeriji.", icon: "gallery" },
  { label: "Prevoz", value: "Prevoz uskladimo glede na lokacijo dogodka in ga vključimo v končno ponudbo.", icon: "truck" },
  { label: "Personalizacija", value: "Prilagodimo okvir fotografij, začetni zaslon in vizualne elemente dogodka.", icon: "brush" },
  { label: "Cena", value: "Paketi od 299 € dalje. Brez skritih stroškov.", icon: "tag" },
] as const;

export const booth360Features = [
  {
    title: "Slow-motion 360° video",
    desc: "Kamera ujame dogajanje iz vseh kotov in ga pretvori v dinamičen slow-motion videoposnetek.",
  },
  {
    title: "Takojšnje deljenje",
    desc: "Gostje prejmejo videoposnetek v nekaj sekundah in ga lahko takoj delijo na družbenih omrežjih.",
  },
  {
    title: "Personaliziran zvok",
    desc: "Posnetkom dodamo glasbo, zvočne učinke in druge prepoznavne elemente vaše blagovne znamke.",
  },
  {
    title: "Profesionalna osvetlitev",
    desc: "LED ring s prilagodljivo barvno temperaturo. Vsak posnetek izgleda kot studijski.",
  },
  {
    title: "Stabilna platforma",
    desc: "Stabilna platforma omogoča sproščeno izkušnjo za posameznike, pare ali skupine do 4 osebe.",
  },
  {
    title: "Animacije in filtri",
    desc: "Animacije, grafični elementi in vizualni učinki, prilagojeni vašemu dogodku.",
  },
] as const;

export const booth360Specs = [
  { label: "Trajanje", value: "Paketi za 2, 3 ali 4 ure z možnostjo podaljšanja najema.", icon: "clock" },
  { label: "Prostor", value: "Za postavitev potrebujemo približno 3 × 3 m prostora in dostop do električne vtičnice.", icon: "space" },
  { label: "Postavitev", value: "360° Booth pripravimo in postavimo 30–45 minut pred začetkom dogodka.", icon: "setup" },
  { label: "Format videa", value: "Videoposnetki so optimizirani za deljenje na družbenih omrežjih.", icon: "video" },
  { label: "Digitalna galerija", value: "Po dogodku prejmete vse videoposnetke v polni ločljivosti v zasebni galeriji.", icon: "share" },
  { label: "Prevoz", value: "Prevoz uskladimo glede na lokacijo dogodka in ga vključimo v končno ponudbo.", icon: "truck" },
  { label: "Personalizacija", value: "Prilagodimo glasbo, animacije, grafične elemente in vizualno podobo posnetkov.", icon: "music" },
  { label: "Cena", value: "Paketi od 319 € dalje. Brez skritih stroškov.", icon: "tag" },
] as const;

export const photoPackages = [
  {
    name: "Basic",
    price: 299,
    hours: 2,
    tagline: "Za manjša praznovanja in krajše dogodke.",
    features: [
      "Neomejeno narejenih in natisnjenih fotografij",
      "Izbrani rekviziti",
      "Personaliziran okvir z logotipom",
      "Prisotnost naše ekipe",
      "Digitalna galerija",
    ],
  },
  {
    name: "Standard",
    price: 349,
    hours: 3,
    tagline: "Najbolj priljubljena izbira za večino dogodkov.",
    featured: true,
    features: [
      "Neomejeno narejenih in natisnjenih fotografij",
      "Izbrani rekviziti",
      "Personaliziran okvir z logotipom",
      "Mali spominski album",
      "Prisotnost naše ekipe",
      "Digitalna galerija",
    ],
  },
  {
    name: "Premium",
    price: 399,
    hours: 4,
    tagline: "Za večja praznovanja in dogodke, ki trajajo dlje.",
    features: [
      "Neomejeno narejenih in natisnjenih fotografij",
      "Izbrani rekviziti",
      "Personaliziran okvir z logotipom",
      "Mali spominski album",
      "Prisotnost naše ekipe",
      "Digitalna galerija",
    ],
  },
] as const;

export const booth360Packages = [
  {
    name: "Mini paket",
    price: 319,
    hours: 2,
    tagline: "Za manjša praznovanja in krajše dogodke.",
    features: [
      "2 uri neomejenih posnetkov",
      "Slow-motion video",
      "Vključeni različni rekviziti",
      "Priprava digitalnega okvirja",
      "QR koda in AirDrop deljenje",
      "Pomoč pri uporabi",
    ],
  },
  {
    name: "Osnovni paket",
    price: 369,
    hours: 3,
    tagline: "Najbolj priljubljena izbira za večino dogodkov.",
    featured: true,
    features: [
      "3 ure neomejenih posnetkov",
      "Slow-motion video",
      "Vključeni različni rekviziti",
      "Priprava digitalnega okvirja",
      "QR koda in AirDrop deljenje",
      "Pomoč pri uporabi",
    ],
  },
  {
    name: "Maxi paket",
    price: 419,
    hours: 4,
    tagline: "Za večja praznovanja in dogodke, ki trajajo dlje.",
    features: [
      "4 ure neomejenih posnetkov",
      "Slow-motion video",
      "Vključeni različni rekviziti",
      "Priprava digitalnega okvirja",
      "QR koda in AirDrop deljenje",
      "Pomoč pri uporabi",
    ],
  },
] as const;

export const addons = [
  { item: "QR galerija ob najemu Photo Bootha", price: "+25 € / dogodek" },
  { item: "QR galerija ob najemu 360° Bootha", price: "+35 € / dogodek" },
  { item: "Dodatna ura najema Photo Booth", price: "+60 €" },
  { item: "Dodatna ura najema 360° Booth", price: "+80 €" },
  { item: "Personalizirane animacije za 360° Booth", price: "+59 €" },
  { item: "Mali album", price: "+20 € pri 2 h · vključen pri 3 h ali več" },
  { item: "Veliki album", price: "+30 € pri 2 h · +15 € pri 3 h ali več" },
  {
    item: "Personalizirane lesene tablice 10 kosov. Ostanejo vam.",
    price: "+40 €",
  },
] as const;
