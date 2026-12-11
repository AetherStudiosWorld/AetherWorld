// Draws the tech stack card: assets/stack-light.svg and assets/stack-dark.svg.
// Logos come from Simple Icons and are embedded, so the card needs no service to render.
// Chips flow into rows that always fit the card, however long the list gets.
//
//   bun scripts/stack.ts
import { assertFits, escapeXml, FONTS, MODES, PALETTES, round, textWidth, writeSvg, type Palette } from "./theme.ts";

interface Tech {
  name: string;
  /** Simple Icons slug: https://simpleicons.org */
  icon: string;
}

interface Group {
  title: string;
  /** Drawn with the accent colour */
  highlight?: boolean;
  items: Tech[];
}

const t = (name: string, icon: string): Tech => ({ name, icon });

const STACK: Group[] = [
  { title: "Languages", highlight: true, items: [t("TypeScript", "typescript"), t("JavaScript", "javascript"), t("Kotlin", "kotlin")] },
  {
    title: "Web",
    items: [t("Angular", "angular"), t("React", "react"), t("Next.js", "nextdotjs"), t("Vue", "vuedotjs"), t("Nuxt", "nuxt"), t("Svelte", "svelte"), t("Astro", "astro"), t("Tailwind CSS", "tailwindcss")],
  },
  {
    title: "Mobile",
    items: [t("React Native", "react"), t("Expo", "expo"), t("Ionic", "ionic"), t("Capacitor", "capacitor"), t("Android", "android"), t("Jetpack Compose", "jetpackcompose")],
  },
  {
    title: "Server",
    items: [t("Node.js", "nodedotjs"), t("NestJS", "nestjs"), t("Express", "express"), t("Fastify", "fastify"), t("GraphQL", "graphql"), t("tRPC", "trpc"), t("Prisma", "prisma"), t("Ktor", "ktor")],
  },
  { title: "Desktop", items: [t("Electron", "electron"), t("Tauri", "tauri")] },
  {
    title: "Tooling",
    items: [t("Bun", "bun"), t("Deno", "deno"), t("Vite", "vite"), t("Redux", "redux"), t("Jest", "jest"), t("Vitest", "vitest"), t("Gradle", "gradle"), t("Git", "git")],
  },
];

// ---------- Layout (px) ----------
const W = 880;
const PAD = 32;
const LABEL_W = 116;
const CHIPS_X = PAD + LABEL_W;
const CHIPS_W = W - CHIPS_X - PAD;
const CHIP_H = 32;
const CHIP_PAD = 13;
const ICON = 15;
const ICON_GAP = 8;
const FONT_SIZE = 13;
const GAP_X = 8;
const GAP_Y = 10;
const GROUP_GAP = 22;
const HEADER_H = 92;

const chipWidth = (tech: Tech) => CHIP_PAD + ICON + ICON_GAP + textWidth(tech.name, FONT_SIZE) + CHIP_PAD;

interface PlacedChip {
  tech: Tech;
  x: number;
  y: number;
  w: number;
  highlight: boolean;
}

/** Splits widths into rows no wider than `limit`, filling each row as far as it goes */
function fillRows(widths: number[], limit: number) {
  const rows: number[][] = [[]];
  let x = 0;
  widths.forEach((w, i) => {
    if (x > 0 && x + w > limit) {
      rows.push([]);
      x = 0;
    }
    rows.at(-1)!.push(i);
    x += w + GAP_X;
  });
  return rows;
}

/**
 * Balanced rows, like CSS `text-wrap: balance`: keep the fewest rows the chips need,
 * but narrow the limit until they're as even as possible, so no chip is left alone on a row.
 */
function balancedRows(widths: number[]) {
  const count = fillRows(widths, CHIPS_W).length;
  let best = fillRows(widths, CHIPS_W);
  for (let limit = CHIPS_W - 4; limit > 0; limit -= 4) {
    const rows = fillRows(widths, limit);
    if (rows.length > count) break;
    best = rows;
  }
  return best;
}

/** Places each group's chips in balanced rows, below a label on the left */
function layout() {
  const chips: PlacedChip[] = [];
  const groups: { title: string; y: number }[] = [];
  let y = HEADER_H;
  for (const group of STACK) {
    groups.push({ title: group.title, y });
    const widths = group.items.map((tech) => {
      const w = Math.ceil(chipWidth(tech));
      assertFits(tech.name, w, CHIPS_W);
      return w;
    });
    for (const row of balancedRows(widths)) {
      let x = 0;
      for (const i of row) {
        chips.push({ tech: group.items[i]!, x: CHIPS_X + x, y, w: widths[i]!, highlight: !!group.highlight });
        x += widths[i]! + GAP_X;
      }
      y += CHIP_H + GAP_Y;
    }
    y += GROUP_GAP - GAP_Y;
  }
  return { chips, groups, height: y - GROUP_GAP + PAD };
}

async function loadIcons() {
  const slugs = [...new Set(STACK.flatMap((g) => g.items.map((i) => i.icon)))];
  const entries = await Promise.all(
    slugs.map(async (slug) => {
      const res = await fetch(`https://cdn.simpleicons.org/${slug}`);
      if (!res.ok) throw new Error(`Simple Icons has no "${slug}" (${res.status})`);
      const d = (await res.text()).match(/<path[^>]* d="([^"]+)"/)?.[1];
      if (!d) throw new Error(`Couldn't read the "${slug}" icon`);
      return [slug, d] as const;
    }),
  );
  return new Map(entries);
}

function card(p: Palette, icons: Map<string, string>) {
  const { chips, groups, height } = layout();

  const labels = groups
    .map(
      (g, i) =>
        `${i ? `<line x1="${PAD}" x2="${W - PAD}" y1="${g.y - GROUP_GAP / 2}" y2="${g.y - GROUP_GAP / 2}" stroke="${p.border}"/>` : ""}
<text x="${PAD}" y="${g.y + CHIP_H / 2 + 4}" font-family="${FONTS.sans}" font-size="11" font-weight="600" letter-spacing="1.6" fill="${p.faint}">${g.title.toUpperCase()}</text>`,
    )
    .join("\n");

  const body = chips
    .map((c, i) => {
      const tint = c.highlight ? p.accent : p.muted;
      const scale = round(ICON / 24);
      return `<g class="chip" style="animation-delay:${i * 25}ms" transform="translate(${c.x} ${c.y})">
<rect x="0.5" y="0.5" width="${c.w - 1}" height="${CHIP_H - 1}" rx="${CHIP_H / 2}" fill="${p.surface}" stroke="${c.highlight ? p.accent : p.border}"/>
<path transform="translate(${CHIP_PAD} ${(CHIP_H - ICON) / 2}) scale(${scale})" d="${icons.get(c.tech.icon)}" fill="${tint}"/>
<text x="${CHIP_PAD + ICON + ICON_GAP}" y="${CHIP_H / 2 + 4.5}" font-family="${FONTS.sans}" font-size="${FONT_SIZE}" fill="${p.text}">${escapeXml(c.tech.name)}</text>
</g>`;
    })
    .join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${height}" width="${W}" height="${height}" role="img" aria-label="Tech stack: ${escapeXml(STACK.flatMap((g) => g.items.map((i) => i.name)).join(", "))}">
<style>
  .chip { animation: rise .5s ease-out backwards; }
  @keyframes rise { from { opacity: 0; transform: translateY(6px); } }
</style>
<rect x="0.5" y="0.5" width="${W - 1}" height="${height - 1}" rx="18" fill="${p.background}" stroke="${p.border}"/>
<text x="${PAD}" y="50" font-family="${FONTS.serif}" font-size="24" fill="${p.text}">What I build with</text>
<text x="${PAD}" y="73" font-family="${FONTS.sans}" font-size="13" fill="${p.muted}">TypeScript on every platform, from Angular to React Native and Expo, plus Kotlin.</text>
${labels}
${body}
</svg>`;
}

// the chips are drawn after the CSS rule above, so the stagger works with `backwards`;
// static renderers simply show the final state
const icons = await loadIcons();
for (const mode of MODES) await writeSvg(`assets/stack-${mode}.svg`, card(PALETTES[mode], icons));
