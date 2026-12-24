"use client";

import { InquiryDialog } from "@/components/inquiry/inquiry-dialog";
import type { InquiryData } from "@/components/inquiry/inquiry-types";
import { RedesignChrome } from "@/components/sections/eventaj/redesign/redesign-chrome";
import { usePathname } from "next/navigation";
import { retroPhoto, retroVideo } from "@/content/eventaj/retro";
import { vintageInquiryType, vintagePath } from "@/content/eventaj/vintage";
import { ReactNode, useEffect, useState } from "react";

type SiteShellProps = {
  children: ReactNode;
};

export default function SiteShell({ children }: SiteShellProps) {
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [inquiryDefaults, setInquiryDefaults] = useState<Partial<InquiryData>>({});
  const pathname = usePathname();
  // Admin and the customer's event-details form render without the marketing chrome.
  const isBare = pathname.startsWith("/admin") || pathname.startsWith("/podatki/");

  useEffect(() => {
    const open = (event: Event) => {
      const customEvent = event as CustomEvent<Partial<InquiryData>>;
      const type = pathname === vintagePath ? vintageInquiryType
        : [retroPhoto, retroVideo].find((item) => pathname === item.path)?.name;
      setInquiryDefaults(type ? { type, ...customEvent.detail } : customEvent.detail ?? {});
      setInquiryOpen(true);
    };
    window.addEventListener("eventaj:open-inquiry", open);
    return () => window.removeEventListener("eventaj:open-inquiry", open);
  }, [pathname]);

  if (isBare) {
    return <div className="eventaj-redesign min-h-screen bg-[var(--eventaj-paper)] text-[var(--eventaj-ink)]">{children}</div>;
  }

  return (
    <div className="eventaj-redesign min-h-screen">
      <RedesignChrome>{children}</RedesignChrome>
      <InquiryDialog
        open={inquiryOpen}
        onClose={() => setInquiryOpen(false)}
        initialData={inquiryDefaults}
      />
    </div>
  );
}
