import { sql } from "@/lib/db";
import { Document, Image, Page, Path, Svg, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { paymentPath } from "./payment";

import { logo, styles as s } from "@/lib/offers/pdf/styles";
import { formatNumericSlovenianDate as date } from "@/lib/slovenian-date";
import { cents, euro, issuer, lineTotal, reference, total, type Invoice } from "./model";

const ink = "#210f1a";
const accent = "#934a20";
const Label = ({ children }: { children: string }) => (
  <Text style={{ fontWeight: 600, fontSize: 8, color: accent, letterSpacing: 1, marginBottom: 5 }}>
    {children.toUpperCase()}
  </Text>
);

function Payment({ data, iban }: { data: Invoice; iban: string }) {
  return (
    <View wrap={false} style={{ marginTop: 16 }}>
      <View
        style={{ backgroundColor: "#f8f2eb", padding: 13, borderRadius: 10, flexDirection: "row", alignItems: "center" }}
      >
        <View style={{ backgroundColor: "white", width: 104.4, height: 104.4 }}>
          <Svg width={104.4} height={104.4} viewBox="0 0 87 87">
            <Path d={paymentPath(data, iban)} fill="#000000" />
          </Svg>
        </View>
        <View style={{ flex: 1, paddingLeft: 18 }}>
          <Label>UPN QR · OTP banka</Label>
          {[
            ["IBAN", iban],
            ["Sklic", reference(data.number)],
            ["Namen", "Plačilo računa " + data.number],
          ].map(([label, value]) => (
            <View key={label} style={{ flexDirection: "row", marginTop: 6 }}>
              <Text style={{ width: 44, color: "#675961" }}>{label}</Text>
              <Text style={{ fontWeight: 500, flex: 1 }}>{value}</Text>
            </View>
          ))}
        </View>
        <View style={{ borderLeftWidth: 0.6, borderColor: "#d5bda9", paddingLeft: 14, alignItems: "flex-end" }}>
          <Label>Za plačilo</Label>
          <Text style={{ fontSize: total(data) > 9999999 ? 15 : 22, fontWeight: 700 }}>{euro(total(data))}</Text>
          <Text style={{ marginTop: 5 }}>do {date(data.due)}</Text>
        </View>
      </View>
      <Text style={{ marginTop: 16, fontSize: 9, color: "#675961" }}>V skladu s 94. členom ZDDV-1 DDV ni obračunan.</Text>
      <Text style={{ marginTop: 16, fontSize: 14, fontWeight: 500 }}>Hvala za zaupanje.</Text>
    </View>
  );
}

export async function renderInvoice(data: Invoice, draft = false) {
  const [details] = await sql()`SELECT iban, tax, registration FROM invoice_issuer WHERE id=1` as { iban: string; tax: string; registration: string }[];
  if (!details) throw new Error("Manjkajo podatki izdajatelja računa.");
  return renderToBuffer(
    <Document title={(draft ? "Osnutek · " : "") + "Račun " + data.number} author="Eventaj.si">
      <Page size="A4" style={[s.page, { paddingTop: 0, paddingHorizontal: 38, color: ink }]}>
        <View fixed style={{ marginHorizontal: -38, marginBottom: 24 }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: ink,
              borderBottomWidth: 2,
              borderColor: "#cb966a",
              color: "white",
              paddingVertical: 22,
              paddingHorizontal: 38,
            }}
          >
            {/* eslint-disable-next-line jsx-a11y/alt-text */}
            <Image src={logo} style={{ width: 65, height: 65 }} />
            <View style={{ flex: 1, paddingLeft: 14 }}>
              <Text style={{ fontSize: 21, fontWeight: 600 }}>Eventaj.si</Text>
              <Text style={{ color: "#efc79c" }}>www.eventaj.si</Text>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={{ fontSize: 28, fontWeight: 500 }}>Račun</Text>
              <Text style={{ fontSize: 14, color: "#efc79c", letterSpacing: 2 }}>{data.number}</Text>
            </View>
          </View>
          {draft && (
            <Text
              style={{ textAlign: "center", paddingVertical: 6, backgroundColor: "#f8f2eb", color: accent, fontWeight: 600 }}
            >
              OSNUTEK · NI ZA PLAČILO
            </Text>
          )}
        </View>
        <View style={{ flexDirection: "row", marginBottom: 18 }}>
          <View style={{ flex: 1, paddingRight: 22 }}>
            <Label>Prejemnik</Label>
            <Text style={s.partyName}>{data.name}</Text>
            <Text style={{ marginTop: 5 }}>{data.address}</Text>
            <Text>{data.city}</Text>
            {data.tax && <Text style={{ marginTop: 7 }}>Davčna št. / ID za DDV {data.tax}</Text>}
          </View>
          <View style={{ width: 238 }}>
            <Label>Izdajatelj</Label>
            <Text style={s.partyName}>{issuer.name}</Text>
            <Text style={{ marginTop: 5 }}>{issuer.address}</Text>
            <Text>{issuer.city}</Text>
            <Text style={{ marginTop: 7 }}>Davčna št. {details.tax}</Text>
            <Text>Matična št. {details.registration}</Text>
          </View>
        </View>
        <View
          style={{
            flexDirection: "row",
            paddingVertical: 12,
            borderColor: "#e6d6c9",
            borderTopWidth: 0.7,
            borderBottomWidth: 0.7,
            marginBottom: 18,
          }}
        >
          {[
            ["Kraj in datum izdaje", data.place + ", " + date(data.date)],
            ["Datum storitve", date(data.service)],
            ["Rok plačila", date(data.due)],
          ].map(([label, v], i) => (
            <View key={label} style={{ flex: i ? 1 : 1.55, paddingRight: 6 }}>
              <Label>{label}</Label>
              <Text style={{ fontWeight: 500 }}>{v}</Text>
            </View>
          ))}
        </View>
        {data.purchaseOrder && (
          <Text style={{ marginBottom: 12 }} minPresenceAhead={55}>
            Po naročilnici št. {data.purchaseOrder}
          </Text>
        )}
        <View style={s.tableHead} minPresenceAhead={28}>
          <Text style={[s.cellMain, s.headText]}>Opis storitve</Text>
          {["Količina", "Enota", "Cena na enoto", "Znesek"].map((v, i) => (
            <Text key={v} style={[s.headText, { width: [55, 50, 90, 90][i], textAlign: "right" }]}>
              {v}
            </Text>
          ))}
        </View>
        {data.items.map((item, i) => (
          <View wrap={false} key={i} style={[s.tableRow, { backgroundColor: i % 2 ? "#faf7f4" : "white" }]}>
            <Text style={s.cellMain}>{item.description}</Text>
            {[item.quantity.replace(".", ","), item.unit, euro(cents(item.price)), euro(lineTotal(item))].map((v, j) => (
              <Text key={j} style={{ width: [55, 50, 90, 90][j], textAlign: "right", fontWeight: j === 3 ? 600 : 400 }}>
                {v}
              </Text>
            ))}
          </View>
        ))}
        <Payment data={data} iban={details.iban} />
        <View fixed style={s.footer}>
          <Text>Eventaj.si</Text>
          <Text>info@eventaj.si</Text>
          <Text>+386 31 285 143</Text>
          <Text render={({ pageNumber, totalPages }) => pageNumber + " / " + totalPages} />
        </View>
      </Page>
    </Document>,
  );
}
