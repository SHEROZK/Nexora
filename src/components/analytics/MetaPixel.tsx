"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { pixelSnippet, track } from "@/lib/metaPixel";

/**
 * Loads the Meta Pixel, sends a PageView on every client-side navigation, and records a
 * Contact event whenever any WhatsApp link on the site is clicked.
 */
export function MetaPixel({ id }: { id: string }) {
  const pathname = usePathname();
  const firstPage = useRef(true);

  useEffect(() => {
    // The base code already counted the page the visitor landed on.
    if (firstPage.current) {
      firstPage.current = false;
      return;
    }
    track("PageView");
  }, [pathname]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a[href]");
      if (link?.getAttribute("href")?.startsWith("https://wa.me/")) track("Contact", { method: "whatsapp" });
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);

  return (
    <Script id="meta-pixel" strategy="afterInteractive">
      {pixelSnippet(id)}
    </Script>
  );
}
