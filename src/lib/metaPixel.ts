/**
 * Meta Pixel, for measuring and retargeting the Facebook and Instagram ads.
 * Off until NEXT_PUBLIC_META_PIXEL_ID is set; with no ID, nothing loads and track() does nothing.
 */

export const metaPixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim() || null;

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

/** Sends a standard Meta event (PageView, Contact, Lead...). Safe to call before the pixel has loaded. */
export function track(event: string, params?: Record<string, string>) {
  window.fbq?.("track", event, params);
}

/** Meta's base code, which also sends the first PageView. */
export function pixelSnippet(id: string) {
  return `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init',${JSON.stringify(id)});fbq('track','PageView');`;
}
