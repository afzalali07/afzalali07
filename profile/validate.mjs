import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
const dir = fileURLToPath(new URL('./cards/', import.meta.url));
const files = (await readdir(dir)).filter((x) => x.endsWith('.svg'));
if (!files.length) throw new Error('No card SVGs found. Run profile/render.mjs first.');
for (const file of files) {
  const s = await readFile(join(dir, file), 'utf8');
  if (!s.startsWith('<svg ') || !s.includes('</svg>') || /<script\b/i.test(s)) throw new Error(`Invalid or unsafe SVG: ${file}`);
  for (const tag of s.match(/<[^>]+>/g) ?? []) {
    const names = [...tag.matchAll(/([\w:-]+)="[^"]*"/g)].map((m) => m[1]);
    if (new Set(names).size !== names.length) throw new Error(`Duplicate SVG attribute: ${file}`);
  }
  await sharp(Buffer.from(s)).metadata();
  const tags = s.match(/<\/?[A-Za-z][^>]*>/g) ?? [], stack = [];
  for (const tag of tags) {
    const name = /^<\/?([\w:-]+)/.exec(tag)?.[1];
    if (!name || tag.startsWith('<?') || tag.startsWith('<!')) continue;
    if (tag.startsWith('</')) { if (stack.pop() !== name) throw new Error(`Unbalanced SVG tags in ${file}`); }
    else if (!tag.endsWith('/>') && !['path','rect','circle','line','stop','br','img','source','meta'].includes(name)) stack.push(name);
  }
  if (stack.length) throw new Error(`Unclosed SVG tags in ${file}: ${stack.join(', ')}`);
}
console.log(`Validated ${files.length} SVG files.`);
