"use client";

import { Paperclip, Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { address, maxUpload, refKey, replySubject, signature } from "@/lib/mailbox/model";
import type { Detail } from "@/lib/mailbox/server";
import { submit } from "./actions";

type Props = { sender: string; enabled: boolean; original: Detail | null; close: () => void; saved: () => void };
export function Composer({ sender, enabled, original, close, saved }: Props) {
  const editing = original?.folder === "drafts";
  const [key] = useState(() => crypto.randomUUID());
  const [dirty, setDirty] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [kept, setKept] = useState(editing ? original.files.map((_, i) => i) : []);
  const size = files.reduce((s, f) => s + f.size, 0) + kept.reduce((s, i) => s + (original?.files[i].size ?? 0), 0);
  const sig = signature.replace("{name}", sender);
  const [body, setBody] = useState(editing ? original.text : "");
  const [signed, setSigned] = useState(!editing);
  async function save(form: HTMLFormElement, mode: string) {
    if (pending) return;
    const data = new FormData(form);
    if (signed) data.set("text", body.trimEnd() + "\n\n" + sig);
    if (mode === "send" && !body.trim()) return setError("Napiši sporočilo.");
    if (mode === "send" && !form.reportValidity()) return;
    if (size > maxUpload) return setError("Priloge lahko skupaj obsegajo do 4 MB.");
    if (mode === "send" && !window.confirm("Pošljem sporočilo na " + data.get("to") + "?")) return;
    data.set("key", key);
    data.set("mode", mode);
    if (original) {
      data.set("ref", refKey(original));
      data.set("revision", String(original.link?.revision ?? ""));
    }
    setPending(true);
    setError("");
    try {
      const result = await submit(data);
      if (!result.ok) return setError(result.error);
      toast.success(mode === "send" ? "Sporočilo poslano" : "Osnutek shranjen");
      if (result.data) toast.warning(result.data, { duration: 12000 });
      saved();
    } catch {
      setError("Shranjevanja ni mogoče potrditi. Pred ponovnim poskusom preveri poštno mapo.");
    } finally {
      setPending(false);
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(value) => {
        if (!value && !pending && (!dirty || window.confirm("Zaprem brez shranjevanja sprememb?"))) close();
      }}
    >
      <DialogContent className="admin-root max-h-[94dvh] w-[calc(100vw-24px)] overflow-y-auto rounded-2xl border-0 bg-adm-bg p-5 text-adm-ink sm:max-w-2xl sm:p-7">
        <DialogTitle className="font-display text-[30px] font-normal">
          {editing ? "Uredi osnutek" : original ? "Odgovori" : "Novo sporočilo"}
        </DialogTitle>
        <DialogDescription className="text-sm text-adm-muted">
          Od {sender} · {address}
        </DialogDescription>
        <form className="space-y-4 text-sm" onChange={() => setDirty(true)} onSubmit={(e) => e.preventDefault()}>
          <fieldset disabled={pending} className="min-w-0 space-y-3">
            <label className="flex items-center gap-3 border-b border-adm-line py-2">
              Za
              <input
                name="to"
                type="email"
                required
                autoFocus={!original}
                defaultValue={editing ? original.to : original?.replyTo}
                className="min-w-0 flex-1 bg-transparent p-1"
                placeholder="ime@primer.si"
              />
            </label>
            <label className="flex items-center gap-3 border-b border-adm-line py-2">
              Zadeva
              <input
                name="subject"
                required
                maxLength={500}
                defaultValue={editing ? original.subject : original ? replySubject(original.subject) : ""}
                className="min-w-0 flex-1 bg-transparent p-1"
              />
            </label>
            <textarea
              name="text"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              autoFocus={!!original}
              aria-label="Sporočilo"
              maxLength={100000}
              rows={8}
              placeholder="Napiši sporočilo …"
              className="min-h-32 w-full rounded-xl border border-adm-line bg-adm-card p-4 text-[15px] leading-relaxed"
            />
            <label className="flex items-center gap-2">
              <input
                className="size-4 appearance-auto accent-adm-ink"
                type="checkbox"
                checked={signed}
                onChange={(e) => setSigned(e.target.checked)}
              />
              Dodaj podpis
            </label>
            {signed && <div className="whitespace-pre-line text-xs text-adm-muted">{sig}</div>}
            {editing &&
              original.files.map((f, i) => (
                <label key={i} className="flex items-center gap-2 break-all">
                  <input
                    name="keep"
                    value={i}
                    className="size-4 appearance-auto accent-adm-ink"
                    type="checkbox"
                    checked={kept.includes(i)}
                    onChange={(e) => setKept(e.target.checked ? [...kept, i] : kept.filter((k) => k !== i))}
                  />
                  {f.name}
                </label>
              ))}
            <label className="flex cursor-pointer flex-wrap items-center gap-2">
              <Paperclip size={16} />
              Priloge do 4 MB skupaj
              <input
                type="file"
                name="files"
                multiple
                className="max-w-full text-xs"
                onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
              />
            </label>
            {original?.link?.state && <p className="text-xs text-adm-muted">Po odgovoru se povezani pogovor nadaljuje ročno.</p>}
            {!enabled && <p>Pošiljanje v tem okolju ni omogočeno.</p>}
            {error && (
              <p role="alert" className="font-medium">
                {error}
              </p>
            )}
            <div className="flex flex-wrap justify-end gap-3">
              <button
                type="button"
                onClick={(e) => void save(e.currentTarget.form!, "draft")}
                className="rounded-full border border-adm-line px-4 py-2.5"
              >
                Shrani osnutek
              </button>
              <button
                type="button"
                disabled={!enabled}
                onClick={(e) => void save(e.currentTarget.form!, "send")}
                className="flex items-center gap-2 rounded-full bg-adm-ink px-5 py-2.5 text-adm-card disabled:opacity-50"
              >
                <Send size={16} />
                {pending ? "Počakaj …" : "Pošlji"}
              </button>
            </div>
          </fieldset>
        </form>
      </DialogContent>
    </Dialog>
  );
}
