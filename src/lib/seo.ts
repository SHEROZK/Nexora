import type { Metadata } from "next";
import { absoluteUrl, site, siteUrl, socialProfiles } from "@/config/site";
import type { Project } from "@/content/projects";
import type { Service } from "@/content/services";
import { landingPath, PRICES_CHECKED, type Landing } from "@/content/landings";

/**
 * Everything search engines and link previews read that is not visible page content:
 * per-page metadata and the schema.org descriptions of the site, its author and its pages.
 */

/** The home page title, and the fallback for any page that sets none. Kept under 60 characters. */
export const siteTitle = `${site.name} — Websites, CRM & Business Software in Dubai`;

export const ORG_ID = `${siteUrl}/#organization`;
export const WEBSITE_ID = `${siteUrl}/#website`;
export const PERSON_ID = `${siteUrl}/#founder`;

/** A fact from the About page's background list, or "" when it is not there. */
function backgroundFact(label: string): string {
  return site.background.find((fact) => fact.label === label)?.value ?? "";
}

/** The languages from the background list, e.g. ["English", "Hindi", "Urdu"]. */
const languages = backgroundFact("Languages")
  .split(", ")
  .filter(Boolean);

interface PageMeta {
  /** Without the site name: the root layout appends it to the <title>. */
  title: string;
  description: string;
  /** Path from the root, e.g. "/about". */
  path: string;
  type?: "website" | "article" | "profile";
  /** The page's own preview card, e.g. a case study's. Defaults to the logo card. */
  image?: { url: string; alt: string };
}

/**
 * The logo card from app/opengraph-image.tsx. Setting openGraph on a page replaces the layout's
 * openGraph whole, image included, so every page names its preview image again.
 */
const brandCard = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: `${site.name} logo: websites, CRM and business software in Dubai`,
};

/**
 * Metadata for one page. Next.js merges metadata shallowly, so a page that sets only a title
 * would inherit the home page's Open Graph title, description and URL, and every shared link
 * would preview as the home page. This sets all three places (page, Open Graph, Twitter) together.
 */
export function pageMetadata({ title, description, path, type = "website", image }: PageMeta): Metadata {
  const card = image ? { ...brandCard, ...image } : brandCard;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type, siteName: site.name, locale: "en_US", title, description, url: path, images: [card] },
    twitter: { card: "summary_large_image", title, description, images: [card] },
  };
}

/** Nexora and the site, described once in the root layout and referred to by id everywhere else. */
export function siteSchema(services: Service[]) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["Organization", "ProfessionalService"],
        "@id": ORG_ID,
        name: site.name,
        description: site.description,
        logo: absoluteUrl("/icons/icon-512.png"),
        url: siteUrl,
        email: `mailto:${site.email}`,
        telephone: site.whatsapp,
        address: { "@type": "PostalAddress", addressLocality: "Dubai", addressCountry: "AE" },
        areaServed: { "@type": "Country", name: "United Arab Emirates" },
        knowsAbout: services.map((service) => service.title),
        sameAs: socialProfiles.map((profile) => profile.href),
        image: absoluteUrl("/opengraph-image"),
        founder: { "@id": PERSON_ID },
        contactPoint: [
          {
            "@type": "ContactPoint",
            contactType: "sales",
            email: site.email,
            telephone: site.whatsapp,
            availableLanguage: languages,
          },
        ],
      },
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        name: site.name,
        description: site.description,
        url: siteUrl,
        inLanguage: "en",
        publisher: { "@id": ORG_ID },
      },
      {
        "@type": "Person",
        "@id": PERSON_ID,
        name: site.founder.name,
        jobTitle: site.founder.role,
        worksFor: { "@id": ORG_ID },
        ...(site.founder.photo ? { image: absoluteUrl(site.founder.photo) } : {}),
        url: absoluteUrl("/about"),
        knowsLanguage: languages,
        ...(backgroundFact("Education").includes("Mumbai University")
          ? { alumniOf: { "@type": "CollegeOrUniversity", name: "Mumbai University" } }
          : {}),
        address: { "@type": "PostalAddress", addressLocality: "Dubai", addressCountry: "AE" },
      },
    ],
  };
}

/** The trail shown above a search result instead of the raw address. */
export function breadcrumbSchema(trail: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((step, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: step.name,
      item: absoluteUrl(step.path),
    })),
  };
}

function webPage(type: string, path: string, name: string, description: string) {
  return {
    "@context": "https://schema.org",
    "@type": type,
    "@id": `${absoluteUrl(path)}#page`,
    url: absoluteUrl(path),
    name,
    description,
    inLanguage: "en",
    isPartOf: { "@id": WEBSITE_ID },
  };
}

export function profilePageSchema(description: string) {
  return {
    ...webPage("ProfilePage", "/about", `About ${site.name}`, description),
    about: { "@id": ORG_ID },
    mainEntity: { "@id": PERSON_ID },
  };
}

export function contactPageSchema(description: string) {
  return {
    ...webPage("ContactPage", "/contact", `Contact ${site.name}`, description),
    about: { "@id": ORG_ID },
  };
}

/** The work index: a list of case studies, in display order. */
export function workSchema(projects: Project[], description: string) {
  return {
    ...webPage("CollectionPage", "/work", `Work by ${site.name}`, description),
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: projects.length,
      itemListElement: projects.map((project, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: project.title,
        url: absoluteUrl(`/work/${project.slug}`),
      })),
    },
  };
}

/** One case study. The year is only stated when the content gives a single plain year. */
export function projectSchema(project: Project) {
  const path = `/work/${project.slug}`;
  return {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    "@id": `${absoluteUrl(path)}#project`,
    url: absoluteUrl(path),
    name: project.title,
    headline: `${project.title}: ${project.category}`,
    description: project.summary,
    genre: project.category,
    keywords: project.stack.join(", "),
    inLanguage: "en",
    ...(/^\d{4}$/.test(project.year) ? { dateCreated: project.year } : {}),
    ...(project.images.length > 0 ? { image: project.images.map((image) => absoluteUrl(image.src)) } : {}),
    creator: { "@id": ORG_ID },
    isPartOf: { "@id": WEBSITE_ID },
  };
}

export function servicesSchema(services: Service[], description: string) {
  return {
    ...webPage("WebPage", "/services", `Services by ${site.name}`, description),
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: services.length,
      itemListElement: services.map((service, i) => ({
        "@type": "ListItem",
        position: i + 1,
        item: {
          "@type": "Service",
          name: service.title,
          description: service.problem,
          provider: { "@id": ORG_ID },
          url: absoluteUrl("/services"),
        },
      })),
    },
  };
}

/** One service page: the page, and the service it describes. */
export function landingSchema(landing: Landing) {
  const path = landingPath(landing.slug);
  return {
    ...webPage("WebPage", path, landing.title, landing.description),
    dateModified: PRICES_CHECKED.iso,
    mainEntity: {
      "@type": "Service",
      "@id": `${absoluteUrl(path)}#service`,
      name: landing.title,
      serviceType: landing.name,
      description: landing.answer,
      provider: { "@id": ORG_ID },
      areaServed: { "@type": "Country", name: "United Arab Emirates" },
      url: absoluteUrl(path),
    },
  };
}

/** FAQPage for the questions shown on one page. */
export function faqSchema(items: { question: string; answer: string }[], path = "/services") {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${absoluteUrl(path)}#faq`,
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}
