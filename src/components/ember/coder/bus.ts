/**
 * How the rest of the site talks to the pixel coder without importing him: the shutter asks him to leave before it
 * closes, and the lab drum listens for how hard he is running.
 */

let leaveHandler: (() => Promise<void>) | null = null;

export function onCoderLeave(handler: (() => Promise<void>) | null) {
  leaveHandler = handler;
}

/** Lets him stand up before the shutter closes; never holds the page change for more than `limit` ms. */
export function coderLeave(limit = 400): Promise<void> {
  if (!leaveHandler) return Promise.resolve();
  return Promise.race([leaveHandler().catch(() => undefined), new Promise<void>((r) => setTimeout(r, limit))]);
}

export const DRUM_EVENT = "coder:drum";

/** Extra spin for the lab drum, in degrees per second. */
export function setDrumBoost(degPerSecond: number) {
  window.dispatchEvent(new CustomEvent<number>(DRUM_EVENT, { detail: degPerSecond }));
}
