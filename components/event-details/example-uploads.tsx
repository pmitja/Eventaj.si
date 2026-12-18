"use client";

import { FileText, ImagePlus, Loader2, X } from "lucide-react";
import { useState, type DragEvent } from "react";
import type { EventDetailFile } from "@/lib/db/event-detail-files";
import { cn } from "@/lib/utils";
import { removeEventDetailFile, uploadEventDetailFile } from "./actions";
import { FieldError, Hint, Label } from "./form-parts";

const MAX_FILES = 10;
const MAX_BYTES = 4 * 1024 * 1024;
// Photos above this are shrunk in the browser first: a phone photo is often 5–10 MB, a frame needs far less.
const SHRINK_ABOVE = 1.5 * 1024 * 1024;
const MAX_EDGE = 2400;
const STORED_AS_IS = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "application/pdf",
];

type Pending = { key: string; name: string };

function encode(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, type, quality),
  );
}

// Returns the file ready to upload, or null if the browser cannot read it as an image.
async function prepare(file: File): Promise<File | null> {
  if (
    STORED_AS_IS.includes(file.type) &&
    (file.size <= SHRINK_ABOVE ||
      file.type === "application/pdf" ||
      file.type === "image/gif")
  ) {
    return file;
  }
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return STORED_AS_IS.includes(file.type) ? file : null;
  }
  // PNG and WebP frames may be transparent: keep that with WebP where the browser can write it.
  const keepAlpha = file.type === "image/png" || file.type === "image/webp";
  const canvas = document.createElement("canvas");
  let blob: Blob | null = null;
  // A very detailed image can still be over the limit at full size: step down until it fits.
  for (const [edge, quality] of [
    [MAX_EDGE, 0.86],
    [1800, 0.8],
    [1200, 0.75],
  ] as const) {
    const scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas
      .getContext("2d")
      ?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    blob = keepAlpha ? await encode(canvas, "image/webp", quality) : null;
    if (!blob || blob.type !== "image/webp")
      blob = await encode(canvas, "image/jpeg", quality);
    if (!blob || blob.size <= MAX_BYTES) break;
  }
  bitmap.close();
  if (!blob) return null;
  const base = file.name.replace(/\.[^.]+$/, "") || "primer";
  return new File(
    [blob],
    `${base}.${blob.type === "image/webp" ? "webp" : "jpg"}`,
    { type: blob.type },
  );
}

export function ExampleUploads({
  token,
  initialFiles,
}: {
  token: string;
  initialFiles: EventDetailFile[];
}) {
  const [files, setFiles] = useState(initialFiles);
  const [pending, setPending] = useState<Pending[]>([]);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const full = files.length + pending.length >= MAX_FILES;

  async function add(list: FileList | null) {
    if (!list?.length) return;
    setError("");
    const room = MAX_FILES - files.length - pending.length;
    const picked = Array.from(list).slice(0, Math.max(0, room));
    const errors: string[] = [];
    if (list.length > picked.length)
      errors.push(`Naložite lahko največ ${MAX_FILES} datotek.`);

    const queue = picked.map((file, index) => ({
      file,
      key: `${Date.now()}-${index}`,
      name: file.name,
    }));
    setPending((current) => [
      ...current,
      ...queue.map(({ key, name }) => ({ key, name })),
    ]);

    // One at a time: each request stays small and the thumbnails appear in the order they were picked.
    for (const { file, key } of queue) {
      const ready = await prepare(file);
      if (!ready)
        errors.push(
          `${file.name}: naložite lahko fotografije (JPG, PNG, WEBP) ali PDF.`,
        );
      else if (ready.size > MAX_BYTES)
        errors.push(`${file.name} je prevelika (največ 4 MB).`);
      else {
        const formData = new FormData();
        formData.append("file", ready);
        try {
          const result = await uploadEventDetailFile(token, formData);
          if (result.ok) setFiles((current) => [...current, result.file]);
          else errors.push(result.error);
        } catch {
          errors.push(`${file.name} ni bilo mogoče naložiti. Poskusite znova.`);
        }
      }
      setPending((current) => current.filter((item) => item.key !== key));
    }
    setError(errors.join(" "));
  }

  async function remove(file: EventDetailFile) {
    setFiles((current) => current.filter((item) => item.id !== file.id));
    const result = await removeEventDetailFile(token, file.id);
    if (!result.ok) {
      setFiles((current) => [...current, file].sort((a, b) => a.id - b.id));
      setError(result.error);
    }
  }

  function drop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    if (!full) add(event.dataTransfer.files);
  }

  return (
    <div>
      <Label htmlFor="examples">Primeri fotografij ali okvirjev</Label>
      {(files.length > 0 || pending.length > 0) && (
        <ul className="m-0 mb-3 grid list-none grid-cols-3 gap-2 p-0 sm:grid-cols-5">
          {files.map((file) => {
            const url = `/podatki/${token}/primeri/${file.id}`;
            return (
              <li
                key={file.id}
                className="group relative aspect-square overflow-hidden rounded-[14px] border border-[var(--ev-rule)] bg-[var(--ev-porcelain)]"
              >
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block h-full w-full"
                  title={file.name}
                >
                  {file.contentType.startsWith("image/") ? (
                    // eslint-disable-next-line @next/next/no-img-element -- private, token-gated file
                    <img
                      src={url}
                      alt={file.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="flex h-full flex-col items-center justify-center gap-1.5 p-2 text-center text-xs">
                      <FileText className="size-6 opacity-60" />
                      <span className="line-clamp-2 [overflow-wrap:anywhere]">
                        {file.name}
                      </span>
                    </span>
                  )}
                </a>
                <button
                  type="button"
                  onClick={() => remove(file)}
                  aria-label={`Odstrani ${file.name}`}
                  className="absolute right-1.5 top-1.5 flex size-8 items-center justify-center rounded-full bg-[var(--ev-night)] text-[var(--ev-porcelain)] transition-colors hover:bg-[var(--ev-wine)]"
                >
                  <X className="size-3.5" />
                </button>
              </li>
            );
          })}
          {pending.map((item) => (
            <li
              key={item.key}
              className="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-[14px] border border-dashed border-[var(--ev-rule)] p-2 text-center text-xs text-[var(--ev-stone)]"
            >
              <Loader2 className="size-5 animate-spin" />
              <span className="line-clamp-2 [overflow-wrap:anywhere]">
                {item.name}
              </span>
            </li>
          ))}
        </ul>
      )}

      {!full && (
        <label
          htmlFor="examples"
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={drop}
          className={cn(
            "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[16px] border border-dashed px-4 py-8 text-center transition-colors",
            dragging
              ? "border-[var(--ev-wine)] bg-[var(--ev-porcelain)]"
              : "border-[rgba(53,26,43,0.3)] bg-[var(--ev-white)] hover:border-[var(--ev-night)] hover:bg-[var(--ev-porcelain)]",
          )}
        >
          <span className="ev-icon mb-1">
            <ImagePlus
              aria-hidden="true"
              className="size-5"
              strokeWidth={1.75}
            />
          </span>
          <span className="text-[15px] font-semibold">
            Dodajte fotografije ali PDF
          </span>
          <span className="text-[13px] text-[var(--ev-stone)]">
            Kliknite ali povlecite sem · največ {MAX_FILES} datotek
          </span>
        </label>
      )}
      <input
        id="examples"
        type="file"
        multiple
        accept="image/*,application/pdf"
        className="sr-only"
        onChange={(event) => {
          add(event.target.files);
          event.target.value = "";
        }}
      />
      <FieldError message={error} />
      <Hint>
        Če imate primer okvirja ali fotografijo, ki vam je všeč, jo naložite
        tukaj. Dodate lahko tudi vabilo, da si lažje predstavljamo stil dogodka.
        Datoteke se shranijo takoj, en mesec po dogodku pa jih izbrišemo.
      </Hint>
    </div>
  );
}
