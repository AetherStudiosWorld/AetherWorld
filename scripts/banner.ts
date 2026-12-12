// Draws the profile header: assets/banner-light.svg and assets/banner-dark.svg.
// A calm, warm banner with a serif name and code symbols drifting slowly upward.
//
//   bun scripts/banner.ts
import { assertFits, escapeXml, FONTS, MODES, PALETTES, round, seededRandom, textWidth, writeSvg, type Palette } from "./theme.ts";

const W = 1280;
const H = 320;
/** Text never comes closer than this to the left and right edges */
const SAFE_WIDTH = W - 160;

const CONTENT = {
  kicker: "HELLO, I'M",
  name: "Aether-Studios",
  // en spaces: SVG collapses repeated regular spaces
  languages: "TypeScript\u2002·\u2002JavaScript\u2002·\u2002Kotlin",
  platforms: "WEB\u2002·\u2002MOBILE\u2002·\u2002DESKTOP\u2002·\u2002SERVER",
};

const GLYPHS = ["{ }", "=>", "</>", "fun", "val", "<T>", "?.", "async", "::", "const", "( )", "[ ]"];

/** Width of a line with extra letter spacing */
const spacedWidth = (text: string, size: number, spacing: number, font: keyof typeof FONTS) =>
  textWidth(text, size, font) + spacing * [...text].length;

function driftingGlyphs(p: Palette) {
  const random = seededRandom(11);
  return Array.from({ length: 22 }, () => {
    const x = round(40 + random() * (W - 80));
    const size = round(13 + random() * 9);
    const duration = round(22 + random() * 18);
    const delay = round(random() * duration);
    const sway = round((random() - 0.5) * 50);
    const glyph = escapeXml(GLYPHS[Math.floor(random() * GLYPHS.length)]!);
    return `<text x="${x}" y="0" font-size="${size}" fill="${p.faint}" opacity="${round(0.25 + random() * 0.25)}">${glyph}<animateTransform attributeName="transform" type="translate" values="0 ${H + 20}; ${sway} -20" dur="${duration}s" begin="-${delay}s" repeatCount="indefinite"/></text>`;
  }).join("\n");
}

function banner(p: Palette) {
  const lines = [
    { text: CONTENT.kicker, size: 15, spacing: 5, font: "sans" as const },
    { text: CONTENT.name, size: 76, spacing: 0, font: "serif" as const },
    { text: CONTENT.languages, size: 22, spacing: 0, font: "sans" as const },
    { text: CONTENT.platforms, size: 13, spacing: 4, font: "sans" as const },
  ];
  for (const l of lines) assertFits(l.text, spacedWidth(l.text, l.size, l.spacing, l.font), SAFE_WIDTH);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Hello, I'm Aether-Studios: TypeScript, JavaScript and Kotlin developer">
<defs>
  <radialGradient id="warm-left"><stop offset="0" stop-color="${p.manilla}" stop-opacity="0.7"/><stop offset="1" stop-color="${p.manilla}" stop-opacity="0"/></radialGradient>
  <radialGradient id="warm-right"><stop offset="0" stop-color="${p.kraft}" stop-opacity="0.35"/><stop offset="1" stop-color="${p.kraft}" stop-opacity="0"/></radialGradient>
  <clipPath id="frame"><rect width="${W}" height="${H}" rx="20"/></clipPath>
</defs>
<g clip-path="url(#frame)" font-family="${FONTS.mono}">
  <rect width="${W}" height="${H}" fill="${p.background}"/>
  <circle cx="180" cy="40" r="300" fill="url(#warm-left)"><animate attributeName="r" values="280;330;280" dur="12s" repeatCount="indefinite"/></circle>
  <circle cx="1120" cy="300" r="300" fill="url(#warm-right)"><animate attributeName="r" values="320;270;320" dur="14s" repeatCount="indefinite"/></circle>
  ${driftingGlyphs(p)}
</g>
<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="20" fill="none" stroke="${p.border}"/>
<g text-anchor="middle">
  <text x="640" y="104" font-family="${FONTS.sans}" font-size="15" font-weight="600" letter-spacing="5" fill="${p.accent}">${CONTENT.kicker}</text>
  <text x="640" y="182" font-family="${FONTS.serif}" font-size="76" fill="${p.text}">${CONTENT.name}</text>
  <path d="M584 206 H696" stroke="${p.accent}" stroke-width="3" stroke-linecap="round" stroke-dasharray="112">
    <animate attributeName="stroke-dashoffset" from="112" to="0" dur="1.4s" fill="freeze"/>
  </path>
  <text x="640" y="248" font-family="${FONTS.sans}" font-size="22" fill="${p.muted}">${CONTENT.languages}</text>
  <text x="640" y="282" font-family="${FONTS.sans}" font-size="13" letter-spacing="4" fill="${p.faint}">${CONTENT.platforms}</text>
</g>
</svg>`;
}

for (const mode of MODES) await writeSvg(`assets/banner-${mode}.svg`, banner(PALETTES[mode]));
