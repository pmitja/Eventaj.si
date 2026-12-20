import Image from "next/image";
import signature from "@/email-podpis/eventaj-podpis-temen.png";

export function EmailBody({ text }: { text: string }) {
  return (
    <>
      <p className="whitespace-pre-wrap">{text}</p>
      <Image
        src={signature}
        unoptimized
        alt="Eventaj.si · +386 31 285 143 · info@eventaj.si · www.eventaj.si · Instagram @eventaj.si"
        className="mt-3 h-auto w-full max-w-[390px]"
      />
    </>
  );
}
