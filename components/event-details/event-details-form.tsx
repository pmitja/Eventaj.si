"use client";

import { ArrowRight, Check } from "lucide-react";
import { FormEvent, useState, useTransition } from "react";
import type { EventDetailFile } from "@/lib/db/event-detail-files";
import {
  eventDetailsSchema,
  type EventDetailsDraft,
} from "@/lib/event-details/schema";
import { submitEventDetails } from "./actions";
import {
  AlbumSection,
  BasicsSection,
  FrameSection,
  Video360Section,
} from "./event-details-sections";
import { ExampleUploads } from "./example-uploads";

type Errors = Partial<Record<keyof EventDetailsDraft, string>>;

type Props = {
  token: string;
  initialData: EventDetailsDraft;
  files: EventDetailFile[];
  alreadySubmitted: boolean;
  combo: boolean;
};

export function EventDetailsForm({
  token,
  initialData,
  files,
  alreadySubmitted,
  combo,
}: Props) {
  const [data, setData] = useState(initialData);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [done, setDone] = useState(false);
  const [submitted, setSubmitted] = useState(alreadySubmitted);
  const [pending, startTransition] = useTransition();

  function update<K extends keyof EventDetailsDraft>(
    key: K,
    value: EventDetailsDraft[K],
  ) {
    setData((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = eventDetailsSchema.safeParse(data);
    if (!parsed.success) {
      const next: Errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof EventDetailsDraft;
        next[key] ??= issue.message;
      }
      setErrors(next);
      setFormError("Dopolnite označena polja.");
      requestAnimationFrame(() =>
        document
          .querySelector("[data-field-error]")
          ?.scrollIntoView({ block: "center", behavior: "smooth" }),
      );
      return;
    }
    setFormError("");
    startTransition(async () => {
      const result = await submitEventDetails(token, parsed.data);
      if (!result.ok) setFormError(result.error);
      else {
        setDone(true);
        setSubmitted(true);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  }

  if (done) {
    return (
      <div className="rounded-[20px] border border-[var(--ev-rule)] bg-[var(--ev-white)] px-6 py-16 text-center md:py-20">
        <span className="ev-icon mx-auto mb-6">
          <Check aria-hidden="true" className="size-6" strokeWidth={1.75} />
        </span>
        <h2 className="ev-display text-[clamp(34px,4vw,52px)]">
          Podatke smo <em>prejeli</em>.
        </h2>
        <p className="mx-auto mt-5 max-w-md leading-relaxed text-[var(--ev-stone)]">
          {combo ? "Okvirja pripravimo" : "Okvir pripravimo"} po vaših željah.
          Če se kaj spremeni, lahko podatke kadarkoli popravite prek iste
          povezave.
        </p>
        <button
          type="button"
          onClick={() => setDone(false)}
          className="ev-btn ev-btn-dark mt-9"
        >
          Uredi podatke
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-4 md:gap-5">
      {submitted && (
        <p className="flex items-start gap-3 rounded-[16px] bg-[var(--ev-blush)] px-5 py-4 text-[15px] text-[var(--ev-wine-deep)]">
          <Check
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0"
            strokeWidth={2.25}
          />
          Podatke ste že oddali. Spodaj jih lahko popravite in ponovno shranite.
        </p>
      )}
      <BasicsSection
        data={data}
        errors={errors}
        update={update}
        combo={combo}
      />
      <AlbumSection data={data} errors={errors} update={update} />
      <FrameSection
        data={data}
        errors={errors}
        update={update}
        combo={combo}
        uploads={<ExampleUploads token={token} initialFiles={files} />}
      />
      {combo && <Video360Section data={data} errors={errors} update={update} />}

      <div className="ev-dark mt-2 flex flex-col items-stretch gap-4 rounded-[20px] p-5 sm:flex-row sm:items-center sm:justify-between md:p-7">
        <p className="text-[15px] text-[var(--ev-mist)]" role="status">
          {formError ? (
            <span className="font-semibold text-[var(--ev-champagne)]">
              {formError}
            </span>
          ) : (
            "Podatke lahko kasneje še popravite."
          )}
        </p>
        <button
          type="submit"
          disabled={pending}
          className="ev-btn ev-btn-primary disabled:cursor-wait disabled:opacity-60"
        >
          {pending
            ? "Pošiljanje ..."
            : submitted
              ? "Shrani spremembe"
              : "Pošlji podatke"}
          {!pending && (
            <ArrowRight
              aria-hidden="true"
              className="size-4"
              strokeWidth={1.75}
            />
          )}
        </button>
      </div>
    </form>
  );
}
