/** @see https://github.com/requarks/wiki/blob/da7436eba3ff6fcfb9e1ef6e40d30c0b8287391d/frontend/src/tools/color.js */

/**
 * Types for the colour parsing and conversion module used by `ToolColor.vue`.
 * Channels are sRGB in 0–255 (fractional allowed); alpha is 0–1.
 */

/** sRGB channels in 0–255, possibly fractional. */
export interface Rgb {
  r: number;
  g: number;
  b: number;
}

/** sRGB channels in 0–255 plus alpha in 0–1. */
export interface Color extends Rgb {
  a: number;
}

/** Hue in degrees [0, 360); saturation and lightness in 0–100. */
export interface Hsl {
  h: number;
  s: number;
  l: number;
}

/** Hue in degrees [0, 360); whiteness and blackness in 0–100. */
export interface Hwb {
  h: number;
  w: number;
  b: number;
}

/** Cyan, magenta, yellow and key in 0–100. */
export interface Cmyk {
  c: number;
  m: number;
  y: number;
  k: number;
}

/** L in 0–1, C unbounded (about 0.4 at most in sRGB), H in degrees [0, 360). */
export interface Oklch {
  l: number;
  c: number;
  h: number;
}

/** sRGB clipped into gamut, with whether clipping was needed. */
export interface OklchRgb extends Rgb {
  /** False when the OKLCH colour lies outside sRGB and was clipped. */
  inGamut: boolean;
}

/** Round to at most `digits` decimals, without trailing zeros. Never returns `-0`. */
export function round(value: number, digits?: number): number;

/**
 * Parse hex, `rgb()`, `hsl()`, `hwb()`, `oklch()`, `transparent` or a CSS named colour.
 * Returns null for anything else.
 */
export function parseColor(input: string): Color | null;

/** @param h degrees @param s 0–100 @param l 0–100 */
export function hslToRgb(h: number, s: number, l: number): Rgb;

/** @param h degrees @param w 0–100 @param b 0–100 */
export function hwbToRgb(h: number, w: number, b: number): Rgb;

export function rgbToHsl(rgb: Rgb): Hsl;

export function rgbToHwb(rgb: Rgb): Hwb;

/** Naive conversion from sRGB, with no colour profile. */
export function rgbToCmyk(rgb: Rgb): Cmyk;

export function rgbToOklch(rgb: Rgb): Oklch;

/** @param L 0–1 @param C chroma, ≥ 0 @param H degrees */
export function oklchToRgb(L: number, C: number, H: number): OklchRgb;

/** `#rrggbb` */
export function formatHex(rgb: Rgb): string;

/** `#rrggbbaa` */
export function formatHexAlpha(color: Color): string;

/** `rgb(r g b)` or `rgb(r g b / a)` */
export function formatRgb(color: Color): string;

/** `hsl(h s% l%)`, with ` / a` when translucent */
export function formatHsl(color: Color): string;

/** `hwb(h w% b%)`, with ` / a` when translucent */
export function formatHwb(color: Color): string;

/** `cmyk(c% m% y% k%)`. Alpha is ignored. */
export function formatCmyk(rgb: Rgb): string;

/** `oklch(l% c h)`, with ` / a` when translucent */
export function formatOklch(color: Color): string;

/**
 * Every CSS name that matches this colour exactly. Translucent colours return an empty array,
 * except fully transparent black, which returns `['transparent']`.
 */
export function namesFor(color: Color): readonly string[];
