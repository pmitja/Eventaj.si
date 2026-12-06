// Slovenian plural forms: 1 dogodek, 2 dogodka, 3-4 dogodki, 5+ dogodkov.
// Not in charts.tsx: that is a client module, and server code (the Pregled to-do row) needs it too.
export function plural(n: number, one: string, two: string, few: string, many: string) {
  const m = n % 100;
  return `${n} ${m === 1 ? one : m === 2 ? two : m === 3 || m === 4 ? few : many}`;
}
