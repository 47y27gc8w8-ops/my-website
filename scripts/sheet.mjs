// Tiles screenshots into one contact sheet: node scripts/sheet.mjs out.jpg cols width file...
import sharp from 'sharp';
const [out, cols, w, ...files] = process.argv.slice(2);
const C = +cols, W = +w;
const tiles = await Promise.all(files.map(async (f) => {
  const img = sharp(f).resize({ width: W });
  const { data, info } = await img.png().toBuffer({ resolveWithObject: true });
  return { data, h: info.height };
}));
const H = Math.max(...tiles.map((t) => t.h));
const rows = Math.ceil(tiles.length / C);
await sharp({ create: { width: C * W + (C - 1) * 8, height: rows * H + (rows - 1) * 8, channels: 3, background: '#444' } })
  .composite(tiles.map((t, i) => ({ input: t.data, left: (i % C) * (W + 8), top: Math.floor(i / C) * (H + 8) })))
  .jpeg({ quality: 82 }).toFile(out);
