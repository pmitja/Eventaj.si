import { unzipSync } from "fflate";
import type { Invoice } from "./model";

export type Company = Pick<Invoice, "name" | "address" | "city" | "tax">;
type Register = "PO" | "DEJ";
type Entry = { key: string; row: string };

function normalize(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z0-9]+/g, " ").trim();
}

// Keep only the searchable name and compact fields. DEJ pads every name to hundreds of bytes.
export function parseRegister(file: Buffer, register: Register) {
  const entries: Entry[] = [];
  const header = file.subarray(0, file.indexOf(10)).toString();
  const nameIndex = register === "PO" ? 6 : 3;
  if (header.split(";")[nameIndex] !== '"Ime zavezanca"') throw new Error("Neznan zapis FURS.");
  for (let start = file.indexOf(10) + 1; start < file.length;) {
    const newline = file.indexOf(10, start);
    const line = file.toString("utf8", start, newline < 0 ? file.length : newline).trim();
    start = newline < 0 ? file.length : newline + 1;
    const fields = line.slice(1, -1).split('";"');
    const tax = fields[register === "PO" ? 2 : 0];
    const name = fields[nameIndex]?.trim().replaceAll('""', '"');
    const address = fields[nameIndex + 1]?.trim().replaceAll('""', '"');
    if (!name || !address || !/^\d{8}$/.test(tax)) continue;
    entries.push({ key: normalize(name), row: [tax, name, address].join("\t") });
  }
  if (!entries.length) throw new Error("Prazen seznam FURS.");
  return entries;
}

async function download(register: Register) {
  const response = await fetch(`https://www.fu.gov.si/fileadmin/prenosi/DURS_zavezanci_${register}_csv.zip`, {
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error("FURS ni dosegljiv.");
  const archive = new Uint8Array(await response.arrayBuffer());
  const [csv] = Object.values(unzipSync(archive, {
    filter: (file) => /\.csv$/i.test(file.name) && file.originalSize < 100_000_000,
  }));
  if (!csv) throw new Error("Manjka seznam FURS.");
  return parseRegister(Buffer.from(csv.buffer, csv.byteOffset, csv.length), register);
}

let cached: Promise<Entry[][]> | undefined;
let expires = 0;

export function matches(registers: Entry[][], query: string) {
  const key = normalize(query);
  if (key.length < 3) return [];
  const first: Company[] = [];
  const others: Company[] = [];
  for (const entries of registers) {
    for (const entry of entries) {
      const position = entry.key.indexOf(key);
      if (position < 0 || (position > 0 && others.length >= 8)) continue;
      const [tax, name, location] = entry.row.split("\t");
      const parts = location.match(/^(.+),\s*(\d{4}\s+.+)$/);
      const address = parts?.[1] ?? location;
      const city = parts?.[2] ?? "";
      if (name.length > 160 || address.length > 100 || city.length > 70) continue;
      (position === 0 ? first : others).push({ name, address, city, tax });
      if (first.length === 8) return first;
    }
  }
  return first.concat(others).slice(0, 8);
}

export async function searchCompanies(query: string) {
  if (!cached || Date.now() >= expires) {
    expires = Date.now() + 6 * 60 * 60 * 1000;
    cached = Promise.all([download("PO"), download("DEJ")]).catch((error) => {
      cached = undefined;
      throw error;
    });
  }
  return matches(await cached, query);
}
