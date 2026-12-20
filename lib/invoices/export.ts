import { strToU8, Zip, ZipPassThrough } from "fflate";
import { reference, total } from "./model";
import type { Archived } from "./storage";

function cell(value: string) {
  // A name supplied through a web inquiry must never become an Excel formula.
  const text = /^[\s]*[=+@-]/.test(value) ? "'" + value : value;
  return '"' + text.replaceAll('"', '""') + '"';
}

export function accountingZip(batches: AsyncGenerator<Archived[]>) {
  const csv = [
    [
      "Številka",
      "Datum izdaje",
      "Datum storitve",
      "Rok plačila",
      "Naročnik",
      "Naslov",
      "Pošta",
      "Davčna št. / ID za DDV",
      "Sklic",
      "Znesek EUR",
    ],
  ];
  let zip: Zip;
  const add = (name: string, bytes: Uint8Array) => {
    const file = new ZipPassThrough(name);
    zip.add(file);
    file.push(bytes, true);
  };
  return new ReadableStream<Uint8Array>({
    start(controller) {
      zip = new Zip((error, chunk, last) => {
        if (error) {
          controller.error(error);
          return;
        }
        controller.enqueue(chunk);
        if (last) controller.close();
      });
    },
    async pull() {
      const batch = await batches.next();
      if (batch.done) {
        add("Racuni.csv", strToU8("\ufeff" + csv.map((row) => row.map(cell).join(";")).join("\r\n") + "\r\n"));
        zip.end();
        return;
      }
      for (const { data, pdf } of batch.value) {
        csv.push([
          data.number,
          data.date,
          data.service,
          data.due,
          data.name,
          data.address,
          data.city,
          data.tax,
          reference(data.number),
          (total(data) / 100).toFixed(2).replace(".", ","),
        ]);
        add("Racun-" + data.number + ".pdf", Buffer.from(pdf, "base64"));
      }
    },
    cancel() {
      zip.terminate();
    },
  });
}
