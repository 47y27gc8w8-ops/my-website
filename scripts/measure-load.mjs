// Measures the first-load transfer size (bytes on the wire, compression included) of a URL
// by summing Chrome's encodedDataLength for every request until the 3D room has rendered.
// Usage: node scripts/measure-load.mjs [http://localhost:4173] [desktop|mobile]
import { chromium } from '@playwright/test';

const url = process.argv[2] || 'http://localhost:4173/';
const kind = process.argv[3] || 'desktop';
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist', '--no-sandbox'],
  env: { ...process.env, LIBGL_ALWAYS_SOFTWARE: '1', GALLIUM_DRIVER: 'llvmpipe' },
});
const ctx = await browser.newContext(
  kind === 'mobile'
    ? { viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }
    : { viewport: { width: 1440, height: 900 } },
);
const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);
await cdp.send('Network.enable');
await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
const reqs = new Map();
cdp.on('Network.responseReceived', (e) => reqs.set(e.requestId, { url: e.response.url, enc: e.response.headers['content-encoding'] || e.response.headers['Content-Encoding'] || '' }));
cdp.on('Network.loadingFinished', (e) => { const r = reqs.get(e.requestId); if (r) r.bytes = e.encodedDataLength; });

await page.goto(url, { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__room, null, { timeout: 30000 }).catch(() => {});
await page.waitForTimeout(1500);

let total = 0;
const rows = [...reqs.values()].filter((r) => r.bytes).sort((a, b) => b.bytes - a.bytes);
for (const r of rows) {
  total += r.bytes;
  console.log(`${(r.bytes / 1024).toFixed(1).padStart(8)} KB  ${r.enc.padEnd(5)} ${r.url.replace(url.replace(/\/$/, ''), '')}`);
}
console.log(`\n${kind}: ${rows.length} requests, ${(total / 1024).toFixed(1)} KB transferred (${(total / 1024 / 1024).toFixed(2)} MB)`);
await browser.close();
