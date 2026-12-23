"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { gaEvent, gaSnippet } from "@/lib/googleAnalytics";

/**
 * Loads Google Analytics on the public site, not the panel, and records a `contact` event when a
 * WhatsApp or email link is clicked. Page changes are not sent from here: GA4's enhanced measurement
 * already counts them, and sending them again would double every figure.
 */
export function GoogleAnalytics({ id }: { id: string }) {
  const isPanel = usePathname().startsWith("/admin");

  useEffect(() => {
    if (isPanel) return;
    const onClick = (event: MouseEvent) => {
      const href = (event.target as Element | null)?.closest?.("a[href]")?.getAttribute("href");
      if (href?.startsWith("https://wa.me/")) gaEvent("contact", { method: "whatsapp" });
      else if (href?.startsWith("mailto:")) gaEvent("contact", { method: "email" });
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, [isPanel]);

  if (isPanel) return null;
  return (
    <>
      <Script id="google-analytics" strategy="afterInteractive">
        {gaSnippet(id)}
      </Script>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${id}`} strategy="afterInteractive" />
    </>
  );
}
