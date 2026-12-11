// Draws the three languages I love, side by side in equal columns:
//   assets/languages-{light,dark}.svg
//
//   bun scripts/languages.ts
import { assertFits, brandTone, escapeXml, FONTS, MODES, PALETTES, round, textWidth, writeSvg, type Mode } from "./theme.ts";

const LANGUAGES = [
  { name: "TypeScript", icon: "typescript", note: "My main language" },
  { name: "JavaScript", icon: "javascript", note: "Where it all started" },
  { name: "Kotlin", icon: "kotlin", note: "A joy to write" },
] as const;

const COLUMN = 220;
const W = COLUMN * LANGUAGES.length;
const H = 150;
const LOGO = 44;

async function fetchIcon(slug: string) {
  const svg = await (await fetch(`https://cdn.simpleicons.org/${slug}`)).text();
  const path = svg.match(/<path[^>]* d="([^"]+)"/)?.[1];
  const color = svg.match(/fill="(#[0-9A-Fa-f]{6})"/)?.[1];
  if (!path || !color) throw new Error(`Couldn't read the "${slug}" icon`);
  return { path, color };
}

function row(mode: Mode, icons: { path: string; color: string }[]) {
  const p = PALETTES[mode];
  const columns = LANGUAGES.map((language, i) => {
    assertFits(language.name, textWidth(language.name, 22, "serif"), COLUMN - 24);
    assertFits(language.note, textWidth(language.note, 13), COLUMN - 24);
    const cx = COLUMN * i + COLUMN / 2;
    const icon = icons[i]!;
    return `<g class="col" style="animation-delay:${i * 120}ms">
<path transform="translate(${cx - LOGO / 2} 18) scale(${round(LOGO / 24)})" d="${icon.path}" fill="${brandTone(icon.color, mode)}"/>
<text x="${cx}" y="98" font-family="${FONTS.serif}" font-size="22" fill="${p.text}" text-anchor="middle">${escapeXml(language.name)}</text>
<text x="${cx}" y="122" font-family="${FONTS.sans}" font-size="13" fill="${p.muted}" text-anchor="middle">${escapeXml(language.note)}</text>
</g>`;
  }).join("\n");

  // thin dividers between the columns
  const dividers = LANGUAGES.slice(1)
    .map((_, i) => `<line x1="${COLUMN * (i + 1)}" x2="${COLUMN * (i + 1)}" y1="30" y2="${H - 30}" stroke="${p.border}"/>`)
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${LANGUAGES.map((l) => l.name).join(", ")}">
<style>
  .col { animation: rise .5s ease-out backwards; }
  @keyframes rise { from { opacity: 0; transform: translateY(6px); } }
</style>
${dividers}
${columns}
</svg>`;
}

const icons = await Promise.all(LANGUAGES.map((l) => fetchIcon(l.icon)));
for (const mode of MODES) await writeSvg(`assets/languages-${mode}.svg`, row(mode, icons));
