// Copies the Latin WOFF2 subsets into public/fonts and makes the portrait WebP (< 200 KB).
import { copyFileSync, statSync, mkdirSync } from 'node:fs';
import sharp from 'sharp';

mkdirSync('public/fonts', { recursive: true });
mkdirSync('public/img', { recursive: true });
const fonts = [
  ['inter', 'inter-latin-400-normal.woff2'],
  ['inter', 'inter-latin-600-normal.woff2'],
  ['space-grotesk', 'space-grotesk-latin-500-normal.woff2'],
  ['space-grotesk', 'space-grotesk-latin-700-normal.woff2'],
];
for (const [pkg, file] of fonts) {
  copyFileSync(`node_modules/@fontsource/${pkg}/files/${file}`, `public/fonts/${file}`);
}

const out = 'public/img/luca-portrait.webp';
for (const q of [78, 70, 62, 55]) {
  await sharp('assets/IMG_0503.jpeg').rotate()
    .resize(720, 960, { fit: 'cover', position: 'north' })
    .webp({ quality: q }).toFile(out);
  const kb = statSync(out).size / 1024;
  console.log(`portrait q${q}: ${kb.toFixed(0)} KB`);
  if (kb < 200) break;
}
