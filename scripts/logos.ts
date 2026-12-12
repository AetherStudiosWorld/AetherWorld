// Official, full-colour logos from Devicon (https://devicon.dev), embedded as they are:
// no recolouring, so TypeScript stays blue, JavaScript yellow and Kotlin keeps its gradient.

const DEVICON = "https://cdn.jsdelivr.net/npm/devicon@2.16.0/icons";

export type LogoName = "typescript" | "javascript" | "kotlin" | "fedora";

export interface Logo {
  name: LogoName;
  /** The original file as a data URI */
  uri: string;
}

/** Where the artwork sits in Devicon's 128 px canvas, so all logos come out the same size */
const ARTWORK: Record<LogoName, { from: number; size: number; rounded: boolean }> = {
  typescript: { from: 1.5, size: 125, rounded: true },
  javascript: { from: 1.5, size: 125, rounded: true },
  kotlin: { from: 15.6, size: 96.8, rounded: true },
  // already round
  fedora: { from: 0, size: 128, rounded: false },
};
/** Corner radius as a share of the logo's size, like an app icon */
const RADIUS = 0.22;

export async function officialLogo(name: LogoName): Promise<Logo> {
  const res = await fetch(`${DEVICON}/${name}/${name}-original.svg`);
  if (!res.ok) throw new Error(`Devicon has no "${name}" logo (${res.status})`);
  return { name, uri: `data:image/svg+xml;base64,${Buffer.from(await res.text()).toString("base64")}` };
}

/** The logo, `size` px square with rounded corners, with its top-left corner at (x, y) */
export function roundedLogo({ name, uri }: Logo, x: number, y: number, size: number) {
  const { from, size: art, rounded } = ARTWORK[name];
  const id = `round-${name}`;
  const clip = rounded ? `<clipPath id="${id}"><rect x="${from}" y="${from}" width="${art}" height="${art}" rx="${art * RADIUS}"/></clipPath>` : "";
  return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="${from} ${from} ${art} ${art}">${clip}<image href="${uri}" width="128" height="128"${rounded ? ` clip-path="url(#${id})"` : ""}/></svg>`;
}
