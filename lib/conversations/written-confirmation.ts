export const writtenRequest = "Prosimo, da rezervacijo pisno potrdite z odgovorom na to e-pošto.";

export function withWrittenRequest(body: string, comparison = false) {
  const clean = body.trim();
  const choice = "Pri potrditvi navedite tudi izbrano število ur najema.";
  if (clean.includes(writtenRequest))
    return comparison && !clean.includes(choice) ? clean.replace(writtenRequest, writtenRequest + " " + choice) : clean;
  const signature = clean.search(
    /^(?:lep pozdrav|lep dan|s spoštovanjem|prisrčen pozdrav|lepo vas pozdravljam|mitja pak)/im,
  );
  const at = signature > 0 ? signature : clean.length;
  return [clean.slice(0, at).trim(), comparison ? writtenRequest + " " + choice : writtenRequest, clean.slice(at).trim()]
    .filter(Boolean)
    .join("\n\n");
}

export function chosenDuration(text: string, primary: string, other: string) {
  if (/(?:[234]|dve|tri|štiri)\s*(?:in|ali|\/|do|–|-)\s*(?:[234]|dve|tri|štiri)\s*(?:ur|h)/i.test(replyText(text)))
    return null;
  const durations = [
    ...replyText(text)
      .toLowerCase()
      .matchAll(/(?<![\p{L}\d.:])([234]|dve|tri|štiri)[\s-]*(?:h|ur(?:i|e|o|ni|nega|no|na)?)(?!\p{L})/gu),
  ];
  const values = new Set(durations.map((m) => ({ dve: "2", tri: "3", štiri: "4" })[m[1]] ?? m[1]));
  if (values.size !== 1) return null;
  return values.has(primary) ? primary : values.has(other) ? other : null;
}

// A standalone package choice is a reason to ask for consent, never consent itself.
export function selectionOnly(text: string, primary: string, other: string) {
  const own = replyText(text).toLowerCase().replace(/\s+/g, " ");
  const choice = own
    .replace(/^(?:pozdravljeni|zdravo|živjo)[,.! ]+/, "")
    .replace(/^(?:ok|okej|super|hvala|velja|prav)[,.! ]+/, "")
    .replace(/^(?:izberem|izbereva|izberemo|želim|želiva|želimo|vzamem|vzameva|vzamemo|odločili smo se) /, "")
    .replace(/^(?:možnost |paket )?(?:za )?/, "")
    .replace(/[,.! ]+(?:prosim|hvala|lp|lep pozdrav)[,.! ]*$/, "")
    .replace(/[.!]+$/, "");
  if (!/^(?:[234]|dve|tri|štiri)[ -]*(?:h|ur[ie]|urni najem)$/.test(choice)) return null;
  return chosenDuration(choice, primary, other);
}

// Only after AI and explicitAcceptance both confirm. A bare confirmation can refer
// to our immediately preceding question naming a single package on this offer.
export function confirmedDuration(text: string, primary: string, other: string, asked?: string) {
  const own = replyText(text);
  const choice = chosenDuration(own, primary, other);
  if (choice) return choice;
  if (!asked || (asked !== primary && asked !== other)) return null;
  return /^(?:(?:pozdravljeni|zdravo|živjo)[,.!\s]+)?(?:da[, ]+)?(?:potrjujem[o]?|potrjujeva|sprejemam[o]?|sprejmeva)(?: (?:rezervacijo|ponudbo|najem|termin))?[.!\s]*(?:hvala[.!\s]*)?$/iu.test(
    own,
  )
    ? asked
    : null;
}

// Only the customer's new words can be evidence. Drop common quoted reply/forward formats.
export function replyText(text: string) {
  const lines: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    if (/\bje oseba .+<[^>]+>\s*$/i.test(line)) break;
    if (
      /^\s*(?:>|-{2,}\s*(?:original message|izvirno sporočilo|forwarded message|posredovano sporočilo)|(?:from|od|sent|poslano|zadeva|subject):|on .+wrote:|.*(?:je (?:napisal|napisala|zapisal|zapisala)|je oseba .+ napisala|wrote)\s*:)\s*/i.test(
        line,
      )
    )
      break;
    lines.push(line);
  }
  return lines.join("\n").trim();
}

export function explicitAcceptance(text: string, evidence: string) {
  const own = replyText(text);
  if (!evidence.trim() || !own.includes(evidence) || own.includes(writtenRequest)) return false;
  if (/\b(?:prejem|prejetje|receipt)\b/i.test(evidence)) return false;
  if (
    /\?|(?<!\p{L})(?:ne|ni|nisem|nismo|nepotrjeno|morda|mogoče|če|pogojno|samo v primeru|preklic\p{L}*|odpoved\p{L}*|not|unless|if)(?!\p{L})/iu.test(
      own,
    )
  )
    return false;
  return /\b(?:potrjujem(?:o)?|potrjujeva|potrdim(?:o)?|sprejemam(?:o)?|sprejmeva|sprejmemo|rezerviram(?:o)?|rezerviraj(?:te)?|confirm|accept)\b/iu.test(
    evidence,
  );
}
