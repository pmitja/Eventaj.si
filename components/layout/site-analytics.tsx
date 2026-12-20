"use client";

import { Analytics } from "@vercel/analytics/react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { useInsertionEffect } from "react";

const GA_ID = "G-8VJCJTK81D";

/** Admin (login included) is internal use and must not count as site traffic. */
function isUntrackedPath(path: string) {
  return path === "/admin" || path.startsWith("/admin/");
}

function pathOf(url: string) {
  try {
    return new URL(url, "https://www.eventaj.si").pathname;
  } catch {
    return url;
  }
}

export default function SiteAnalytics() {
  const pathname = usePathname();
  const untracked = isUntrackedPath(pathname);

  // GA's official per-property opt-out. An insertion effect runs in the commit before the
  // router's own history update, so the flag is set before GA4 enhanced measurement sees
  // the URL change when someone moves from the public site into admin without a reload.
  useInsertionEffect(() => {
    (window as unknown as Record<string, unknown>)[`ga-disable-${GA_ID}`] = untracked;
  }, [untracked]);

  return (
    <>
      {/* A visit that starts in admin never loads Google Analytics at all. */}
      {!untracked && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
            strategy="afterInteractive"
          />
          <Script id="google-analytics" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${GA_ID}');
            `}
          </Script>
        </>
      )}
      <Analytics
        beforeSend={(event) => (isUntrackedPath(pathOf(event.url)) ? null : event)}
      />
    </>
  );
}
