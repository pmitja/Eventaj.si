import { standingTable } from "@/content/eventaj/equipment";
import { PHOTOGRAPHER_FULL_DAY, photographerExtraHourPrice, photographerPackages, photographerQrLivePrice } from "@/content/eventaj/photographer";
import { photoBoothQrGalleryPrice, qrGalleryPrice } from "@/content/eventaj/qr-gallery-pricing";
import { toDateKey } from "@/lib/slovenian-date";

export type BoothService = "photo" | "360" | "combo";
export type OfferService = BoothService | "tables" | "photographer";
export type PackageHours = "2" | "3" | "4";

export type ServicePackage = {
  name: string;
  shortName: string;
  price: number;
  included: string[];
  /** Combo packages have their own price but are described as their booth packages side by side. */
  parts?: ServicePackage[];
};

export type ServiceConfig = {
  label: string;
  subtitle: string;
  extraHourPrice: number;
  qrGalleryPrice: number;
  hasAlbum: boolean;
  staffItem: string;
  presets: { description: string; amount: number }[];
  packages: Record<PackageHours, ServicePackage>;
};

const photoExtraHourPrice = 60;
const booth360ExtraHourPrice = 80;

const hourWords: Record<PackageHours, string> = { "2": "dve uri", "3": "tri ure", "4": "štiri ure" };

const photoShared = [
  "neomejeno število posnetih fotografij in takojšen neomejen tisk fotografij (format 15 × 10 cm)",
  "fotografiranje z DSLR fotoaparatom za kakovostne, ostre in čiste fotografije",
];

const photoTail = [
  "takojšen prenos fotografij na telefon prek AirDropa, QR kode ali e-pošte",
  "spletno galerijo vseh fotografij po končanem dogodku",
  "možnost ustvarjanja GIF posnetkov (več fotografij združenih v posnetek)",
  "zabavne rekvizite za fotografiranje",
  "različne grafične predloge digitalnega okvirja za fotografije (besedilo, logotip, imena, datum dogodka, branding podjetja ipd.), ki se prikažejo na vseh natisnjenih in digitalnih fotografijah; fotografije so lahko tudi brez okvirja",
  "različne filtre znotraj aplikacije",
  "izbiro ozadja (belo, zlato, črno, roza zlato, srebrno, travnato ali digitalno ozadje po meri)",
  "prisotnost člana ekipe Eventaj.si, ki skrbi za pomoč gostom in potek fotografiranja",
];

const album = "spominski album (40 listov) z različnimi nalepkami in pisali";

function photoPackage(hours: PackageHours, shortName: string, price: number): ServicePackage {
  const withAlbum = hours !== "2";
  return {
    name: `Photo Booth ${shortName} paket (${hours} ${hours === "2" ? "uri" : "ure"})`,
    shortName,
    price,
    included: [
      `najem Photo Bootha za ${hourWords[hours]} (možnost podaljšanja za ${photoExtraHourPrice} € na dodatno uro)`,
      ...photoShared,
      ...(withAlbum ? [album] : []),
      ...photoTail,
      ...(hours === "4" ? ["postavitev in odstranitev opreme"] : []),
    ],
  };
}

const booth360Included = [
  "neomejeno število ustvarjenih videoposnetkov",
  "snemanje dinamičnih 360° videoposnetkov z možnostjo počasnega posnetka in drugih video učinkov",
  "možnost snemanja posameznikov, parov ali skupin do štirih oseb",
  "zabavne rekvizite za snemanje",
  "personaliziran digitalni okvir z možnostjo vključitve besedila, imen, datuma dogodka, logotipa ali celostne grafične podobe podjetja; videoposnetki so lahko tudi brez okvirja",
  "možnost prilagoditve glasbe, animacij, grafičnih elementov in vizualnih učinkov",
  "profesionalno osvetlitev",
  "takojšen prenos videoposnetkov na telefon prek AirDropa, QR kode ali e-pošte",
  "možnost takojšnjega deljenja videoposnetkov na družbenih omrežjih",
  "zasebno spletno galerijo vseh videoposnetkov po končanem dogodku",
  "prisotnost člana ekipe Eventaj.si, ki pomaga gostom, vodi snemanje in skrbi za nemoten potek uporabe",
];

function booth360Package(hours: PackageHours, shortName: string, price: number): ServicePackage {
  return {
    name: `360° Booth ${shortName} paket (${hours} ${hours === "2" ? "uri" : "ure"})`,
    shortName,
    price,
    included: [`najem 360° Bootha za ${hourWords[hours]} (možnost podaljšanja za ${booth360ExtraHourPrice} € na dodatno uro)`, ...booth360Included],
  };
}

const photoPackages = {
  "2": photoPackage("2", "Basic", 279),
  "3": photoPackage("3", "Standard", 329),
  "4": photoPackage("4", "Premium", 379),
} satisfies Record<PackageHours, ServicePackage>;

const booth360Packages = {
  "2": booth360Package("2", "Mini", 299),
  "3": booth360Package("3", "Osnovni", 349),
  "4": booth360Package("4", "Maxi", 399),
} satisfies Record<PackageHours, ServicePackage>;

function comboPackage(hours: PackageHours, price: number): ServicePackage {
  const parts = [photoPackages[hours], booth360Packages[hours]];
  return {
    name: `Combo paket Photo Booth + 360° Booth (${hours} ${hours === "2" ? "uri" : "ure"})`,
    shortName: parts.map((part) => part.shortName).join(" + "),
    price,
    included: parts.flatMap((part) => part.included),
    parts,
  };
}

export const services: Record<BoothService, ServiceConfig> = {
  photo: {
    label: "Photo Booth",
    subtitle: "Najem foto stojnice (photobooth)",
    extraHourPrice: photoExtraHourPrice,
    qrGalleryPrice: photoBoothQrGalleryPrice,
    hasAlbum: true,
    staffItem: "Vodenje fotografiranja in tehnik na mestu",
    presets: [{ description: "Tematski napisi in rekviziti", amount: 20 }],
    packages: photoPackages,
  },
  "360": {
    label: "360° Booth",
    subtitle: "Najem 360° Bootha (360° video stojnica)",
    extraHourPrice: booth360ExtraHourPrice,
    qrGalleryPrice,
    hasAlbum: false,
    staffItem: "Vodenje snemanja in tehnik na mestu",
    presets: [{ description: "Personalizirane animacije za 360° Booth", amount: 59 }],
    packages: booth360Packages,
  },
  combo: {
    label: "Photo Booth + 360° Booth",
    subtitle: "Najem Photo Bootha in 360° Bootha",
    extraHourPrice: photoExtraHourPrice + booth360ExtraHourPrice,
    // One QR gallery collects photos and 360° videos, so it is priced as the 360° one.
    qrGalleryPrice,
    hasAlbum: true,
    staffItem: "Vodenje fotografiranja in snemanja ter tehnika na mestu",
    presets: [
      { description: "Tematski napisi in rekviziti", amount: 20 },
      { description: "Personalizirane animacije za 360° Booth", amount: 59 },
    ],
    packages: { "2": comboPackage("2", 438), "3": comboPackage("3", 558), "4": comboPackage("4", 678) },
  },
};

/** Booth package prices go up for events from 2027 on; extra hours, QR gallery and tables are the same in both years. */
export const packagePriceIncrease = { fromYear: 2027, amount: 20 };

export function packageSurcharge(eventDate?: string | null) {
  const year = Number(toDateKey(eventDate)?.slice(0, 4));
  return year >= packagePriceIncrease.fromYear ? packagePriceIncrease.amount : 0;
}

/** Combo packages hold two booths, so each booth adds its own surcharge. */
function withSurcharge(pkg: ServicePackage, surcharge: number): ServicePackage {
  return { ...pkg, price: pkg.price + surcharge * (pkg.parts?.length ?? 1) };
}

/** The booth price list that applies on the event's date. */
export function servicesForDate(eventDate?: string | null): Record<BoothService, ServiceConfig> {
  const surcharge = packageSurcharge(eventDate);
  if (!surcharge) return services;
  return Object.fromEntries(Object.entries(services).map(([key, config]) => [key, {
    ...config,
    packages: Object.fromEntries(
      Object.entries(config.packages).map(([hours, pkg]) => [hours, withSurcharge(pkg, surcharge)]),
    ) as Record<PackageHours, ServicePackage>,
  }])) as Record<BoothService, ServiceConfig>;
}

export type TableclothColor = "" | "white" | "black" | "mixed";

export const tableclothLabels: Record<Exclude<TableclothColor, "">, string> = {
  white: "beli prti",
  black: "črni prti",
  mixed: "kombinacija belih in črnih prtov",
};

export const tableRental = {
  label: "Stoječe barske mize",
  subtitle: "Najem stoječih barskih miz",
  name: "Najem stoječih barskih miz",
  unitPrice: standingTable.price,
  maxTables: standingTable.quantity?.max ?? 17,
  pickupBelow: standingTable.pickupBelowQuantity ?? 0,
  included: [
    "najem stoječe barske mize za en dan",
    "bel ali črn prt po izbiri, ki je že vključen v ceno",
    "možnost kombiniranja belih in črnih prtov",
  ],
};

export type PhotographerPackageKey = "2" | "4" | "day";

export type PhotographerPackage = { name: string; shortName: string; price: number; included: string[] };

const photographerKeys: Record<(typeof photographerPackages)[number]["hours"], PhotographerPackageKey> = {
  "2": "2",
  "4": "4",
  [PHOTOGRAPHER_FULL_DAY]: "day",
};

/** Event photography. Prices come from the /fotografiranje-dogodkov content, so the page and offers always match. */
export const photographerOffer = {
  label: "Fotografiranje dogodka",
  subtitle: "Fotografiranje dogodka z urejanjem fotografij",
  extraHourPrice: photographerExtraHourPrice,
  qrLivePrice: photographerQrLivePrice,
  qrLiveItem: "Fotografije takoj prek QR kode (gostje jih vidijo že med dogodkom)",
  packages: Object.fromEntries(photographerPackages.map((pkg) => {
    const key = photographerKeys[pkg.hours];
    return [key, {
      name: key === "day" ? "Fotografiranje dogodka – cel dan" : `Fotografiranje dogodka (${pkg.name})`,
      shortName: key === "day" ? "Cel dan" : pkg.name,
      price: pkg.price,
      included: [
        key === "day"
          ? "celodnevno fotografiranje dogodka"
          : `fotografiranje dogodka v trajanju ${pkg.name} (možnost podaljšanja za ${photographerExtraHourPrice} € na dodatno uro)`,
        "urejanje fotografij, vključeno v ceno",
        "urejene fotografije z rojstnih dni, poslovnih in športnih dogodkov še isti dan, s porok v 5–8 dneh",
      ],
    }];
  })) as Record<PhotographerPackageKey, PhotographerPackage>,
};

export const photographerPackageKeys = ["2", "4", "day"] as const satisfies readonly PhotographerPackageKey[];

/** The photographer package an inquiry asked for ("2", "4" or "Cel dan" in the form). */
export function photographerPackageFromHours(hours = ""): PhotographerPackageKey {
  return photographerKeys[hours as keyof typeof photographerKeys] ?? (Number(hours) >= 4 ? "4" : "2");
}

export function isBoothService(service: OfferService): service is BoothService {
  return service === "photo" || service === "360" || service === "combo";
}

/** Label of any offer service, e.g. for the note that the offer is for another service than the inquiry. */
export function offerServiceLabel(service: OfferService) {
  if (service === "tables") return tableRental.label;
  if (service === "photographer") return photographerOffer.label;
  return services[service].label;
}

export function serviceForInquiry(data: { type: string; equipmentSummary?: string }): OfferService | null {
  if (data.type === "photographer") return "photographer";
  if (data.type === "basic") return "photo";
  if (data.type === "360") return "360";
  if (data.type === "both") return "combo";
  if (data.type === "equipment" && data.equipmentSummary?.includes(standingTable.name)) return "tables";
  return null;
}

/** Koledar shows booths and table rentals only; photography gets offers but stays out of it. */
export function showsInCalendar(data: { type: string; equipmentSummary?: string }) {
  // Vintage and retro rentals have no automatic offer template, but still need a calendar entry.
  if (["vintage", "retroPhoto", "retroVideo"].includes(data.type)) return true;
  const service = serviceForInquiry(data);
  return service !== null && service !== "photographer";
}

export type EventService = BoothService | "photographer";

/** Booths and photography are offered for an event, so an inquiry for one may get an offer for another. */
export function isEventService(service: OfferService): service is EventService {
  return isBoothService(service) || service === "photographer";
}

/**
 * The service an offer is made for. A booth or photography inquiry may be offered any booth or photography
 * (the client can ask for the 360° Booth or a photographer after an offer for the Photo Booth); table
 * rentals keep their own service.
 */
export function offerServiceFor(inquiryService: OfferService | null, requested: OfferService): OfferService | null {
  if (!inquiryService) return null;
  return isEventService(inquiryService) && isEventService(requested) ? requested : inquiryService;
}

/** Reads "Stoječa barska miza: 6, Črn prt" from the inquiry's equipment summary. */
export function tableSelectionFromInquiry(equipmentSummary = "") {
  const line = equipmentSummary.split("\n").find((entry) => entry.startsWith(`${standingTable.name}:`)) ?? "";
  const count = Number(line.match(/:\s*(\d+)/)?.[1]) || 1;
  const color: TableclothColor = /bel/i.test(line) && /črn/i.test(line) ? "mixed" : /bel/i.test(line) ? "white" : /črn/i.test(line) ? "black" : "";
  return { count, color };
}
