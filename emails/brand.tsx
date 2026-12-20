import type { ReactNode } from "react";
import { Body, Column, Container, Head, Heading, Html, Img, Preview, Row, Section, Text } from "@react-email/components";

export function BrandEmail({
  id,
  label,
  title,
  preview,
  children,
}: {
  id?: number;
  label: string;
  title?: string;
  preview?: string;
  children: ReactNode;
}) {
  return (
    <Html lang="sl">
      <Head />
      {preview && <Preview>{preview}</Preview>}
      <Body style={{ margin: 0, backgroundColor: "#f6f0e9", color: "#22131d", fontFamily: "Arial, Helvetica, sans-serif" }}>
        <Container style={{ maxWidth: "580px", width: "100%", margin: "0 auto", padding: "26px 0" }}>
          <Section style={{ backgroundColor: "#210f1a", borderRadius: "20px 20px 0 0", padding: "20px 6%" }}>
            <Row>
              <Column style={{ width: "82px" }}>
                <Img src="cid:eventaj-logo" alt="Eventaj.si" width="68" height="68" />
              </Column>
              <Column>
                <Text style={{ fontSize: "20px", lineHeight: "26px", margin: 0, color: "#fffaf5", fontWeight: 700 }}>
                  Eventaj.si
                </Text>
                <Text
                  style={{
                    fontSize: "11px",
                    lineHeight: "17px",
                    margin: "3px 0 0",
                    color: "#e4bb8e",
                    letterSpacing: "1.3px",
                    textTransform: "uppercase",
                  }}
                >
                  {label}
                  {id ? " · #" + id : ""}
                </Text>
              </Column>
            </Row>
          </Section>
          <Section style={{ backgroundColor: "#fffdfa", borderRadius: "0 0 20px 20px", padding: "28px 6% 24px" }}>
            {title && (
              <Heading
                style={{
                  margin: "0 0 14px",
                  color: "#210f1a",
                  fontWeight: 500,
                  letterSpacing: "-0.8px",
                  fontFamily: "Georgia, serif",
                  fontSize: "31px",
                  lineHeight: "37px",
                }}
              >
                {title}
              </Heading>
            )}
            {children}
            <Img
              src="cid:eventaj-signature"
              alt="Eventaj.si · +386 31 285 143 · info@eventaj.si"
              width="510"
              style={{ margin: "24px 0 0", width: "100%", maxWidth: "510px", height: "auto" }}
            />
          </Section>
          <Text style={{ fontSize: "12px", textAlign: "center", lineHeight: "18px", color: "#746369", margin: "16px 10px 0" }}>
            MIPA, Mitja Pak s.p. · Slomškova ulica 1 · 2230 Lenart v Slovenskih goricah
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
