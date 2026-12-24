/**
 * Whether the site tones its motion down for devices that ask for reduced motion.
 *
 * Off by the owner's choice: many phones switch that request on by themselves (battery saver,
 * "remove animations"), which left the site still on phones. Set to true to honour it again;
 * every motion check in the site, scripts and stylesheets alike, reads from here.
 */
export const honourReducedMotion = false;

/** gsap.matchMedia condition for "motion may play". Keep it first when joining with `and`. */
export const MOTION_OK = honourReducedMotion ? "(prefers-reduced-motion: no-preference)" : "all";

/** gsap.matchMedia condition for "motion is reduced". */
export const MOTION_REDUCED = honourReducedMotion ? "(prefers-reduced-motion: reduce)" : "not all";

/** Class on <html> while motion is reduced; the stylesheets key their reduced-motion rules on it. */
export const REDUCED_CLASS = "reduce-motion";

export function prefersReducedMotion() {
  return honourReducedMotion && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
