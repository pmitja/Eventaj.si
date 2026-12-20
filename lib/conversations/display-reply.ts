// Presentation only. Keep the original body for the mailbox and booking checks.
const attachmentNotice = "[Priloga je v nabiralniku info@eventaj.si.]";

export function displayReply(body: string) {
  const text = body.replace(/\r\n?/g, "\n").trim();
  const attached = text.endsWith(attachmentNotice);
  const lines = (attached ? text.slice(0, -attachmentNotice.length) : text).split("\n");
  const visible: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (/^-{2,}\s*(?:original message|izvirno sporočilo|forwarded message|posredovano sporočilo)/i.test(line)) break;
    if (/^(?:from|od):/i.test(line) && /^(?:sent|poslano|date|datum):/im.test(lines.slice(i + 1, i + 4).join("\n"))) break;
    // Keep inline answers between quoted paragraphs, including bottom-posted replies.
    if (/^>/.test(line) || /^\[image:\s*Eventaj\.si.*\]$/i.test(line) || /^svg$/i.test(line)) continue;
    if (/^on\s|\bje oseba\b|<[^>]+@[^>]+>/i.test(line)) {
      const end = lines.slice(i, i + 3).findIndex((part) => /(?:wrote|napisal[oa]?|zapisal[oa]?)\s*:\s*$/i.test(part));
      if (end >= 0) {
        i += end;
        continue;
      }
    }
    visible.push(lines[i]);
  }
  const answer = visible
    .join("\n")
    .replace(/\n(?:[ \t]*\n)+/g, "\n\n")
    .trim();
  return (
    [answer, attached && attachmentNotice].filter(Boolean).join("\n\n") || "Sporočilo brez besedila. Preveri nabiralnik."
  );
}
