import { Body, Button, Container, Head, Heading, Html, Img, Preview, Section, Text } from "@react-email/components";

type Props = { name: string; date: string; url: string; combo?: boolean };

export const EventDetailsRequestEmail = ({ name, date, url, combo = false }: Props) => (
  <Html lang="sl">
    <Head />
    <Preview>Rezervacija je potrjena. Izberite ozadje in opišite svoje želje za okvir.</Preview>
    <Body style={main}>
      <Container style={container}>
        <Img src="cid:eventaj-logo" alt="Eventaj.si" width="68" height="68" style={{marginBottom:"18px"}} />
        <Text style={brand}>Eventaj.si · {combo ? "photo booth + 360°" : "photo booth"}</Text>
        <Heading style={heading}>Ozadje in okvir za vaš dogodek</Heading>
        <Text style={text}>Pozdravljeni{name ? ` ${name}` : ""},</Text>
        <Text style={text}>hvala za zaupanje! Vaša rezervacija{date ? ` za ${date}` : ""} je potrjena.</Text>
        <Text style={text}>
          V obrazcu izberite ozadje in nam opišite, kakšen okvir želite za fotografije.
          {combo && " Dodajte še želje za okvir in glasbo za 360° video."} Prosimo, vpišite tudi dogovorjeno uro najema, lokacijo
          in kontakt za dan dogodka.
        </Text>
        <Section style={{ margin: "32px 0" }}>
          <Button href={url} style={button}>
            Odpri obrazec za ozadje in okvir →
          </Button>
        </Section>
        <Text style={small}>
          Če gumb ne deluje, odprite spodnjo povezavo.
          <br />
          <a href={url} style={link}>
            {url}
          </a>
        </Text>
        <Text style={small}>
          Če želite, nam posredujte tudi vabilo, da si lažje predstavljamo stil dogodka. Priložite ga v odgovor na to e-pošto.
        </Text>
        <Text style={signature}>
          Lep pozdrav,
          <br />
          Mitja Pak
        </Text>
        <Img
          src="cid:eventaj-signature"
          alt="Eventaj.si · +386 31 285 143 · info@eventaj.si"
          width="520"
          style={{ width: "100%", maxWidth: "520px", height: "auto" }}
        />
      </Container>
    </Body>
  </Html>
);

const main = {
  backgroundColor: "#FBF8F2",
  color: "#14110F",
  fontFamily: '"Instrument Sans",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",sans-serif',
};

const container = { margin: "0 auto", padding: "40px 24px 48px", maxWidth: "560px" };

const brand = {
  fontSize: "11px",
  fontWeight: 600,
  letterSpacing: "0.18em",
  textTransform: "uppercase" as const,
  color: "#B8553A",
  margin: "0 0 12px",
};

const heading = {
  fontFamily: 'Fraunces,Georgia,"Times New Roman",serif',
  fontSize: "34px",
  fontWeight: 400,
  lineHeight: "1.1",
  color: "#14110F",
  margin: "0 0 28px",
};

const text = { fontSize: "16px", lineHeight: "1.6", color: "#2A2520", margin: "0 0 14px" };

const button = {
  backgroundColor: "#14110F",
  color: "#FBF8F2",
  borderRadius: "999px",
  padding: "16px 28px",
  fontSize: "15px",
  fontWeight: 500,
  textDecoration: "none",
};

const small = { fontSize: "13px", lineHeight: "1.6", color: "#6B6157", margin: "0 0 14px" };

const link = { color: "#B8553A", wordBreak: "break-all" as const };

const signature = {
  fontFamily: 'Fraunces,Georgia,"Times New Roman",serif',
  fontSize: "17px",
  lineHeight: "1.5",
  color: "#14110F",
  margin: "32px 0 0",
  paddingTop: "20px",
  borderTop: "1px solid rgba(20,17,15,0.12)",
};

export default EventDetailsRequestEmail;
