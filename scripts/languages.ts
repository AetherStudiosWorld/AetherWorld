// Draws the languages I love and the OS I build on, side by side in equal columns,
// each with its official logo: assets/languages-{light,dark}.svg
//
//   bun scripts/languages.ts
import { logoImage, officialLogo, type LogoName } from "./logos.ts";
import { assertFits, escapeXml, FONTS, MODES, PALETTES, textWidth, writeSvg, type Mode } from "./theme.ts";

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

function row(mode: Mode, logos: string[]) {
  const p = PALETTES[mode];
  const columns = ITEMS.map((item, i) => {
    assertFits(item.name, textWidth(item.name, 22, "serif"), COLUMN - 20);
    assertFits(item.note, textWidth(item.note, 13), COLUMN - 20);
    const cx = COLUMN * i + COLUMN / 2;
    return `<g class="col" style="animation-delay:${i * 110}ms">
${logoImage(logos[i]!, cx - LOGO / 2, 16, LOGO)}
<text x="${cx}" y="98" font-family="${FONTS.serif}" font-size="22" fill="${p.text}" text-anchor="middle">${escapeXml(item.name)}</text>
<text x="${cx}" y="122" font-family="${FONTS.sans}" font-size="13" fill="${p.muted}" text-anchor="middle">${escapeXml(item.note)}</text>
</g>`;
  }).join("\n");

  // thin dividers between the columns
  const dividers = ITEMS.slice(1)
    .map((_, i) => `<line x1="${COLUMN * (i + 1)}" x2="${COLUMN * (i + 1)}" y1="30" y2="${H - 30}" stroke="${p.border}"/>`)
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${ITEMS.map((item) => item.name).join(", ")}">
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
