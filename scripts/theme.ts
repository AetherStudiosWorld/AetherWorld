// Shared look for every generated image: a warm, calm palette (ivory, clay, kraft),
// serif headings, and helpers that keep text inside its box.

export type Mode = "light" | "dark";

export interface Palette {
  background: string;
  surface: string;
  border: string;
  text: string;
  muted: string;
  faint: string;
  /** Clay: the main accent */
  accent: string;
  /** Kraft and manilla: soft secondary tones */
  kraft: string;
  manilla: string;
  /** Warm, low-saturation series for charts */
  series: readonly string[];
}

export const PALETTES: Record<Mode, Palette> = {
  light: {
    background: "#FAF9F5",
    surface: "#F0EEE6",
    border: "#E3DFD3",
    text: "#1F1E1D",
    muted: "#5E5D59",
    faint: "#A8A59B",
    accent: "#C96442",
    kraft: "#D4A27F",
    manilla: "#EBDBBC",
    series: ["#C96442", "#D4A27F", "#8B8778", "#A9583E", "#E1C59E", "#6F8A80"],
  },
  dark: {
    background: "#1F1E1D",
    surface: "#262624",
    border: "#3A3936",
    text: "#F0EEE6",
    muted: "#B7B3A8",
    faint: "#7D7A72",
    accent: "#D97757",
    kraft: "#D4A27F",
    manilla: "#5C4D3F",
    series: ["#D97757", "#D4A27F", "#A6A196", "#E89A7D", "#C9B08A", "#8DA79D"],
  },
};

export const MODES: readonly Mode[] = ["light", "dark"];

export const FONTS = {
  serif: "Georgia, 'Iowan Old Style', 'Palatino Linotype', 'Book Antiqua', 'DejaVu Serif', serif",
  sans: "system-ui, -apple-system, 'Segoe UI', Ubuntu, 'Helvetica Neue', Arial, sans-serif",
  mono: "ui-monospace, 'SF Mono', 'Cascadia Code', 'JetBrains Mono', Menlo, Consolas, monospace",
} as const;

/**
 * Upper bound for the width of a line of text, in px.
 *
 * SVG images can't measure text and the font differs per viewer (Georgia on macOS and
 * Windows, DejaVu on Linux, which is wider), so this errs on the wide side: if a label
 * fits by this estimate, it fits everywhere.
 */
export function textWidth(text: string, fontSize: number, font: keyof typeof FONTS = "sans") {
  const em = font === "mono" ? 0.62 : font === "serif" ? 0.6 : 0.58;
  let units = 0;
  for (const ch of text) {
    if (/[ilI.,:;'|!]/.test(ch)) units += 0.45;
    else if (/[mwMW@]/.test(ch)) units += 1.35;
    else if (/[A-Z0-9]/.test(ch)) units += 1.12;
    else units += 1;
  }
  return units * em * fontSize;
}

/** Fails the build instead of publishing an image where text spills out of its box */
export function assertFits(label: string, width: number, maxWidth: number) {
  if (width > maxWidth) {
    throw new Error(`"${label}" needs ${Math.ceil(width)}px but only ${Math.floor(maxWidth)}px are available`);
  }
}

export const escapeXml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Rounds coordinates so the SVGs stay small and diff-friendly */
export const round = (n: number) => Math.round(n * 10) / 10;

/** Small seeded random number generator, so regenerated images don't change for no reason */
export function seededRandom(seed: number) {
  let s = seed % 2147483647 || 1;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

// ---------- Colour ----------
type Hsl = { h: number; s: number; l: number };

function hexToHsl(hex: string): Hsl {
  const n = parseInt(hex.replace("#", ""), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => v / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s, l };
}

function hslToHex({ h, s, l }: Hsl) {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const channel = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return `#${[0, 8, 4].map((n) => Math.round(channel(n) * 255).toString(16).padStart(2, "0")).join("")}`.toUpperCase();
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/**
 * A brand colour, calmed down to sit in the palette: the hue is kept, neon saturation is
 * toned down and the lightness is pulled into a range that reads well on this mode's
 * background. Black and white logos (no real hue) take the text colour instead.
 */
export function brandTone(hex: string, mode: Mode) {
  const c = hexToHsl(hex);
  if (c.s < 0.15 || c.l < 0.12 || c.l > 0.94) return PALETTES[mode].text;
  // yellows turn olive when darkened, so on light backgrounds they stay a warm gold
  const yellow = mode === "light" && c.h >= 38 && c.h <= 70;
  const [minL, maxL] = mode === "light" ? [0.3, yellow ? 0.5 : 0.48] : [0.6, 0.74];
  const maxS = yellow ? 0.78 : 0.62;
  return hslToHex({ h: yellow ? Math.min(c.h, 44) : c.h, s: Math.min(c.s, maxS), l: clamp(c.l, minL, maxL) });
}

/** Writes an SVG next to the repo root and reports its size */
export async function writeSvg(path: string, svg: string) {
  const compact = svg.replace(/\n\s*/g, "\n").trim();
  await Bun.write(new URL(`../${path}`, import.meta.url), compact + "\n");
  console.log(`  ${path.padEnd(28)} ${(compact.length / 1024).toFixed(1)} KB`);
}
