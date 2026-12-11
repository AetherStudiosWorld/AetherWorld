// Draws the stats cards from the GitHub API, in light and dark:
//   dist/stats-{light,dark}.svg       stars, commits, pull requests, issues, repositories, followers
//   dist/languages-{light,dark}.svg   most used languages across my repositories
//
// Runs daily in GitHub Actions, so the cards never depend on a third-party service.
//
//   GITHUB_TOKEN=… bun scripts/stats.ts      fetch and draw
//   bun scripts/stats.ts --data api.json     draw from a saved API response
import { assertFits, escapeXml, FONTS, MODES, PALETTES, textWidth, writeSvg, type Palette } from "./theme.ts";

const USER = process.env.GITHUB_USER ?? "Veyro-Studios-World";

export const QUERY = `query($login: String!) {
  user(login: $login) {
    followers { totalCount }
    pullRequests { totalCount }
    issues { totalCount }
    contributionsCollection { totalCommitContributions restrictedContributionsCount }
    repositories(ownerAffiliations: OWNER, isFork: false, first: 100) {
      totalCount
      nodes {
        stargazerCount
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges { size node { name } }
        }
      }
    }
  }
}`;

interface User {
  followers: { totalCount: number };
  pullRequests: { totalCount: number };
  issues: { totalCount: number };
  contributionsCollection: { totalCommitContributions: number; restrictedContributionsCount: number };
  repositories: {
    totalCount: number;
    nodes: { stargazerCount: number; languages: { edges: { size: number; node: { name: string } }[] } }[];
  };
}

async function loadUser(): Promise<User> {
  const dataFlag = process.argv.indexOf("--data");
  const response =
    dataFlag > 0
      ? await Bun.file(process.argv[dataFlag + 1]!).json()
      : await fetchUser(process.env.GITHUB_TOKEN ?? fail("Set GITHUB_TOKEN, or pass --data <file>"));
  return response?.data?.user ?? fail(`Unexpected API response: ${JSON.stringify(response).slice(0, 300)}`);
}

async function fetchUser(token: string) {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query: QUERY, variables: { login: USER } }),
  });
  if (!res.ok) fail(`GitHub API: ${res.status} ${await res.text()}`);
  return res.json();
}

function fail(message: string): never {
  throw new Error(message);
}

// ---------- Cards ----------
const W = 430;
const H = 210;
const PAD = 28;
const compact = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k` : String(n));

function card(p: Palette, title: string, body: string) {
  assertFits(title, textWidth(title, 20, "serif"), W - 2 * PAD);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${escapeXml(title)}">
<style>
  .row { animation: rise .5s ease-out backwards; }
  .bar { animation: grow 1s ease-out backwards; transform-origin: ${PAD}px 0; }
  @keyframes rise { from { opacity: 0; transform: translateY(5px); } }
  @keyframes grow { from { transform: scaleX(0); } }
</style>
<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="16" fill="${p.background}" stroke="${p.border}"/>
<text x="${W / 2}" y="${PAD + 18}" font-family="${FONTS.serif}" font-size="20" fill="${p.text}" text-anchor="middle">${escapeXml(title)}</text>
${body}
</svg>`;
}

/** 16 × 16 line icons, drawn with the accent colour */
const ICONS = {
  star: "M8 1.8l1.85 3.9 4.25.5-3.15 2.9.85 4.2L8 11.2l-3.8 2.1.85-4.2L1.9 6.2l4.25-.5z",
  commit: "M8 5.2a2.8 2.8 0 100 5.6 2.8 2.8 0 000-5.6zM1 8h4.2M10.8 8H15",
  pull: "M4 3.5v9M4 3.5a1.5 1.5 0 100-.01M4 12.5a1.5 1.5 0 100-.01M12 12.5V7.5A2.5 2.5 0 009.5 5H7M12 12.5a1.5 1.5 0 100-.01M8.6 3.4L7 5l1.6 1.6",
  issue: "M8 2a6 6 0 100 12A6 6 0 008 2zM8 5.2v3.3M8 10.8v.1",
  repo: "M3.5 2.5H12a.5.5 0 01.5.5v10.5H4.5a1 1 0 01-1-1zM3.5 12.5a1 1 0 011-1h8",
  people: "M6 7.2a2.4 2.4 0 100-4.8 2.4 2.4 0 000 4.8zM1.6 13.8c0-2.4 2-3.9 4.4-3.9s4.4 1.5 4.4 3.9M10.8 2.6a2.2 2.2 0 010 4.3M12.4 9.9c1.4.5 2.2 1.7 2.2 3.9",
} as const;

function statsCard(p: Palette, user: User) {
  const stars = user.repositories.nodes.reduce((sum, repo) => sum + repo.stargazerCount, 0);
  const { totalCommitContributions, restrictedContributionsCount } = user.contributionsCollection;
  const rows: [keyof typeof ICONS, string, number][] = [
    ["star", "Stars earned", stars],
    ["commit", "Commits, past year", totalCommitContributions + restrictedContributionsCount],
    ["pull", "Pull requests", user.pullRequests.totalCount],
    ["issue", "Issues", user.issues.totalCount],
    ["repo", "Public repositories", user.repositories.totalCount],
    ["people", "Followers", user.followers.totalCount],
  ];
  const body = rows
    .map(([icon, label, value], i) => {
      assertFits(label, 28 + textWidth(label, 14) + 16 + textWidth(compact(value), 14), W - 2 * PAD);
      return `<g class="row" style="animation-delay:${i * 90}ms" transform="translate(${PAD} ${78 + i * 22})">
<path d="${ICONS[icon]}" transform="translate(0 -12)" fill="none" stroke="${p.accent}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
<text x="28" font-family="${FONTS.sans}" font-size="14" fill="${p.muted}">${label}</text>
<text x="${W - 2 * PAD}" font-family="${FONTS.sans}" font-size="14" font-weight="600" fill="${p.text}" text-anchor="end">${compact(value)}</text>
</g>`;
    })
    .join("\n");
  return card(p, "GitHub stats", body);
}

function languagesCard(p: Palette, user: User) {
  const totals = new Map<string, number>();
  for (const repo of user.repositories.nodes) {
    for (const { size, node } of repo.languages.edges) totals.set(node.name, (totals.get(node.name) ?? 0) + size);
  }
  const sum = [...totals.values()].reduce((a, b) => a + b, 0);
  const top = [...totals].sort((a, b) => b[1] - a[1]).slice(0, 6);
  if (!sum) return card(p, "Most used languages", `<text x="${PAD}" y="90" font-family="${FONTS.sans}" font-size="14" fill="${p.muted}">No code yet</text>`);

  const barW = W - 2 * PAD;
  let x = PAD;
  const segments = top
    .map(([, size], i) => {
      const w = (size / sum) * barW;
      const rect = `<rect x="${x.toFixed(1)}" y="70" width="${w.toFixed(1)}" height="8" fill="${p.series[i]}"/>`;
      x += w;
      return rect;
    })
    .join("");

  const columnW = barW / 2;
  const legend = top
    .map(([name, size], i) => {
      const percent = `${((size / sum) * 100).toFixed(1)}%`;
      assertFits(name, 18 + textWidth(name, 14) + 12 + textWidth(percent, 13), columnW - 16);
      // an odd one out on the last row sits in the middle instead of on the left
      const alone = i === top.length - 1 && i % 2 === 0;
      const lx = alone ? PAD + columnW / 2 : PAD + (i % 2) * columnW;
      const ly = 112 + Math.floor(i / 2) * 28;
      return `<g class="row" style="animation-delay:${200 + i * 90}ms" transform="translate(${lx} ${ly})">
<circle cx="5" cy="-5" r="5" fill="${p.series[i]}"/>
<text x="18" font-family="${FONTS.sans}" font-size="14" fill="${p.text}">${escapeXml(name)}</text>
<text x="${columnW - 16}" font-family="${FONTS.sans}" font-size="13" fill="${p.muted}" text-anchor="end">${percent}</text>
</g>`;
    })
    .join("\n");

  const bar = `<clipPath id="bar"><rect x="${PAD}" y="70" width="${barW}" height="8" rx="4"/></clipPath>
<rect x="${PAD}" y="70" width="${barW}" height="8" rx="4" fill="${p.surface}"/>
<g clip-path="url(#bar)"><g class="bar">${segments}</g></g>`;
  return card(p, "Most used languages", `${bar}\n${legend}`);
}

const user = await loadUser();
for (const mode of MODES) {
  await writeSvg(`dist/stats-${mode}.svg`, statsCard(PALETTES[mode], user));
  await writeSvg(`dist/languages-${mode}.svg`, languagesCard(PALETTES[mode], user));
}
