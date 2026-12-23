/**
 * Single source of truth for personal details, links and feature flags.
 * Everything a visitor can read about you that is not project content lives here.
 *
 * Rule used throughout the site: a value of `null` means "not provided", and the
 * UI hides the element rather than showing a placeholder.
 */

import { SOCIALS, SPEED_FACTOR, store } from "@/content/store";

/** Accepts "example.com" as well as "https://example.com/", since a bare domain is easy to paste into a host's settings. */
function originFrom(value: string | undefined) {
  const trimmed = value?.trim().replace(/\/+$/, "");
  if (!trimmed) return null;
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

const domain = "nexoratechnology.me";

/**
 * The host redirects www to the bare domain. A canonical address that redirects is one search engines
 * may refuse to index, so a "www." in the setting is dropped for the site's own domain.
 */
const envUrl = originFrom(process.env.NEXT_PUBLIC_SITE_URL)?.replace(`//www.${domain}`, `//${domain}`) ?? null;
const productionUrl = `https://${domain}`;

export const site = {
  name: "Nexora",
  monogram: "N",
  title: "Full-Stack Development",
  positioning: "AI Engineering & Creative Technology",
  /** Used in metadata and the social preview. */
  description:
    "Nexora is Sheroze Khan's software practice in Dubai. It builds websites, CRM and restaurant systems, business automation and custom software.",
  /** The site's own domain. Products Nexora runs itself live on it or a subdomain of it. */
  domain,
  location: "Dubai, UAE",
  timezone: "GST (UTC+4)",

  /**
   * Production origin, without a trailing slash. NEXT_PUBLIC_SITE_URL overrides it (for a
   * preview domain, say); production builds fall back to nexoratechnology.me. While it is
   * null (development), canonical URLs point at localhost and robots.txt asks crawlers to stay away.
   */
  url: envUrl ?? (process.env.NODE_ENV === "production" ? productionUrl : null),
  fallbackUrl: "http://localhost:3000",

  /** The public business address. Edited in the admin panel. */
  email: store.contact.email,

  /** WhatsApp, the way most UAE businesses expect to get in touch. International format. Edited in the admin panel; the number itself is never shown, only a WhatsApp button. */
  whatsapp: store.contact.whatsapp,

  /** The person behind Nexora, named on the e-invoicing page. */
  founder: {
    name: "Sheroze Khan",
    role: "Founder and developer",
    /** A square portrait in /public. */
    photo: "/founder.webp" as string | null,
  },

  /** Not provided yet. A Cal.com or Calendly link for 20-minute calls; the button is hidden while null. */
  booking: null as string | null,

  /** Shown in the hero and the contact section. Edited in the admin panel. */
  availability: {
    open: store.availability.open,
    label: store.availability.label,
    closedLabel: "Not taking new projects right now",
  },

  /** The big words, headline and caption of the first screen. Edited in the admin panel. */
  hero: store.hero,

  /** The opening and background paragraphs of the About page. Edited in the admin panel. */
  about: store.about,

  /** Social profiles, edited in the admin panel. An empty address hides that icon everywhere. */
  social: store.social,

  /** Not provided yet. Put a PDF in /public and set e.g. "/nexora-profile.pdf". */
  resume: null as string | null,

  /** Facts that appear on the About page. Only what can be backed up. */
  background: [
    { label: "Based in", value: "Dubai, UAE" },
    { label: "Education", value: "B.Sc. Computer Science, Mumbai University" },
    { label: "Languages", value: "English, Hindi, Urdu" },
  ],
} as const;

/** Motion choices made in the admin panel. Turning something off never removes content. */
export const motion = store.motion;

/** Multiplier for timed animations: above 1 is quicker. Scroll-linked motion ignores it. */
export const motionSpeed = SPEED_FACTOR[store.motion.speed];

export const siteUrl = site.url ?? site.fallbackUrl;

/** The social profiles that have an address, in display order. */
export const socialProfiles = SOCIALS.filter(({ id }) => site.social[id]).map(({ id, label }) => ({ id, label, href: site.social[id] }));

export function absoluteUrl(path = "/") {
  return `${siteUrl}${path.startsWith("/") ? path : `/${path}`}`;
}

/** A wa.me link, optionally with the first message already typed. */
export function whatsapp(text?: string) {
  const number = site.whatsapp.replace(/\D/g, "");
  return `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function mailto(subject?: string, body?: string) {
  const params = new URLSearchParams();
  if (subject) params.set("subject", subject);
  if (body) params.set("body", body);
  const query = params.toString().replace(/\+/g, "%20");
  return `mailto:${site.email}${query ? `?${query}` : ""}`;
}
