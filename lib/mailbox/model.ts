export const folders = {
  inbox: "Prejeto",
  sent: "Poslano",
  drafts: "Osnutki",
  archive: "Arhiv",
  junk: "Vsiljena pošta",
  trash: "Koš",
};
export type Folder = keyof typeof folders;
export const address = "info@eventaj.si";
export const pageSize = 30;
export const maxUpload = 4_000_000;
export const signature = "Lep pozdrav,\n{name} · Eventaj.si\n+386 31 285 143 · www.eventaj.si";

export type Ref = { folder: Folder; validity: string; uid: number };
export function validRef(ref: Ref) {
  return ref && Object.hasOwn(folders, ref.folder) && /^\d+$/.test(ref.validity) && Number.isSafeInteger(ref.uid) && ref.uid > 0;
}
export function parseRef(value: string): Ref {
  const [folder, validity, uid, extra] = value.split(":");
  const ref = { folder: folder as Folder, validity, uid: Number(uid) };
  if (extra !== undefined || !validRef(ref)) throw new Error("Neveljavno sporočilo.");
  return ref;
}
export const refKey = (ref: Ref) => [ref.folder, ref.validity, ref.uid].join(":");
export const outgoing = (folder: Folder) => folder === "sent" || folder === "drafts";
export function identifiers(subject: string) {
  return {
    id: Number(subject.match(/\[P-(\d{1,9})\]/i)?.[1]) || null,
    number: subject.match(/\bponudba\s+(?:št\.?\s*|#)?(\d{4}-\d+)\b/i)?.[1] ?? null,
  };
}
export function safeFile(name: string | null | undefined, index: number) {
  return (
    name
      ?.replace(/[\x00-\x1f\x7f/\\:"<>|?*\u202a-\u202e\u2066-\u2069]/g, "_")
      .trim()
      .slice(0, 160) || "priloga-" + (index + 1)
  );
}
export function replySubject(subject: string) {
  return /^(re|odg):/i.test(subject) ? subject : "Re: " + subject;
}
