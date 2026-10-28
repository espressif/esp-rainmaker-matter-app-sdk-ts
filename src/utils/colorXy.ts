/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * CIE 1931 xy ↔ UI hue/saturation conversion for Matter Color Control (0x300).
 *
 * XY-only color lights (FeatureMap XY|CT, no HS — e.g. the pure Matter light
 * example firmware) expose their color state as `CurrentX` / `CurrentY`
 * (attrs 0x3/0x4) and accept color only through `MoveToColor` (cmd 0x7).
 * Registry-compiled color UIs are an HSV hue slider (0–360°) + saturation
 * slider (0–100%), so this module bridges the two spaces through sRGB / D65 —
 * the standard path (HSV → sRGB → linear RGB → XYZ → xy and back) used when a
 * device publishes no gamut of its own.
 *
 * Protocol facts only — no SDK model imports, so app adaptors can reuse it.
 */

/** Matter wire scale for CurrentX/CurrentY and MoveToColor: coord = raw / 65536. */
export const MATTER_XY_SCALE = 65536;

/** Highest valid wire value for a CIE coordinate per the Matter spec (0..0xFEFF). */
export const MATTER_XY_MAX = 0xfeff;

/** D65 white point chromaticity — fallback when a conversion degenerates. */
const D65_WHITE_X = 0.3127;
const D65_WHITE_Y = 0.329;

/** Clamps `value` into [min, max]. */
function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** sRGB electro-optical transfer (gamma decode): display value → linear light. */
function srgbToLinear(channel: number): number {
  return channel <= 0.04045
    ? channel / 12.92
    : Math.pow((channel + 0.055) / 1.055, 2.4);
}

/** Inverse sRGB transfer (gamma encode): linear light → display value. */
function linearToSrgb(channel: number): number {
  return channel <= 0.0031308
    ? channel * 12.92
    : 1.055 * Math.pow(channel, 1 / 2.4) - 0.055;
}

/** HSV (V fixed at 1 — brightness is Level Control's job) → sRGB [0..1]. */
function hsvToRgb(hueDeg: number, satPct: number): [number, number, number] {
  const h = ((hueDeg % 360) + 360) % 360;
  const s = clamp(satPct, 0, 100) / 100;
  const c = s; // chroma = v * s with v = 1
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = 1 - c;
  let rgb: [number, number, number];
  if (h < 60) rgb = [c, x, 0];
  else if (h < 120) rgb = [x, c, 0];
  else if (h < 180) rgb = [0, c, x];
  else if (h < 240) rgb = [0, x, c];
  else if (h < 300) rgb = [x, 0, c];
  else rgb = [c, 0, x];
  return [rgb[0] + m, rgb[1] + m, rgb[2] + m];
}

/** sRGB [0..1] → HSV hue (deg) and saturation (%). */
function rgbToHueSaturation(
  r: number,
  g: number,
  b: number
): { hue: number; saturation: number } {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  if (max <= 0 || delta <= 0) {
    return { hue: 0, saturation: 0 };
  }
  let hue: number;
  if (max === r) hue = 60 * (((g - b) / delta) % 6);
  else if (max === g) hue = 60 * ((b - r) / delta + 2);
  else hue = 60 * ((r - g) / delta + 4);
  if (hue < 0) hue += 360;
  return { hue, saturation: (delta / max) * 100 };
}

/** D65 white on the Matter wire — the result for degenerate or invalid input. */
function matterWhitePoint(): { x: number; y: number } {
  return {
    x: Math.round(D65_WHITE_X * MATTER_XY_SCALE),
    y: Math.round(D65_WHITE_Y * MATTER_XY_SCALE),
  };
}

/**
 * Converts UI hue/saturation to Matter wire CIE coordinates.
 * @param hueDeg - Hue in degrees (0–360).
 * @param satPct - Saturation in percent (0–100).
 * @returns `CurrentX`/`CurrentY`-scaled coordinates for `MoveToColor`. Non-finite
 * input (`NaN`, `±Infinity`) yields the D65 white point.
 */
export function hueSaturationToMatterXy(
  hueDeg: number,
  satPct: number
): { x: number; y: number } {
  if (!Number.isFinite(hueDeg) || !Number.isFinite(satPct)) {
    return matterWhitePoint();
  }
  const [r, g, b] = hsvToRgb(hueDeg, satPct).map(srgbToLinear) as [
    number,
    number,
    number,
  ];
  // Linear sRGB → CIE XYZ (D65).
  const X = 0.4124 * r + 0.3576 * g + 0.1805 * b;
  const Y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const Z = 0.0193 * r + 0.1192 * g + 0.9505 * b;
  const sum = X + Y + Z;
  const cieX = sum > 0 ? X / sum : D65_WHITE_X;
  const cieY = sum > 0 ? Y / sum : D65_WHITE_Y;
  return {
    x: clamp(Math.round(cieX * MATTER_XY_SCALE), 0, MATTER_XY_MAX),
    y: clamp(Math.round(cieY * MATTER_XY_SCALE), 0, MATTER_XY_MAX),
  };
}

/**
 * Converts Matter wire CIE coordinates back to UI hue/saturation.
 * @param rawX - `CurrentX` attribute value (0..0xFEFF).
 * @param rawY - `CurrentY` attribute value (0..0xFEFF).
 * @returns Hue in whole degrees (0–360) and saturation in whole percent (0–100).
 * Non-finite input (`NaN`, `±Infinity`) and a zero-luminance chromaticity both
 * yield `{ hue: 0, saturation: 0 }` — never `NaN`.
 */
export function matterXyToHueSaturation(
  rawX: number,
  rawY: number
): { hue: number; saturation: number } {
  const numericX = Number(rawX);
  const numericY = Number(rawY);
  if (!Number.isFinite(numericX) || !Number.isFinite(numericY)) {
    return { hue: 0, saturation: 0 };
  }
  const cieX = clamp(numericX, 0, MATTER_XY_MAX) / MATTER_XY_SCALE;
  const cieY = clamp(numericY, 0, MATTER_XY_MAX) / MATTER_XY_SCALE;
  if (cieY <= 0) {
    return { hue: 0, saturation: 0 };
  }
  // xyY → XYZ with Y (luminance) normalized to 1 — chromaticity only.
  const X = cieX / cieY;
  const Y = 1;
  const Z = (1 - cieX - cieY) / cieY;
  // CIE XYZ → linear sRGB (D65).
  let r = 3.2406 * X - 1.5372 * Y - 0.4986 * Z;
  let g = -0.9689 * X + 1.8758 * Y + 0.0415 * Z;
  let b = 0.0557 * X - 0.204 * Y + 1.057 * Z;
  // Chromaticities outside the sRGB triangle come back with a negative channel.
  // Clamping it to zero projects the color onto the sRGB gamut boundary; this
  // shifts the hue of such saturated colors (they have no exact sRGB hue) and
  // is a deliberate, cheap approximation. The peak normalisation below only
  // rescales luminance so the HSV decode reads a full-saturation color.
  r = Math.max(0, r);
  g = Math.max(0, g);
  b = Math.max(0, b);
  const peak = Math.max(r, g, b);
  if (peak > 1) {
    r /= peak;
    g /= peak;
    b /= peak;
  }
  const { hue, saturation } = rgbToHueSaturation(
    linearToSrgb(r),
    linearToSrgb(g),
    linearToSrgb(b)
  );
  return { hue: Math.round(hue), saturation: Math.round(saturation) };
}
