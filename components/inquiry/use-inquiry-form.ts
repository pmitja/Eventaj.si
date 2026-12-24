"use client";

import { FormEvent, useEffect, useState } from "react";
import { useHoneypot } from "@/components/forms/honeypot";
import { getInquiryQuote } from "./inquiry-quote";
import { isRetroService, retroPhoto, retroVideo } from "@/content/eventaj/retro";
import { vintageHourOptions, vintageInquiryType } from "@/content/eventaj/vintage";
import { trackLead } from "@/lib/analytics";
import { equipmentProducts, getSelectionsFulfillmentLabel } from "@/content/eventaj/equipment";
import { photographerQrLivePrice, photographerHourOptions, photographerInquiryType } from "@/content/eventaj/photographer";
import { EquipmentSelection, InquiryData, initialInquiryData } from "./inquiry-types";

const emptyDefaults = {};
const boothHourOptions = ["2", "3", "4", "5", "6", "7", "8"];

export function useInquiryForm(
  open: boolean,
  defaults: Partial<InquiryData> = emptyDefaults,
) {
  const [changing, setChanging] = useState(false);
  const [step, setStep] = useState(1);
  const [data, setData] = useState<InquiryData>(initialInquiryData);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const honeypot = useHoneypot();
  const quote = getInquiryQuote(data);

  useEffect(() => {
    if (open) {
      const defaultProduct = equipmentProducts.find((product) => product.name === defaults.product);
      const defaultEquipment: EquipmentSelection[] = defaults.equipmentSelections
        ?? (defaultProduct
          ? [{
              productId: defaultProduct.id,
              quantity: Number(defaults.quantity) || defaultProduct.quantity?.defaultValue || 1,
              options: defaults.tableclothColor ? [{ label: defaults.tableclothColor }] : [],
            }]
          : []);
      setStep(1);
      setChanging(false);
      const nextData = { ...initialInquiryData, ...defaults, equipmentSelections: defaultEquipment };
      if (nextData.type === retroPhoto.name && !nextData.hours) nextData.hours = retroPhoto.options[0];
      if (
        nextData.type === "Photo Booth" &&
        Number(nextData.hours) >= 3 &&
        !nextData.albumSize
      ) {
        nextData.albumSize = "small";
      }
      setData(nextData);
      setSubmitted(false);
      setError("");
    }
  }, [open, defaults]);

  const update = <K extends keyof InquiryData>(key: K, value: InquiryData[K]) => {
    setData((current) => {
      const next = { ...current, [key]: value };

      if (key === "type") {
        if (value !== "Photo Booth") {
          next.albumSize = "";
          next.albumColor = "";
        } else if (Number(next.hours) >= 3 && !next.albumSize) {
          next.albumSize = "small";
        }
        if (value === "Oprema za dogodke" || value === photographerInquiryType) next.qrGallery = false;
        if (value !== photographerInquiryType) next.photographerQrLive = false;
        const allowedHours = value === photographerInquiryType ? photographerHourOptions
          : value === vintageInquiryType ? vintageHourOptions : boothHourOptions;
        if (value !== retroVideo.name) next.secondCamera = false;
        if (value === retroPhoto.name) next.hours = retroPhoto.options[0];
        else if (value === retroVideo.name || !allowedHours.includes(next.hours)) next.hours = "";
        if (isRetroService(next.type)) next.startTime = "";
      }

      if (key === "hours" && next.type === "Photo Booth") {
        const previousHours = Number(current.hours);
        const nextHours = Number(value);
        if (nextHours >= 3 && !next.albumSize) next.albumSize = "small";
        if (nextHours === 2 && previousHours >= 3 && current.albumSize === "small") {
          next.albumSize = "";
          next.albumColor = "";
        }
      }

      if (key === "albumSize" && !value) next.albumColor = "";

      return next;
    });
    setError("");
  };

  const canNext = step === 1 ? quote.ready && !changing
    : step === 2 ? Boolean(data.date && data.location.trim())
    : Boolean(data.name.trim() && data.email.trim() && data.phone.trim());

  const goTo = (target: 1 | 2) => {
    if (loading) return;
    setError("");
    setStep(target);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (loading || !canNext) return;
    if (step < 3) {
      setStep((value) => value + 1);
      return;
    }

    try {
      setLoading(true);
      const { serviceType, totalPrice, qrGallery, livePhotos, equipment } = quote;
      const hours = quote.hours;
      const equipmentSummary = equipment.items.map(({ product, quantity, details }) =>
        `${product.name}: ${quantity}${details ? `, ${details}` : ""}`
      ).join("\n");
      const fulfillment = getSelectionsFulfillmentLabel(data.equipmentSelections);
      const message = [
        data.notes,
        ...quote.selectedExtras.map((item) => `${item.label} (+${item.price} €)`),
        livePhotos ? `Želim tudi fotografije takoj prek QR kode (+${photographerQrLivePrice} €).` : "",
        data.eventType ? `Tip dogodka: ${data.eventType}` : "",
        data.type === "Oba" ? "Storitev: Photo Booth + 360° Booth po meri" : "",
      ]
        .filter(Boolean)
        .join("\n");

      const response = await fetch("/api/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          formData: {
            type: serviceType,
            hours,
            name: data.name,
            email: data.email,
            phone: data.phone,
            location: data.location,
            date: data.date,
            startTime: serviceType !== "equipment" ? data.startTime || undefined : undefined,
            message,
            eventType: data.eventType,
            qrGallery,
            albumSize: serviceType === "basic" ? data.albumSize || undefined : undefined,
            albumColor: serviceType === "basic" ? data.albumColor || undefined : undefined,
            equipmentSummary: equipmentSummary || undefined,
            fulfillment: fulfillment || undefined,
          },
          totalPrice,
          website: honeypot.website,
        }),
      });

      if (response.status === 429) {
        setError("V zadnji uri smo prejeli že več povpraševanj z istimi podatki. Poskusite kasneje ali nas pokličite.");
        return;
      }
      if (!response.ok) throw new Error("Pošiljanje ni uspelo");
      setSubmitted(true);
      trackLead({ service: serviceType, value: totalPrice || undefined });
    } catch {
      setError("Pri pošiljanju je prišlo do napake. Poskusite ponovno ali nas pokličite.");
    } finally {
      setLoading(false);
    }
  };

  return { changing, setChanging, step, data, submitted, loading, error, update, canNext, quote, goTo, submit, honeypotField: honeypot.field };
}
