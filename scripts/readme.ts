// Stamps every image from this repo's assets/ folder in README.md
// with a short hash of its contents (?v=…).
// GitHub and browsers cache images for a while; with the hash in the URL, a changed
// image gets a new URL and shows up right away, while unchanged ones stay cached.
//
//   bun scripts/readme.ts
const README = new URL("../README.md", import.meta.url);
const root = new URL("../", import.meta.url);

const text = await Bun.file(README).text();
const hashes = new Map<string, string>();

const stamped = await replaceAsync(text, /(?<![\w/.])(assets\/[\w-]+\.svg)(\?v=[0-9a-f]+)?/g, async (_, path: string) => {
  let hash = hashes.get(path);
  if (!hash) {
    const bytes = await Bun.file(new URL(path, root)).arrayBuffer();
    hash = new Bun.CryptoHasher("sha256").update(bytes).digest("hex").slice(0, 8);
    hashes.set(path, hash);
  }
  return `${path}?v=${hash}`;
});

await Bun.write(README, stamped);
console.log(`  README.md                    ${hashes.size} images stamped`);

async function replaceAsync(input: string, pattern: RegExp, replacer: (...match: string[]) => Promise<string>) {
  const replacements = await Promise.all([...input.matchAll(pattern)].map((m) => replacer(...(m as unknown as string[]))));
  let i = 0;
  return input.replace(pattern, () => replacements[i++]!);
}
