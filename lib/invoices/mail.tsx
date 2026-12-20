import { Link, Text, render } from "@react-email/components";
import { BrandEmail } from "@/emails/brand";
import { brandImages, replyTo } from "@/lib/conversations/mail";
import { mailParts, reviewUrl, type InvoiceMail } from "./model";

export async function buildInvoiceMail(number: string, pdf: string, mail: InvoiceMail) {
  const parts = mailParts(mail);
  const subject = "Račun " + number + " · Eventaj.si";
  const html = await render(
    <BrandEmail label={"Račun " + number} preview={subject}>
      {parts.map(({ text, url }, i) => (
        <Text key={i} style={{ fontSize: "15px", lineHeight: "23px", margin: "0 0 16px" }}>
          {text.split("\n").map((line, j) => (
            <span key={j} style={url === reviewUrl ? { fontWeight: 700 } : undefined}>
              {j > 0 && <br />}
              {line}
            </span>
          ))}
          {url && (
            <>
              <br />
              <Link style={{ color: "#804025", wordBreak: "break-all", textDecoration: "underline" }} href={url}>
                {url}
              </Link>
            </>
          )}
        </Text>
      ))}
    </BrandEmail>,
  );
  return {
    subject,
    html,
    from: "Eventaj.si <info@eventaj.si>",
    to: [mail.to],
    reply_to: replyTo,
    text: parts.map(({ text, url }) => (url ? text + "\n" + url : text)).join("\n\n"),
    attachments: [
      ...(await brandImages()),
      { filename: "Racun-" + number + "-Eventaj.pdf", content: pdf.replace(/\s/g, "") },
    ],
  };
}
