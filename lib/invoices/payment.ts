import { QrCode, QrSegment, Ecc } from "@sec-ant/qr-code-generator";
import iconv from "iconv-lite";
import { issuer, reference, total, type Invoice } from "./model";

// ZBS UPN QR, version 15-M. The checksum counts bytes through the last recipient LF.
export function paymentBytes(data: Invoice, iban: string) {
  const clean = (value: string) => value.replace(/\s+/g, " ").slice(0, 33).trim();
  const fields = [
    "UPNQR",
    "",
    "",
    "",
    "",
    clean(data.name),
    clean(data.address),
    clean(data.city),
    String(total(data)).padStart(11, "0"),
    "",
    "",
    "GDSV",
    "Plačilo računa " + data.number,
    data.due.split("-").reverse().join("."),
    iban.replaceAll(" ", ""),
    reference(data.number).replace(" ", ""),
    issuer.shortName,
    issuer.address,
    issuer.city,
  ];
  const body = fields.join("\n") + "\n";
  const bytes = iconv.encode(body + String(body.length).padStart(3, "0") + "\n", "iso-8859-2");
  if (iconv.decode(bytes, "iso-8859-2").slice(0, -4) !== body)
    throw new Error("UPN QR ne podpira nekaterih znakov v nazivu ali naslovu.");
  return bytes;
}

export function paymentPath(data: Invoice, iban: string) {
  const bytes = paymentBytes(data, iban);
  const qr = QrCode.encodeSegments([QrSegment.makeEci(4), QrSegment.makeBytes([...bytes])], Ecc.MEDIUM, 15, 15, -1, false);
  let path = "";
  for (let y = 0; y < qr.size; y++) {
    for (let x = 0; x < qr.size; ) {
      if (!qr.getModule(x, y)) {
        x++;
        continue;
      }
      const start = x;
      while (x < qr.size && qr.getModule(x, y)) x++;
      path += `M${start + 5} ${y + 5}h${x - start}v1H${start + 5}Z`;
    }
  }
  return path;
}
