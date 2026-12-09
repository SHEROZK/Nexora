/**
 * The base path of the site's pages. Empty: the Ember design is the site. Kept as one constant so the pages,
 * the nav and the shutter transition agree on what counts as an internal page.
 */
export const EMBER = "";

export const emberPath = (path = "") => `${EMBER}${path}` || "/";

export const emberNav = [
  { href: emberPath("/work"), label: "Work" },
  { href: emberPath("/services"), label: "Services" },
  { href: emberPath("/experiments"), label: "Experiments" },
  { href: emberPath("/about"), label: "About" },
  { href: emberPath("/contact"), label: "Contact" },
];
