import { Check } from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";
import { backdrops } from "@/content/eventaj/backgrounds";
import {
  albumOptions,
  albumPriceLabel,
  durations,
  eventTypes,
  type EventDetailsDraft,
} from "@/lib/event-details/schema";
import { cn } from "@/lib/utils";
import { Choices, FieldError, Group, Hint, Label, Section } from "./form-parts";

type Props = {
  data: EventDetailsDraft;
  errors: Partial<Record<keyof EventDetailsDraft, string>>;
  update: <K extends keyof EventDetailsDraft>(
    key: K,
    value: EventDetailsDraft[K],
  ) => void;
  // Photo Booth + 360° Booth: the texts name both booths and the 360° video gets its own section.
  combo?: boolean;
};

const durationLabels: Record<(typeof durations)[number], string> = {
  "2": "2 uri",
  "3": "3 ure",
  "4": "4 ure",
};

export function BasicsSection({ data, errors, update, combo }: Props) {
  return (
    <Section step={1} title="Osnovne informacije">
      <div>
        <Label htmlFor="location">Točna lokacija</Label>
        <input
          id="location"
          className="ev-input"
          value={data.location}
          onChange={(event) => update("location", event.target.value)}
          placeholder="Naslov ali ime prostora, kraj"
          autoComplete="street-address"
          aria-invalid={Boolean(errors.location)}
        />
        <FieldError message={errors.location} />
      </div>

      <Group label="Vrsta dogodka">
        <Choices
          label="Vrsta dogodka"
          columns="grid-cols-2 md:grid-cols-4"
          items={eventTypes.map((type) => ({ value: type, label: type }))}
          value={data.eventType}
          onChange={(value) => update("eventType", value)}
        />
        {data.eventType === "Drugo" && (
          <input
            className="ev-input mt-3"
            value={data.eventTypeOther}
            onChange={(event) => update("eventTypeOther", event.target.value)}
            placeholder="Kakšen dogodek je?"
            aria-label="Vrsta dogodka, drugo"
            aria-invalid={Boolean(errors.eventTypeOther)}
          />
        )}
        <FieldError message={errors.eventType ?? errors.eventTypeOther} />
      </Group>

      <div className="grid gap-8 md:grid-cols-2 md:gap-5">
        <div>
          <Label htmlFor="startTime">
            {combo ? "Pričetek najema" : "Pričetek najema photo booth-a"}
          </Label>
          <input
            id="startTime"
            type="time"
            className="ev-input"
            value={data.startTime}
            onChange={(event) => update("startTime", event.target.value)}
            aria-invalid={Boolean(errors.startTime)}
          />
          <FieldError message={errors.startTime} />
        </div>
        <Group label="Trajanje najema">
          <Choices
            label="Trajanje najema"
            columns="grid-cols-3"
            items={durations.map((hours) => ({
              value: hours,
              label: durationLabels[hours],
            }))}
            value={data.hours}
            onChange={(hours) => update("hours", hours)}
          />
          <FieldError message={errors.hours} />
        </Group>
      </div>

      <div>
        <div className="grid gap-8 md:grid-cols-2 md:gap-5">
          <div>
            <Label htmlFor="contactName">Kontaktna oseba na dogodku</Label>
            <input
              id="contactName"
              className="ev-input"
              value={data.contactName}
              onChange={(event) => update("contactName", event.target.value)}
              placeholder="Ime in priimek"
              autoComplete="name"
              aria-invalid={Boolean(errors.contactName)}
            />
            <FieldError message={errors.contactName} />
          </div>
          <div>
            <Label htmlFor="contactPhone">Telefonska številka</Label>
            <input
              id="contactPhone"
              type="tel"
              inputMode="tel"
              className="ev-input"
              value={data.contactPhone}
              onChange={(event) => update("contactPhone", event.target.value)}
              placeholder="npr. 041 123 456"
              autoComplete="tel"
              aria-invalid={Boolean(errors.contactPhone)}
            />
            <FieldError message={errors.contactPhone} />
          </div>
        </div>
        <Hint>Na to številko vas pokličemo, ko prispemo na dogodek.</Hint>
      </div>
    </Section>
  );
}

export function AlbumSection({ data, errors, update }: Props) {
  return (
    <Section step={2} title="Album">
      <Group label="Želite album?">
        <Choices
          label="Želite album?"
          columns="grid-cols-2"
          items={[
            { value: "yes", label: "Da" },
            { value: "no", label: "Ne" },
          ]}
          value={data.album}
          onChange={(value) => update("album", value)}
        />
      </Group>

      {data.album === "yes" && (
        <Group label="Izberite album">
          <div
            className="grid gap-2 sm:grid-cols-2"
            role="radiogroup"
            aria-label="Izberite album"
          >
            {albumOptions.map((option) => {
              const selected =
                data.albumSize === option.size &&
                data.albumColor === option.color;
              return (
                <button
                  key={option.label}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => {
                    update("albumSize", option.size);
                    update("albumColor", option.color);
                  }}
                  className={cn(
                    "flex items-center justify-between gap-4 rounded-[16px] border px-5 py-4 text-left transition-colors",
                    selected
                      ? "border-[var(--ev-night)] bg-[var(--ev-night)] text-[var(--ev-porcelain)]"
                      : "border-[var(--ev-rule)] bg-[var(--ev-white)] hover:border-[var(--ev-night)]",
                  )}
                >
                  <span>
                    <span className="block text-[15px] font-semibold">
                      {option.label}
                    </span>
                    <span className="mt-0.5 block text-[13px] opacity-75">
                      {option.photos}
                    </span>
                  </span>
                  <span
                    className={cn(
                      "ev-tabular whitespace-pre-line text-right text-[13px] font-semibold",
                      selected
                        ? "text-[var(--ev-champagne)]"
                        : "text-[var(--ev-wine)]",
                    )}
                  >
                    {albumPriceLabel(data.hours, option.size)}
                  </span>
                </button>
              );
            })}
          </div>
          <FieldError message={errors.albumSize} />
        </Group>
      )}

      <ul className="m-0 grid list-none gap-1.5 rounded-[14px] bg-[var(--ev-porcelain)] p-4 text-[14px] leading-relaxed text-[var(--ev-stone)] md:p-5">
        <li>
          Mali album (40 fotografij): pri 2-urnem najemu doplačilo 20 €, pri 3-
          ali 4-urnem najemu je v ceni.
        </li>
        <li>
          Veliki album (80 fotografij): pri 2-urnem najemu doplačilo 30 €, pri
          3- ali 4-urnem najemu doplačilo 15 €.
        </li>
      </ul>
    </Section>
  );
}

// Each backdrop is a photo tile; the chosen one is saved by its title. Pressing it again clears the choice.
function BackdropPicker({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  const earlier =
    value && !backdrops.some((backdrop) => backdrop.title === value)
      ? value
      : "";
  return (
    <Group label="Izbrano ozadje">
      <div
        role="radiogroup"
        aria-label="Izbrano ozadje"
        className="grid grid-cols-3 gap-2.5 md:grid-cols-5"
      >
        {backdrops.map((backdrop) => {
          const selected = value === backdrop.title;
          return (
            <button
              key={backdrop.title}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(selected ? "" : backdrop.title)}
              className={cn(
                "group flex flex-col overflow-hidden rounded-[14px] border bg-[var(--ev-white)] text-left transition-[border-color,box-shadow] duration-200",
                selected
                  ? "border-[var(--ev-wine)] shadow-[0_0_0_2px_var(--ev-wine)]"
                  : "border-[var(--ev-rule)] hover:border-[var(--ev-night)]",
              )}
            >
              <span className="ev-photo relative block aspect-square w-full">
                <Image
                  src={backdrop.image}
                  alt=""
                  fill
                  sizes="(min-width: 768px) 160px, 30vw"
                  className="object-cover"
                />
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute right-1.5 top-1.5 flex size-7 items-center justify-center rounded-full transition-all duration-200",
                    selected
                      ? "scale-100 bg-[var(--ev-wine)] text-[var(--ev-white)] opacity-100"
                      : "scale-75 bg-[var(--ev-white)] text-[var(--ev-night)] opacity-0",
                  )}
                >
                  <Check className="size-3.5" strokeWidth={2.5} />
                </span>
              </span>
              <span className="flex min-h-[44px] items-center px-2.5 py-2 text-[13px] font-semibold leading-tight">
                {backdrop.title.replace(" ozadje", "")}
              </span>
            </button>
          );
        })}
      </div>
      {earlier && (
        <Hint>
          Prej ste vpisali: {earlier}. Izberite ozadje zgoraj ali pustite tako.
        </Hint>
      )}
      <FieldError message={error} />
    </Group>
  );
}

export function FrameSection({
  data,
  errors,
  update,
  combo,
  uploads,
}: Props & { uploads: ReactNode }) {
  return (
    <Section
      step={3}
      title={combo ? "Okvir za fotografije (Photo Booth)" : "Priprava okvirja"}
    >
      <div>
        <Label htmlFor="frameIdea">Ideja za okvir</Label>
        <textarea
          id="frameIdea"
          rows={4}
          className="ev-input resize-y"
          value={data.frameIdea}
          onChange={(event) => update("frameIdea", event.target.value)}
          placeholder="Napisi, tematika, barve ..."
          aria-invalid={Boolean(errors.frameIdea)}
        />
        <FieldError message={errors.frameIdea} />
        <a
          href="https://drive.google.com/drive/folders/1DSFlzAzcT8Xqqahe4JBPvsG-syFdrC0B"
          target="_blank"
          rel="noopener noreferrer"
          className="ev-link mt-4 text-[var(--ev-wine)]"
        >
          Ideje za okvirje →
        </a>
      </div>
      <BackdropPicker
        value={data.background}
        onChange={(value) => update("background", value)}
        error={errors.background}
      />
      {uploads}
    </Section>
  );
}

// Combo only: the 360° videos get their own digital frame, separate from the photo frame, and a song.
export function Video360Section({ data, errors, update }: Props) {
  return (
    <Section step={4} title="Okvir in glasba za 360° video">
      <div>
        <Label htmlFor="frame360Idea">Ideja za okvir 360° videa</Label>
        <textarea
          id="frame360Idea"
          rows={4}
          className="ev-input resize-y"
          value={data.frame360Idea}
          onChange={(event) => update("frame360Idea", event.target.value)}
          placeholder="Napisi, imena, datum, barve ..."
          aria-invalid={Boolean(errors.frame360Idea)}
        />
        <FieldError message={errors.frame360Idea} />
      </div>
      <div>
        <Label htmlFor="music">Glasba za videe</Label>
        <input
          id="music"
          className="ev-input"
          value={data.music}
          onChange={(event) => update("music", event.target.value)}
          placeholder="Izvajalec in naslov pesmi ali zvrst glasbe"
          aria-invalid={Boolean(errors.music)}
        />
        <FieldError message={errors.music} />
        <Hint>
          360° video ima svoj digitalni okvir, ločen od okvirja za fotografije.
          Če želite enak stil kot na fotografijah, to le napišite.
        </Hint>
      </div>
    </Section>
  );
}
