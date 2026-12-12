// Draws the languages I love and the OS I build on, side by side in equal columns,
// each with its official logo: assets/languages-{light,dark}.svg
//
//   bun scripts/languages.ts
import { officialLogo, roundedLogo, type Logo, type LogoName } from "./logos.ts";
import { assertFits, escapeXml, fontStyle, MODES, PALETTES, textWidth, writeSvg, type Mode } from "./theme.ts";

const ITEMS: { name: string; logo: LogoName; note: string }[] = [
  { name: "TypeScript", logo: "typescript", note: "My main language" },
  { name: "JavaScript", logo: "javascript", note: "Where it all started" },
  { name: "Kotlin", logo: "kotlin", note: "A joy to write" },
  { name: "Fedora", logo: "fedora", note: "The OS I build on" },
];

const COLUMN = 190;
const W = COLUMN * ITEMS.length;
const H = 150;
const LOGO = 48;

function row(mode: Mode, logos: Logo[]) {
  const p = PALETTES[mode];
  const columns = ITEMS.map((item, i) => {
    assertFits(item.name, textWidth(item.name, 22), COLUMN - 20);
    assertFits(item.note, textWidth(item.note, 12), COLUMN - 20);
    const cx = COLUMN * i + COLUMN / 2;
    return `<g class="col" style="animation-delay:${i * 110}ms">
${roundedLogo(logos[i]!, cx - LOGO / 2, 16, LOGO)}
<text x="${cx}" y="98" font-size="22" fill="${p.text}" text-anchor="middle">${escapeXml(item.name)}</text>
<text x="${cx}" y="122" font-size="12" fill="${p.muted}" text-anchor="middle">${escapeXml(item.note)}</text>
</g>`;
  }).join("\n");

  // thin dividers between the columns
  const dividers = ITEMS.slice(1)
    .map((_, i) => `<line x1="${COLUMN * (i + 1)}" x2="${COLUMN * (i + 1)}" y1="30" y2="${H - 30}" stroke="${p.border}"/>`)
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${ITEMS.map((item) => item.name).join(", ")}">
${fontStyle}
<style>
  .col { animation: rise .5s ease-out backwards; }
  @keyframes rise { from { opacity: 0; transform: translateY(6px); } }
</style>
${dividers}
${columns}
</svg>`;
}

const logos = await Promise.all(ITEMS.map((item) => officialLogo(item.logo)));
for (const mode of MODES) await writeSvg(`assets/languages-${mode}.svg`, row(mode, logos));
