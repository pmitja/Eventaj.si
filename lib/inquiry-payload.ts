import { z } from "zod";

// What /api/send accepts from the public inquiry forms. The forms validate in the browser too; this is
// the check that counts, since anyone can POST here. Lengths are generous for real inquiries and short
// enough that the automatic e-mail cannot carry a spam letter.
const text = (max: number) => z.string().trim().max(max);
const optional = (max: number) => text(max).nullish();

export const inquiryFormSchema = z.object({
  name: text(120).min(1),
  email: z.string().trim().max(200).pipe(z.email()),
  phone: optional(60),
  // An ISO string from JSON (a Date in the browser).
  date: text(40).refine((value) => !Number.isNaN(Date.parse(value))),
  location: optional(300),
  hours: optional(40),
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
  message: optional(4000),
  type: z.enum(["360", "basic", "both", "equipment", "photographer", "vintage", "retroPhoto", "retroVideo"]),
  eventType: optional(200),
  guests: optional(40),
  product: optional(200),
  quantity: optional(40),
  tableclothColor: optional(60),
  fulfillment: optional(200),
  equipmentSummary: optional(2000),
  qrGallery: z.boolean().nullish(),
  albumSize: z.enum(["small", "large"]).nullish(),
  albumColor: z.enum(["black", "white"]).nullish(),
});

export const inquiryRequestSchema = z.object({
  formData: inquiryFormSchema,
  totalPrice: z.number().finite().min(0).max(1_000_000).nullish(),
  // Honeypot: a field people never see. Anything in it means a bot filled the form.
  website: z.string().max(500).nullish(),
});

export type InquiryRequest = z.infer<typeof inquiryRequestSchema>;
