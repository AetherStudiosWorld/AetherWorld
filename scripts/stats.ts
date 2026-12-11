// Draws the profile's stats cards (dist/stats.svg, dist/languages.svg) from the GitHub API.
// Runs daily in GitHub Actions, so the cards never depend on a third-party service.
//
//   GITHUB_TOKEN=… bun scripts/stats.ts               fetch and draw
//   bun scripts/stats.ts --data data.json             draw from a saved API response

const USER = process.env.GITHUB_USER ?? "Veyro-Studios-World";
const OUT = new URL("../dist/", import.meta.url);

const QUERY = `query($login: String!) {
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
          edges { size node { name color } }
        }
      }
    }
  }
}`;

interface ApiResponse {
  data: {
    user: {
      followers: { totalCount: number };
      pullRequests: { totalCount: number };
      issues: { totalCount: number };
      contributionsCollection: { totalCommitContributions: number; restrictedContributionsCount: number };
      repositories: {
        totalCount: number;
        nodes: {
          stargazerCount: number;
          languages: { edges: { size: number; node: { name: string; color: string | null } }[] };
        }[];
      };
    };
  };
}

async function load(): Promise<ApiResponse> {
  const i = process.argv.indexOf("--data");
  if (i > 0) return Bun.file(process.argv[i + 1]!).json();
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error("Set GITHUB_TOKEN, or pass --data <file>");
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query: QUERY, variables: { login: USER } }),
  });
  if (!res.ok) throw new Error(`GitHub API: ${res.status} ${await res.text()}`);
  return res.json() as Promise<ApiResponse>;
}

// ---------- Drawing ----------
const FONT = "'Segoe UI', system-ui, -apple-system, Ubuntu, sans-serif";
const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const compact = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k` : String(n));

function card(title: string, body: string, height: number) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="495" height="${height}" viewBox="0 0 495 ${height}" role="img" aria-label="${escape(title)}">
<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0b1020"/><stop offset="1" stop-color="#1d1838"/></linearGradient>
  <linearGradient id="accent" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5aa9ff"/><stop offset="0.5" stop-color="#7f52ff"/><stop offset="1" stop-color="#e44857"/></linearGradient>
  <style>
    .t { font: 600 18px ${FONT}; fill: url(#accent); }
    .l { font: 400 14px ${FONT}; fill: #9fb0d8; }
    .v { font: 700 14px ${FONT}; fill: #eaf0ff; }
    .row { animation: in .5s ease-out backwards; }
    @keyframes in { from { opacity: 0; transform: translateX(-8px); } to { opacity: 1; transform: none; } }
    @keyframes grow { from { width: 0; } }
    .bar { animation: grow 1s ease-out; }
  </style>
</defs>
<rect x="0.5" y="0.5" width="494" height="${height - 1}" rx="14" fill="url(#bg)" stroke="#2c3563"/>
<text x="25" y="38" class="t">${escape(title)}</text>
${body}
</svg>`;
}

// small 16px line icons
const ICONS: Record<string, string> = {
  star: "M8 1.5l1.9 4 4.4.5-3.3 3 .9 4.3L8 11.1l-3.9 2.2.9-4.3-3.3-3 4.4-.5z",
  commit: "M8 5a3 3 0 100 6 3 3 0 000-6zM1 8h4M11 8h4",
  pr: "M4 3v10M4 3a1.5 1.5 0 100 .1M4 13a1.5 1.5 0 100 .1M12 13V7c0-1.5-1-2.5-2.5-2.5H7M12 13a1.5 1.5 0 100 .1M8.5 3L7 4.5 8.5 6",
  issue: "M8 2a6 6 0 100 12A6 6 0 008 2zM8 5v3.5M8 11v.1",
  repo: "M3 2.5h8.5a1 1 0 011 1v10H4a1 1 0 01-1-1zM3 12.5a1 1 0 011-1h8.5",
  people: "M6 7a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM1.5 14c0-2.5 2-4 4.5-4s4.5 1.5 4.5 4M11 3a2.2 2.2 0 010 4.2M12.5 10c1.5.5 2.5 1.8 2.5 4",
};

function statsCard(api: ApiResponse) {
  const u = api.data.user;
  const stars = u.repositories.nodes.reduce((sum, r) => sum + r.stargazerCount, 0);
  const commits = u.contributionsCollection.totalCommitContributions + u.contributionsCollection.restrictedContributionsCount;
  const rows: [string, string, number][] = [
    ["star", "Stars earned", stars],
    ["commit", "Commits (last year)", commits],
    ["pr", "Pull requests", u.pullRequests.totalCount],
    ["issue", "Issues", u.issues.totalCount],
    ["repo", "Public repositories", u.repositories.totalCount],
    ["people", "Followers", u.followers.totalCount],
  ];
  const body = rows
    .map(([icon, label, value], i) => {
      const y = 68 + i * 26;
      return `<g class="row" style="animation-delay:${i * 120}ms" transform="translate(25 ${y})">
  <path d="${ICONS[icon]}" fill="none" stroke="#7f52ff" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 -12)"/>
  <text x="26" y="0" class="l">${label}</text>
  <text x="445" y="0" class="v" text-anchor="end">${compact(value)}</text>
</g>`;
    })
    .join("\n");
  return card("Veyro-Studios' GitHub stats", body, 230);
}

function languagesCard(api: ApiResponse) {
  const totals = new Map<string, { size: number; color: string }>();
  for (const repo of api.data.user.repositories.nodes) {
    for (const { size, node } of repo.languages.edges) {
      const t = totals.get(node.name) ?? { size: 0, color: node.color ?? "#8b949e" };
      t.size += size;
      totals.set(node.name, t);
    }
  }
  const sum = [...totals.values()].reduce((a, b) => a + b.size, 0) || 1;
  const top = [...totals.entries()].sort((a, b) => b[1].size - a[1].size).slice(0, 6);

  // one stacked bar, then a two-column legend
  let x = 25;
  const segments = top
    .map(([, { size, color }]) => {
      const w = (size / sum) * 445;
      const seg = `<rect x="${x.toFixed(1)}" y="58" width="${w.toFixed(1)}" height="10" fill="${color}"/>`;
      x += w;
      return seg;
    })
    .join("");
  const legend = top
    .map(([name, { size, color }], i) => {
      const cx = 25 + (i % 2) * 225;
      const cy = 96 + Math.floor(i / 2) * 28;
      return `<g class="row" style="animation-delay:${i * 120}ms" transform="translate(${cx} ${cy})">
  <circle cx="6" cy="-5" r="6" fill="${color}"/>
  <text x="20" y="0" class="v">${escape(name)}</text>
  <text x="200" y="0" class="l" text-anchor="end">${((size / sum) * 100).toFixed(1)}%</text>
</g>`;
    })
    .join("\n");
  const bar = top.length
    ? `<clipPath id="round"><rect x="25" y="58" width="445" height="10" rx="5"/></clipPath><g clip-path="url(#round)"><g class="bar">${segments}</g></g>`
    : `<text x="25" y="70" class="l">No code yet</text>`;
  return card("Most used languages", `${bar}\n${legend}`, 190);
}

const api = await load();
if (!api.data?.user) throw new Error(`Unexpected API response: ${JSON.stringify(api).slice(0, 300)}`);
await Bun.write(new URL("stats.svg", OUT), statsCard(api));
await Bun.write(new URL("languages.svg", OUT), languagesCard(api));
console.log("dist/stats.svg and dist/languages.svg are ready");
