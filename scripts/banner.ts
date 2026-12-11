// Generates assets/banner.svg: an animated header with floating code symbols
// in the colours of TypeScript, JavaScript and Kotlin.
// Run: bun scripts/banner.ts
let seed = 42;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const W = 1280, H = 320;
const f = (n: number) => +n.toFixed(1);

const COLORS = ["#3178c6", "#f7df1e", "#7f52ff", "#e44857", "#5aa9ff"];
const GLYPHS = ["{ }", "=>", "</>", "fun", "const", "?.", "val", "[ ]", "async", "::", "!!", "type", "( )", "let", "suspend"];

const symbols = Array.from({ length: 34 }, () => {
  const x = f(rnd() * W), size = f(12 + rnd() * 16);
  const dur = f(12 + rnd() * 14), delay = f(rnd() * dur);
  const color = COLORS[Math.floor(rnd() * COLORS.length)];
  const glyph = GLYPHS[Math.floor(rnd() * GLYPHS.length)];
  const op = f(0.18 + rnd() * 0.32);
  return `<text x="${x}" y="0" font-size="${size}" fill="${color}" opacity="${op}">${glyph.replace("<", "&lt;").replace(">", "&gt;")}<animateTransform attributeName="transform" type="translate" values="0 ${H + 30}; ${f((rnd() - 0.5) * 60)} -30" dur="${dur}s" begin="-${delay}s" repeatCount="indefinite"/></text>`;
}).join("");

const dots = Array.from({ length: 60 }, () => {
  const x = f(rnd() * W), y = f(rnd() * H), r = f(0.5 + rnd() * 1.2);
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"><animate attributeName="opacity" values="0.7;0.1;0.7" dur="${f(2 + rnd() * 4)}s" begin="-${f(rnd() * 4)}s" repeatCount="indefinite"/></circle>`;
}).join("");

const pill = (x: number, label: string, fill: string, text: string) =>
  `<g transform="translate(${x} 232)"><rect x="-78" y="-19" width="156" height="38" rx="19" fill="${fill}" opacity="0.95"/><text y="6" font-size="17" font-weight="600" fill="${text}" text-anchor="middle">${label}</text></g>`;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Veyro-Studios: TypeScript, JavaScript and Kotlin developer">
<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0b1020"/><stop offset="0.55" stop-color="#151a3a"/><stop offset="1" stop-color="#2a1640"/></linearGradient>
  <linearGradient id="title" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#5aa9ff"/><stop offset="0.5" stop-color="#7f52ff"/><stop offset="1" stop-color="#e44857"/>
    <animateTransform attributeName="gradientTransform" type="translate" values="-0.4 0; 0.4 0; -0.4 0" dur="8s" repeatCount="indefinite"/>
  </linearGradient>
  <linearGradient id="kt" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7f52ff"/><stop offset="1" stop-color="#e44857"/></linearGradient>
  <radialGradient id="glow1"><stop offset="0" stop-color="#3178c6" stop-opacity="0.45"/><stop offset="1" stop-color="#3178c6" stop-opacity="0"/></radialGradient>
  <radialGradient id="glow2"><stop offset="0" stop-color="#7f52ff" stop-opacity="0.4"/><stop offset="1" stop-color="#7f52ff" stop-opacity="0"/></radialGradient>
  <filter id="blur"><feGaussianBlur stdDeviation="10"/></filter>
  <clipPath id="frame"><rect width="${W}" height="${H}" rx="20"/></clipPath>
</defs>
<g clip-path="url(#frame)" font-family="'JetBrains Mono', 'Fira Code', ui-monospace, 'Cascadia Code', Menlo, Consolas, monospace">
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <circle cx="220" cy="60" r="260" fill="url(#glow1)"><animate attributeName="cx" values="200;300;200" dur="14s" repeatCount="indefinite"/></circle>
  <circle cx="1080" cy="280" r="280" fill="url(#glow2)"><animate attributeName="cx" values="1100;980;1100" dur="16s" repeatCount="indefinite"/></circle>
  ${dots}
  ${symbols}
  <g text-anchor="middle">
    <text x="640" y="118" font-size="22" fill="#9fb0d8" letter-spacing="2">// hello, world</text>
    <text x="640" y="182" font-size="68" font-weight="700" fill="url(#title)" filter="url(#blur)" opacity="0.55">Veyro-Studios</text>
    <text x="640" y="182" font-size="68" font-weight="700" fill="url(#title)">Veyro-Studios</text>
  </g>
  ${pill(470, "TypeScript", "#3178c6", "#ffffff")}
  ${pill(640, "JavaScript", "#f7df1e", "#1b1b1b")}
  ${pill(810, "Kotlin", "url(#kt)", "#ffffff")}
</g>
</svg>`;
await Bun.write(new URL("../assets/banner.svg", import.meta.url), svg);
console.log(`assets/banner.svg ${(svg.length / 1024).toFixed(1)} KB`);
