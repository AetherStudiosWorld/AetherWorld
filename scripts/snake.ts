// Evens out the contribution snake drawn by Platane/snk (dist/snake-{light,dark}.svg).
// It tapers from a big head to a small tail; here every segment gets the size and corners
// of the contribution squares, so the whole graph is made of identical squares.
//
//   bun scripts/snake.ts
import { MODES } from "./theme.ts";

const SQUARE = 'x="2" y="2" width="12" height="12" rx="3" ry="3"';

for (const mode of MODES) {
  const file = new URL(`../dist/snake-${mode}.svg`, import.meta.url);
  const svg = await Bun.file(file).text();
  let segments = 0;
  const even = svg
    .replace(/<rect class="(s s\d+)"[^>]*\/>/g, (_, name: string) => {
      segments++;
      return `<rect class="${name}" ${SQUARE}/>`;
    })
    .replace(/(<rect class="c[^>]*) rx="2" ry="2"/g, '$1 rx="3" ry="3"');
  if (!segments) throw new Error(`No snake segments found in snake-${mode}.svg: has snk's output changed?`);
  await Bun.write(file, even);
  console.log(`  dist/snake-${mode}.svg: ${segments} segments evened out`);
}
