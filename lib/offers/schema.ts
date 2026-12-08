import { z } from "zod";
import { tableRental } from "./services";

export const offerOptionsSchema = z.object({
  service: z.enum(["photo", "360", "combo", "tables", "photographer"]),
  hours: z.enum(["2", "3", "4"]),
  // Event photography only: its packages are 2 h, 4 h or a full day, so they do not fit `hours`.
  photoPackage: z.enum(["2", "4", "day"]).default("2"),
  photoComparePackage: z.enum(["", "2", "4", "day"]).default(""),
  // Picks the price list: booth packages cost more from 2027 on. The server sets it from the inquiry.
  eventDate: z.string().max(40).default(""),
  extraHours: z.number().int().min(0).max(12),
  // Booths and photography: the package, extra hours and transport are charged for each day.
  days: z.number().int().min(1).max(7).default(1),
  // Booths only: a second package priced side by side so the client can compare.
  compareHours: z.enum(["", "2", "3", "4"]).default(""),
  // Off everything except transport.
  discountPercent: z.number().min(0).max(50).default(0),
  albumSize: z.enum(["", "small", "large"]),
  albumColor: z.enum(["", "black", "white"]),
  // For event photography: photos for the guests right away through a QR code.
  qrGallery: z.boolean(),
  qrGalleryPromo: z.boolean().default(false),
  // Standing bar tables only.
  tableCount: z.number().int().min(1).max(tableRental.maxTables).default(1),
  tableclothColor: z.enum(["", "white", "black", "mixed"]).default(""),
  pickup: z.boolean().default(false),
  customItems: z
    .array(z.object({ description: z.string().trim().min(1).max(200), amount: z.number().min(-100000).max(100000) }))
    .max(20),
  // Manual edits of computed lines, keyed by `${variantIndex}:${itemKey}`.
  itemOverrides: z
    .record(
      z.string().max(40),
      z.object({
        description: z.string().max(200).optional(),
        amount: z.number().min(-100000).max(100000).nullable().optional(),
        removed: z.boolean().optional(),
      }),
    )
    .default({}),
  locationUnknown: z.boolean(),
  distanceKm: z.number().min(0).max(2000).nullable(),
  pricePerKm: z.number().min(0).max(10),
  validityDays: z.number().int().min(1).max(90),
  instructions: z.string().max(4000),
});

export type OfferOptions = z.infer<typeof offerOptionsSchema>;

export const offerContentSchema = z.object({
  narocnik: z.object({
    naziv: z.string(),
    naslov: z.string(),
    posta: z.string(),
  }),
  dogodek: z.object({
    naziv: z.string(),
    datum: z.string(),
    cas: z.string(),
    lokacija: z.string(),
    kraj: z.string(),
  }),
  tema: z.string(),
  nagovor: z.string(),
  uvod: z.string(),
  razpolozljivost: z.string(),
  opis_storitve: z.array(z.string()),
  // Combo only: opis_storitve covers the Photo Booth, this the 360° Booth.
  opis_storitve_360: z.array(z.string()),
  tematska_prilagoditev: z.array(z.string()),
  tehnicni_pogoji: z.array(z.string()),
  placilni_pogoji: z.array(z.string()),
  poziv_naslov: z.string(),
  poziv: z.string(),
  zakljucek: z.string(),
  spremno_besedilo_emaila: z.string(),
  opombe_za_pregled: z.array(z.string()),
});

export type OfferContent = z.infer<typeof offerContentSchema>;
