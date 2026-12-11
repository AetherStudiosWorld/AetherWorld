// Draws one card per language with its frameworks and tools, each with its own logo:
//   assets/stack-{typescript,javascript,kotlin}-{light,dark}.svg
//
// Logos come from Simple Icons (https://simpleicons.org) and are embedded, so the cards
// render without any service. Brand colours are kept but toned down to fit the palette.
//
//   bun scripts/stack.ts
import { logoImage, officialLogo, type LogoName } from "./logos.ts";
import { assertFits, brandTone, escapeXml, FONTS, MODES, PALETTES, round, textWidth, writeSvg, type Mode } from "./theme.ts";

// ---------- Data ----------
interface Tech {
  name: string;
  /** Simple Icons slug */
  icon: string;
}

interface Section {
  title: string;
  items: Tech[];
}

interface Language {
  id: string;
  name: string;
  /** Official full-colour logo for the header */
  logo: LogoName;
  tagline: string;
  sections: Section[];
}

/** "Name:slug" pairs keep the lists below short and easy to scan */
const techs = (...pairs: string[]): Tech[] =>
  pairs.map((pair) => {
    const [name, icon] = pair.split(":") as [string, string];
    return { name, icon };
  });

const LANGUAGES: Language[] = [
  {
    id: "typescript",
    name: "TypeScript",
    logo: "typescript",
    tagline: "My main language, on every platform",
    sections: [
      { title: "Web", items: techs("Angular:angular", "React:react", "Next.js:nextdotjs", "Remix:remix", "Vue:vuedotjs", "Nuxt:nuxt", "Svelte:svelte", "SolidJS:solid", "Qwik:qwik", "Astro:astro") },
      { title: "Mobile", items: techs("React Native:react", "Expo:expo", "Ionic:ionic", "Capacitor:capacitor") },
      { title: "Desktop", items: techs("Electron:electron", "Tauri:tauri") },
      { title: "Server", items: techs("NestJS:nestjs", "Express:express", "Fastify:fastify", "Hono:hono", "tRPC:trpc", "GraphQL:graphql", "Apollo:apollographql") },
      { title: "Data", items: techs("Prisma:prisma", "Drizzle:drizzle", "TypeORM:typeorm", "Zod:zod") },
      {
        title: "UI & state",
        items: techs("Tailwind CSS:tailwindcss", "MUI:mui", "Chakra UI:chakraui", "shadcn/ui:shadcnui", "Redux:redux", "TanStack Query:reactquery", "React Hook Form:reacthookform", "Framer Motion:framer"),
      },
      { title: "Tooling", items: techs("Node.js:nodedotjs", "Bun:bun", "Deno:deno", "Vite:vite", "Vitest:vitest", "Jest:jest", "Storybook:storybook", "Nx:nx", "Turborepo:turborepo") },
    ],
  },
  {
    id: "javascript",
    name: "JavaScript",
    logo: "javascript",
    tagline: "The language of the web, and where it all started",
    sections: [
      { title: "Libraries", items: techs("jQuery:jquery", "Three.js:threedotjs", "D3:d3", "Chart.js:chartdotjs", "Alpine.js:alpinedotjs", "Socket.IO:socketdotio", "Lodash:lodash") },
      { title: "Runtime", items: techs("Node.js:nodedotjs", "Express:express", "npm:npm", "pnpm:pnpm", "Yarn:yarn") },
      { title: "Tooling", items: techs("Webpack:webpack", "Babel:babel", "Vite:vite", "ESLint:eslint", "Prettier:prettier", "Mocha:mocha", "Jest:jest") },
    ],
  },
  {
    id: "kotlin",
    name: "Kotlin",
    logo: "kotlin",
    tagline: "Concise, safe and a joy to write",
    sections: [
      { title: "Android", items: techs("Android:android", "Jetpack Compose:jetpackcompose", "Android Studio:androidstudio", "Firebase:firebase") },
      { title: "Multiplatform", items: techs("Kotlin Multiplatform:kotlin", "Compose Multiplatform:jetpackcompose") },
      { title: "Server", items: techs("Ktor:ktor", "Spring Boot:springboot") },
      { title: "Tooling", items: techs("Gradle:gradle", "IntelliJ IDEA:intellijidea", "JUnit 5:junit5", "SQLite:sqlite") },
    ],
  },
];

// ---------- Layout (px) ----------
// Everything is centred: the logo and title on top, then each section's label
// with its chips in balanced, centred rows below.
const W = 880;
const CX = W / 2;
const PAD = 32;
const CHIPS_W = W - 2 * PAD;
const LOGO = 36;
const CHIP_H = 30;
const CHIP_PAD = 12;
const ICON = 14;
const ICON_GAP = 7;
const FONT_SIZE = 12.5;
const GAP_X = 7;
const GAP_Y = 8;
const LABEL_H = 24;
const SECTION_GAP = 22;
/** Baselines of the header lines, and where the first section starts */
const HEADER = { name: PAD + LOGO + 34, tagline: PAD + LOGO + 56, count: PAD + LOGO + 78, divider: PAD + LOGO + 96 };
const SECTIONS_TOP = HEADER.divider + SECTION_GAP;

/**
 * Room for a chip's label. Real fonts (Segoe UI, DejaVu, Noto, Cantarell…) measured about
 * 10% narrower than the safe estimate, so chips use 92% of it: snug, but never too tight.
 * The label is centred in this room, so whatever the font, it sits evenly in the chip.
 */
const labelWidth = (tech: Tech) => textWidth(tech.name, FONT_SIZE) * 0.92;
const chipWidth = (tech: Tech) => Math.ceil(CHIP_PAD + ICON + ICON_GAP + labelWidth(tech) + CHIP_PAD);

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
 * but narrow the limit until they're as even as possible, so no chip sits alone on a row.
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

interface Placed {
  tech: Tech;
  x: number;
  y: number;
  w: number;
}

function layout(language: Language) {
  const chips: Placed[] = [];
  const labels: { title: string; y: number }[] = [];
  let y = SECTIONS_TOP;
  for (const section of language.sections) {
    labels.push({ title: section.title, y });
    y += LABEL_H;
    const widths = section.items.map((tech) => {
      const w = chipWidth(tech);
      assertFits(tech.name, w, CHIPS_W);
      return w;
    });
    for (const row of balancedRows(widths)) {
      const rowWidth = row.reduce((sum, i) => sum + widths[i]!, 0) + GAP_X * (row.length - 1);
      let x = CX - rowWidth / 2;
      for (const i of row) {
        chips.push({ tech: section.items[i]!, x: round(x), y, w: widths[i]! });
        x += widths[i]! + GAP_X;
      }
      y += CHIP_H + GAP_Y;
    }
    y += SECTION_GAP - GAP_Y;
  }
  return { chips, labels, height: y - SECTION_GAP + PAD };
}

// ---------- Icons ----------
interface Icon {
  path: string;
  color: string;
}

async function fetchIcon(slug: string): Promise<Icon> {
  const res = await fetch(`https://cdn.simpleicons.org/${slug}`);
  if (!res.ok) throw new Error(`Simple Icons has no "${slug}" (${res.status})`);
  const svg = await res.text();
  const path = svg.match(/<path[^>]* d="([^"]+)"/)?.[1];
  const color = svg.match(/fill="(#[0-9A-Fa-f]{6})"/)?.[1];
  if (!path || !color) throw new Error(`Couldn't read the "${slug}" icon`);
  return { path, color };
}

async function loadIcons() {
  const slugs = new Set(LANGUAGES.flatMap((l) => l.sections.flatMap((s) => s.items.map((i) => i.icon))));
  return new Map(await Promise.all([...slugs].map(async (slug) => [slug, await fetchIcon(slug)] as const)));
}

// ---------- Drawing ----------
function card(language: Language, mode: Mode, icons: Map<string, Icon>, logo: string) {
  const p = PALETTES[mode];
  const { chips, labels, height } = layout(language);
  const count = language.sections.reduce((n, s) => n + s.items.length, 0);
  const countLabel = `${count} FRAMEWORKS & TOOLS`;
  assertFits(language.name, textWidth(language.name, 28, "serif"), CHIPS_W);
  assertFits(language.tagline, textWidth(language.tagline, 14), CHIPS_W);

  const sectionLabels = labels
    .map(
      (l, i) => `${i ? `<line x1="${PAD}" x2="${W - PAD}" y1="${l.y - SECTION_GAP / 2}" y2="${l.y - SECTION_GAP / 2}" stroke="${p.border}"/>` : ""}
<text x="${CX}" y="${l.y + 12}" font-family="${FONTS.sans}" font-size="11" font-weight="600" letter-spacing="1.6" fill="${p.faint}" text-anchor="middle">${escapeXml(l.title.toUpperCase())}</text>`,
    )
    .join("\n");

  const chipMarkup = chips
    .map((c, i) => {
      const icon = icons.get(c.tech.icon)!;
      return `<g class="chip" style="animation-delay:${i * 18}ms" transform="translate(${c.x} ${c.y})">
<rect x="0.5" y="0.5" width="${c.w - 1}" height="${CHIP_H - 1}" rx="${CHIP_H / 2}" fill="${p.surface}" stroke="${p.border}"/>
<path transform="translate(${CHIP_PAD} ${(CHIP_H - ICON) / 2}) scale(${round(ICON / 24)})" d="${icon.path}" fill="${brandTone(icon.color, mode)}"/>
<text x="${round(CHIP_PAD + ICON + ICON_GAP + labelWidth(c.tech) / 2)}" y="${CHIP_H / 2 + 4.3}" font-family="${FONTS.sans}" font-size="${FONT_SIZE}" fill="${p.text}" text-anchor="middle">${escapeXml(c.tech.name)}</text>
</g>`;
    })
    .join("\n");

  const names = language.sections.flatMap((s) => s.items.map((i) => i.name));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${height}" width="${W}" height="${height}" role="img" aria-label="${escapeXml(`${language.name}: ${names.join(", ")}`)}">
<style>
  .chip { animation: rise .45s ease-out backwards; }
  @keyframes rise { from { opacity: 0; transform: translateY(5px); } }
</style>
<rect x="0.5" y="0.5" width="${W - 1}" height="${height - 1}" rx="18" fill="${p.background}" stroke="${p.border}"/>
${logoImage(logo, CX - LOGO / 2, PAD, LOGO)}
<g text-anchor="middle">
  <text x="${CX}" y="${HEADER.name}" font-family="${FONTS.serif}" font-size="28" fill="${p.text}">${language.name}</text>
  <text x="${CX}" y="${HEADER.tagline}" font-family="${FONTS.sans}" font-size="14" fill="${p.muted}">${escapeXml(language.tagline)}</text>
  <text x="${CX}" y="${HEADER.count}" font-family="${FONTS.sans}" font-size="10.5" font-weight="600" letter-spacing="1.6" fill="${p.accent}">${escapeXml(countLabel)}</text>
</g>
<line x1="${PAD}" x2="${W - PAD}" y1="${HEADER.divider}" y2="${HEADER.divider}" stroke="${p.border}"/>
${sectionLabels}
${chipMarkup}
</svg>`;
}

const icons = await loadIcons();
for (const language of LANGUAGES) {
  const logo = await officialLogo(language.logo);
  for (const mode of MODES) await writeSvg(`assets/stack-${language.id}-${mode}.svg`, card(language, mode, icons, logo));
}
