// Official, full-colour logos from Devicon (https://devicon.dev), embedded as they are:
// no recolouring, so TypeScript stays blue, JavaScript yellow and Kotlin keeps its gradient.

const DEVICON = "https://cdn.jsdelivr.net/npm/devicon@2.16.0/icons";

export type LogoName = "typescript" | "javascript" | "kotlin" | "fedora";

/** The logo as a data URI, ready for an SVG <image> */
export async function officialLogo(name: LogoName) {
  const res = await fetch(`${DEVICON}/${name}/${name}-original.svg`);
  if (!res.ok) throw new Error(`Devicon has no "${name}" logo (${res.status})`);
  const svg = await res.text();
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

/** An <image> of the logo, `size` px square, with its top-left corner at (x, y) */
export const logoImage = (uri: string, x: number, y: number, size: number) =>
  `<image href="${uri}" x="${x}" y="${y}" width="${size}" height="${size}"/>`;
