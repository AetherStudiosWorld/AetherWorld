// Draws the "About me" code window: assets/about-{light,dark}.svg.
// The code is scripts/snippets/me.ts, a real file that `bun check` type checks,
// so the profile never shows code that doesn't compile.
//
//   bun scripts/code.ts
import { assertFits, escapeXml, FONTS, MODES, PALETTES, textWidth, writeSvg, type Mode, type Palette } from "./theme.ts";

const SNIPPET = "snippets/me.ts";
const FILE_NAME = "me.ts";

// ---------- Highlighting ----------
type Kind = "keyword" | "type" | "string" | "property" | "punctuation" | "plain";

const KEYWORDS = new Set(["type", "interface", "export", "const", "as", "satisfies", "readonly", "let", "function", "return"]);
const TYPES = new Set(["string", "number", "boolean", "Record"]);

/** Splits a line into coloured tokens; enough for the small, tidy snippet it draws */
function tokenize(line: string): [Kind, string][] {
  const tokens: [Kind, string][] = [];
  const pattern = /("(?:[^"\\]|\\.)*")|([A-Za-z_$][\w$]*)|(\s+)|([^\sA-Za-z_$"]+)/g;
  for (const match of line.matchAll(pattern)) {
    const [text, str, word, space] = match;
    const rest = line.slice(match.index + text.length);
    if (str) tokens.push(["string", text]);
    else if (space) tokens.push(["plain", text]);
    else if (word) {
      if (KEYWORDS.has(word)) tokens.push(["keyword", text]);
      else if (TYPES.has(word) || /^[A-Z]/.test(word)) tokens.push(["type", text]);
      else if (/^\s*\??:/.test(rest)) tokens.push(["property", text]);
      else tokens.push(["plain", text]);
    } else tokens.push(["punctuation", text]);
  }
  return tokens;
}

const colors = (p: Palette, mode: Mode): Record<Kind, string> => ({
  keyword: p.accent,
  type: mode === "light" ? "#8A5A2B" : "#D9B48C",
  string: mode === "light" ? "#5F7A6F" : "#9DB8AD",
  property: p.text,
  punctuation: p.faint,
  plain: p.muted,
});

// ---------- Layout (px) ----------
const FONT_SIZE = 13.5;
const LINE_H = 22;
const PAD_X = 28;
const BAR_H = 40;
const PAD_Y = 22;

function window(code: string, mode: Mode) {
  const p = PALETTES[mode];
  const palette = colors(p, mode);
  const lines = code.trimEnd().split("\n");
  const gutter = textWidth(String(lines.length), FONT_SIZE, "mono") + 20;
  const longest = Math.max(...lines.map((l) => textWidth(l, FONT_SIZE, "mono")));
  // a little extra on the right: monospace fonts differ slightly in width
  const W = Math.ceil(PAD_X + gutter + longest + PAD_X + 16);
  const H = BAR_H + PAD_Y + lines.length * LINE_H + PAD_Y - 6;
  assertFits("code window", W, 880);

  const rows = lines
    .map((line, i) => {
      const y = BAR_H + PAD_Y + i * LINE_H + 10;
      const spans = tokenize(line)
        .map(([kind, text]) => `<tspan fill="${palette[kind]}">${escapeXml(text)}</tspan>`)
        .join("");
      return `<text x="${PAD_X}" y="${y}" fill="${p.border}" font-size="${FONT_SIZE - 1}" text-anchor="start">${i + 1}</text>
<text x="${PAD_X + gutter}" y="${y}" xml:space="preserve">${spans}</text>`;
    })
    .join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${escapeXml(code)}">
<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="14" fill="${p.background}" stroke="${p.border}"/>
<path d="M0.5 ${BAR_H} V14.5 A14 14 0 0 1 14.5 0.5 H${W - 14.5} A14 14 0 0 1 ${W - 0.5} 14.5 V${BAR_H} Z" fill="${p.surface}"/>
<line x1="0.5" x2="${W - 0.5}" y1="${BAR_H}" y2="${BAR_H}" stroke="${p.border}"/>
<g fill="${p.border}"><circle cx="22" cy="${BAR_H / 2}" r="5.5"/><circle cx="40" cy="${BAR_H / 2}" r="5.5"/><circle cx="58" cy="${BAR_H / 2}" r="5.5"/></g>
<text x="${W / 2}" y="${BAR_H / 2 + 4.5}" font-family="${FONTS.sans}" font-size="12.5" fill="${p.muted}" text-anchor="middle">${FILE_NAME}</text>
<g font-family="${FONTS.mono}" font-size="${FONT_SIZE}">
${rows}
</g>
</svg>`;
}

const code = await Bun.file(new URL(SNIPPET, import.meta.url)).text();
for (const mode of MODES) await writeSvg(`assets/about-${mode}.svg`, window(code, mode));
