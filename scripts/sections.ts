// Draws the profile's sections, each in light and dark:
//   assets/heading-{id}-*.svg   section titles (GitHub can't set README text in another font)
//   assets/about-*.svg          who I am
//   assets/build-*.svg          what I build: web, mobile, desktop, server
//   assets/setup-*.svg          my setup, as a fastfetch-style terminal
//   assets/process-*.svg        how I work, in four steps
//   assets/winter-night-*.svg   the featured project's highlights
//   assets/footer-*.svg         the closing card
//
//   bun scripts/sections.ts
import { officialLogo, roundedLogo } from "./logos.ts";
import { assertFits, escapeXml, fontStyle, MODES, PALETTES, round, textWidth, writeSvg, type Palette } from "./theme.ts";

// ---------- Content ----------
const HEADINGS = {
  about: "About me",
  build: "What I build",
  setup: "My setup",
  stack: "Languages & frameworks",
  process: "How I work",
  project: "Featured project",
  activity: "GitHub activity",
};

const ABOUT = {
  title: "I'm Aether-Studios",
  lines: [
    "A developer who loves building with TypeScript everywhere:",
    "web apps with Angular and React, mobile apps with React Native",
    "and Expo, desktop apps with Electron, and servers with Node.js.",
    "",
    "I care about the details: clean code, calm design",
    "and apps that feel good to use.",
  ],
};

interface Tile {
  icon: keyof typeof ICONS;
  title: string;
  lines: string[];
}

const BUILD: Tile[] = [
  { icon: "globe", title: "Web", lines: ["Angular, React", "Next.js, Vue"] },
  { icon: "phone", title: "Mobile", lines: ["React Native", "Expo, Kotlin"] },
  { icon: "monitor", title: "Desktop", lines: ["Electron", "Tauri"] },
  { icon: "server", title: "Server", lines: ["Node.js, NestJS", "Express, Ktor"] },
];

const WINTER_NIGHT: Tile[] = [
  { icon: "snow", title: "Real snow", lines: ["It settles on", "your windows"] },
  { icon: "snowman", title: "Snowman", lines: ["Roll snowballs", "and stack three"] },
  { icon: "leaf", title: "4 seasons", lines: ["Blossoms, seeds", "falling leaves"] },
  { icon: "speed", title: "60 fps", lines: ["Smooth on any", "refresh rate"] },
];

const SETUP: [string, string][] = [
  ["OS", "Fedora Linux"],
  ["Languages", "TypeScript, JavaScript, Kotlin"],
  ["Runtime", "Bun"],
  ["Desktop", "Electron"],
  ["Tests", "bun test"],
  ["Building", "Winter Night"],
];

const PROCESS = [
  { title: "Idea", lines: ["Start with what", "feels good to use"] },
  { title: "Design", lines: ["Calm colours,", "clear layout"] },
  { title: "Build", lines: ["Strict types,", "clean code"] },
  { title: "Polish", lines: ["Test it, then fix", "every detail"] },
];

const FOOTER = { title: "Make it work, then make it beautiful.", note: "Thanks for stopping by" };

// ---------- Shared drawing ----------
const W = 880;
const CX = W / 2;

/** 24 × 24 line icons */
const ICONS = {
  globe: "M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18",
  phone: "M8 2.5h8a2 2 0 012 2v15a2 2 0 01-2 2H8a2 2 0 01-2-2v-15a2 2 0 012-2zM11 18.5h2",
  monitor: "M4 4h16a1.5 1.5 0 011.5 1.5v9A1.5 1.5 0 0120 16H4a1.5 1.5 0 01-1.5-1.5v-9A1.5 1.5 0 014 4zM12 16v4M8 20.5h8",
  server: "M5 3.5h14A1.5 1.5 0 0120.5 5v4a1.5 1.5 0 01-1.5 1.5H5A1.5 1.5 0 013.5 9V5A1.5 1.5 0 015 3.5zM5 13.5h14a1.5 1.5 0 011.5 1.5v4a1.5 1.5 0 01-1.5 1.5H5A1.5 1.5 0 013.5 19v-4A1.5 1.5 0 015 13.5zM7 7h.1M7 17h.1",
  snow: "M12 2.5v19M3.8 7.2l16.4 9.6M3.8 16.8l16.4-9.6M9.5 4l2.5 2.3L14.5 4M9.5 20l2.5-2.3 2.5 2.3",
  snowman: "M12 11.5a5 5 0 100 10 5 5 0 000-10zM12 4.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7zM8.5 4.5h7M10 4.5v-2h4v2M7.2 15L3.5 12M16.8 15l3.7-3",
  leaf: "M5 19c-2-8 4-15 15-15 0 11-7 17-15 15zM3.5 21C7 15 10.500 11.500 15 9",
  speed: "M4.200 18a9 9 0 1115.600 0M12 14l4.500-5M12 14.100v-.1",
};

const icon = (name: keyof typeof ICONS, x: number, y: number, size: number, color: string) =>
  `<path transform="translate(${x} ${y}) scale(${round(size / 24)})" d="${ICONS[name]}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;

interface TextStyle {
  size: number;
  color: string;
  /** Widest the text may get (px): the build fails if it doesn't fit */
  max: number;
  anchor?: "start" | "middle";
}

function text(content: string, x: number, y: number, { size, color, max, anchor = "middle" }: TextStyle) {
  assertFits(content, textWidth(content, size), max);
  return `<text x="${round(x)}" y="${round(y)}" font-size="${size}" fill="${color}" text-anchor="${anchor}">${escapeXml(content)}</text>`;
}

function svg(width: number, height: number, label: string, body: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${escapeXml(label)}">
${fontStyle}
<style>
  .in { animation: rise .5s ease-out backwards; }
  @keyframes rise { from { opacity: 0; transform: translateY(6px); } }
</style>
${body}
</svg>`;
}

const panel = (p: Palette, x: number, y: number, w: number, h: number, rx = 18) =>
  `<rect x="${x + 0.5}" y="${y + 0.5}" width="${w - 1}" height="${h - 1}" rx="${rx}" fill="${p.background}" stroke="${p.border}"/>`;

/** Fades a group in, a little after the one before it */
const appear = (i: number, body: string) => `<g class="in" style="animation-delay:${i * 100}ms">\n${body}\n</g>`;

// ---------- Sections ----------
function heading(p: Palette, title: string) {
  const size = 26;
  const width = Math.ceil(textWidth(title, size)) + 40;
  return svg(
    width,
    58,
    title,
    `${text(title, width / 2, 32, { size, color: p.text, max: width })}
<rect x="${width / 2 - 24}" y="47" width="48" height="4" rx="2" fill="${p.accent}"/>`,
  );
}

function about(p: Palette) {
  const lineH = 26;
  const top = 104;
  const H = top + (ABOUT.lines.length - 1) * lineH + 40;
  const lines = ABOUT.lines.map((line, i) => (line ? text(line, CX, top + i * lineH, { size: 15, color: p.muted, max: W - 80 }) : ""));
  return svg(
    W,
    H,
    [ABOUT.title, ...ABOUT.lines].filter(Boolean).join(" "),
    `${panel(p, 0, 0, W, H)}
${text(ABOUT.title, CX, 58, { size: 26, color: p.text, max: W - 80 })}
${lines.join("\n")}`,
  );
}

/** Four equal cards in a row: an icon, a title and two short lines */
function tiles(p: Palette, items: Tile[], label: string) {
  const gap = 16;
  const w = (W - gap * (items.length - 1)) / items.length;
  const H = 190;
  const cards = items.map((item, i) => {
    const x = i * (w + gap);
    const cx = x + w / 2;
    const max = w - 24;
    return appear(
      i,
      `${panel(p, x, 0, w, H)}
<rect x="${cx - 24}" y="24" width="48" height="48" rx="14" fill="${p.surface}"/>
${icon(item.icon, cx - 13, 35, 26, p.accent)}
${text(item.title, cx, 106, { size: 18, color: p.text, max })}
${item.lines.map((line, n) => text(line, cx, 134 + n * 20, { size: 13, color: p.muted, max })).join("\n")}`,
    );
  });
  return svg(W, H, `${label}: ${items.map((t) => `${t.title} (${t.lines.join(" ")})`).join(", ")}`, cards.join("\n"));
}

function setup(p: Palette, fedora: string) {
  const bar = 40;
  const lineH = 27;
  const top = bar + 92;
  const keyX = 330;
  const valueX = keyX + 130;
  const H = top + SETUP.length * lineH + 44;
  const rows = SETUP.map(([key, value], i) =>
    appear(
      i + 1,
      `${text(key, keyX, top + i * lineH, { size: 15, color: p.accent, max: valueX - keyX - 12, anchor: "start" })}
${text(value, valueX, top + i * lineH, { size: 15, color: p.text, max: W - valueX - 32, anchor: "start" })}`,
    ),
  );
  const swatches = p.series.map((color, i) => `<rect x="${keyX + i * 30}" y="${H - 52}" width="22" height="22" rx="7" fill="${color}"/>`).join("");
  const prompt = "$ fastfetch";
  return svg(
    W,
    H,
    `My setup. ${SETUP.map((row) => row.join(": ")).join(". ")}`,
    `<clipPath id="window"><rect width="${W}" height="${H}" rx="18"/></clipPath>
<g clip-path="url(#window)"><rect width="${W}" height="${H}" fill="${p.background}"/><rect width="${W}" height="${bar}" fill="${p.surface}"/></g>
<line x1="0" x2="${W}" y1="${bar}" y2="${bar}" stroke="${p.border}"/>
<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="18" fill="none" stroke="${p.border}"/>
${[p.accent, p.kraft, p.faint].map((color, i) => `<circle cx="${24 + i * 20}" cy="${bar / 2}" r="6" fill="${color}"/>`).join("")}
${text("aether@fedora", CX, bar / 2 + 4.5, { size: 13, color: p.muted, max: 300 })}
${text(prompt, 32, bar + 34, { size: 15, color: p.muted, max: 260, anchor: "start" })}
<rect x="${round(32 + textWidth(prompt, 15) + 8)}" y="${bar + 21}" width="9" height="17" rx="2" fill="${p.accent}"><animate attributeName="opacity" values="1;1;0;0" keyTimes="0;.5;.5;1" dur="1.1s" repeatCount="indefinite"/></rect>
${fedora}
${text("aether@fedora", keyX, bar + 58, { size: 17, color: p.text, max: 300, anchor: "start" })}
${rows.join("\n")}
${swatches}`,
  );
}

function process(p: Palette) {
  const H = 200;
  const columnW = W / PROCESS.length;
  const cy = 54;
  const first = columnW / 2;
  const steps = PROCESS.map((step, i) => {
    const cx = columnW * (i + 0.5);
    const max = columnW - 24;
    return appear(
      i * 2,
      `<circle cx="${cx}" cy="${cy}" r="23" fill="${p.accent}"/>
${text(String(i + 1), cx, cy + 6.5, { size: 18, color: p.background, max: 40 })}
${text(step.title, cx, 112, { size: 18, color: p.text, max })}
${step.lines.map((line, n) => text(line, cx, 140 + n * 20, { size: 13, color: p.muted, max })).join("\n")}`,
    );
  });
  return svg(
    W,
    H,
    `How I work: ${PROCESS.map((s) => `${s.title}: ${s.lines.join(" ")}`).join(". ")}`,
    `${panel(p, 0, 0, W, H)}
<line x1="${first}" x2="${W - first}" y1="${cy}" y2="${cy}" stroke="${p.kraft}" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 10"/>
${steps.join("\n")}`,
  );
}

function footer(p: Palette) {
  const H = 150;
  const wave = (y: number, color: string, opacity: number, seconds: number) => {
    // one period is the card's width, so sliding by it loops without a jump
    const half = W / 4;
    let d = `M0 ${y}`;
    for (let i = 0; i < 8; i++) d += ` q${half / 2} ${i % 2 ? 16 : -16} ${half} 0`;
    return `<path d="${d} V${H} H0 Z" fill="${color}" opacity="${opacity}"><animateTransform attributeName="transform" type="translate" values="0 0;${-W} 0" dur="${seconds}s" repeatCount="indefinite"/></path>`;
  };
  return svg(
    W,
    H,
    `${FOOTER.title} ${FOOTER.note}.`,
    `<clipPath id="card"><rect width="${W}" height="${H}" rx="18"/></clipPath>
<g clip-path="url(#card)"><rect width="${W}" height="${H}" fill="${p.background}"/>
${wave(118, p.kraft, 0.35, 16)}
${wave(128, p.accent, 0.45, 11)}</g>
<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="18" fill="none" stroke="${p.border}"/>
${text(FOOTER.title, CX, 50, { size: 21, color: p.text, max: W - 60 })}
${text(FOOTER.note, CX, 80, { size: 14, color: p.muted, max: W - 60 })}`,
  );
}

const fedora = roundedLogo(await officialLogo("fedora"), 96, 112, 150);
for (const mode of MODES) {
  const p = PALETTES[mode];
  for (const [id, title] of Object.entries(HEADINGS)) await writeSvg(`assets/heading-${id}-${mode}.svg`, heading(p, title));
  await writeSvg(`assets/about-${mode}.svg`, about(p));
  await writeSvg(`assets/build-${mode}.svg`, tiles(p, BUILD, "What I build"));
  await writeSvg(`assets/setup-${mode}.svg`, setup(p, fedora));
  await writeSvg(`assets/process-${mode}.svg`, process(p));
  await writeSvg(`assets/winter-night-${mode}.svg`, tiles(p, WINTER_NIGHT, "Winter Night"));
  await writeSvg(`assets/footer-${mode}.svg`, footer(p));
}
