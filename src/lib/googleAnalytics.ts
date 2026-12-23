/**
 * Google Analytics 4, for seeing where visitors come from and which pages bring enquiries.
 * Off until NEXT_PUBLIC_GA_ID is set to a measurement ID ("G-..."); anything else is ignored.
 */

export function measurementId(value: string | undefined): string | null {
  const id = value?.trim().toUpperCase() ?? "";
  return /^G-[A-Z0-9]+$/.test(id) ? id : null;
}

export const gaId = measurementId(process.env.NEXT_PUBLIC_GA_ID);

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

/** Sends an event. Does nothing when Google Analytics is off or blocked. Never pass personal details. */
export function gaEvent(name: string, params?: Record<string, string>) {
  window.gtag?.("event", name, params);
}

/** Google's base code. Ad features stay off: the privacy page says this data is not used for ads. */
export function gaSnippet(id: string) {
  return `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config',${JSON.stringify(id)},{allow_google_signals:false,allow_ad_personalization_signals:false});`;
}
