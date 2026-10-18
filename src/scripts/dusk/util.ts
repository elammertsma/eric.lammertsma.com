/** Small numeric helpers, the :root custom-property readers and the seeded random the dusk scripts share. */

export const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);

/** Hermite ease of `v` from `a` (0) to `b` (1), clamped at both ends. */
export function smooth(v: number, a: number, b: number): number {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

export const pad = (n: number): string => String(n).padStart(2, '0');

/** The first element under `root` (the document by default) matching `selector` when it is a `type`, else null. */
export function find<T extends Element>(
  selector: string,
  type: new () => T,
  root: ParentNode = document,
): T | null {
  const el = root.querySelector(selector);
  return el instanceof type ? el : null;
}

let styles: CSSStyleDeclaration | undefined;
/** The live computed style of `<html>`, read once: custom properties come back current on every call. */
function rootStyles(): CSSStyleDeclaration {
  styles ??= getComputedStyle(document.documentElement);
  return styles;
}

/** The leading number of a custom property on :root (`26px` reads as 26, `62vh` as 62), or the fallback. */
export function cssNum(name: string, fallback: number): number {
  const v = parseFloat(rootStyles().getPropertyValue(name));
  return Number.isNaN(v) ? fallback : v;
}

/** A custom property on :root as trimmed text (a colour), or the fallback when it is empty. */
export function cssText(name: string, fallback: string): string {
  return rootStyles().getPropertyValue(name).trim() || fallback;
}

/**
 * Park–Miller minimal standard generator in [0, 1): the reeds and the star field use it so the same
 * seed draws the same picture on every load.
 */
export function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}
