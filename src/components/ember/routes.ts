/**
 * The base path of the site's pages. Empty: the Ember design is the site. Kept as one constant so the pages,
 * the nav and the shutter transition agree on what counts as an internal page.
 */
export const EMBER = "";

export const emberPath = (path = "") => `${EMBER}${path}` || "/";

/** The service pages, listed in the footer of every page. Labels are kept short to fit one row. */
export const serviceLinks = [
  { href: emberPath("/services/website-design-dubai"), label: "Website design" },
  { href: emberPath("/services/business-automation-dubai"), label: "Automation" },
  { href: emberPath("/services/crm-development-dubai"), label: "CRM" },
  { href: emberPath("/services/restaurant-management-system"), label: "Restaurant systems" },
  { href: emberPath("/services/custom-software-development-dubai"), label: "Custom software" },
];

export const emberNav = [
  { href: emberPath("/work"), label: "Work" },
  { href: emberPath("/services"), label: "Services" },
  { href: emberPath("/experiments"), label: "Experiments" },
  { href: emberPath("/about"), label: "About" },
  { href: emberPath("/contact"), label: "Contact" },
];
