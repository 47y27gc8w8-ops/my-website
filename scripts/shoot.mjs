// Screenshots of every stop at desktop and phone sizes, plus reading view, focus state,
// reduced motion, interactions and the no-WebGL fallback.
// Usage: node scripts/shoot.mjs [outDir]   (serves dist/ itself on a free local port)
import { chromium } from '@playwright/test';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import sharp from 'sharp';

const OUT = process.argv[2] || 'screenshots';
const ONLY = process.env.ONLY || '';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.png': 'image/png' };

const server = createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  try {
    const body = await readFile(join(process.env.DIST || 'dist', p));
    res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' });
    res.end(body);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/`;
// stills keep full quality: the adaptive downgrade would trigger in slow software GL
const URL_ = BASE + '?off=adaptive';
await mkdir(OUT, { recursive: true });

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  // software WebGL through Mesa llvmpipe (works in the Alpine node+chromium container)
  args: ['--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist', '--no-sandbox'],
  env: { ...process.env, LIBGL_ALWAYS_SOFTWARE: '1', GALLIUM_DRIVER: 'llvmpipe' },
});

const VIEWPORTS = {
  desktop: { viewport: { width: 1440, height: 900 } },
  mobile: { viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  iphone17pro: { viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
};
const names = ['room', 'about', 'skills', 'maths', 'work', 'interests', 'music', 'handball', 'contact'];
const at = (n) => (typeof n === 'number' ? n : names.indexOf(n));
const settle = (page, ms = 900) => page.waitForTimeout(ms);
const log = [];

async function open(kind, extra = {}) {
  const ctx = await browser.newContext({ ...VIEWPORTS[kind], ...extra });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => log.push(`[${kind}] pageerror: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && log.push(`[${kind}] console: ${m.text()}`));
  await page.goto(URL_, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__room || document.documentElement.classList.contains('mode-reading'), null, { timeout: 30000 });
  await settle(page, 1500);
  return { ctx, page };
}

async function toStop(page, n) {
  const i = at(n);
  await page.evaluate((i) => {
    const s = document.querySelectorAll('.stop')[i];
    window.scrollTo({ top: s.getBoundingClientRect().top + scrollY, behavior: 'instant' });
  }, i);
  await settle(page);
}

async function shootStops(kind) {
  const { ctx, page } = await open(kind);
  const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const Lmuted = 0.2126 * lin(0x9a) + 0.7152 * lin(0x97) + 0.0722 * lin(0xb0);
  let worst = Infinity;
  for (let i = 0; i < names.length; i++) {
    await toStop(page, i);
    await page.screenshot({ path: `${OUT}/${kind}-${String(i + 1).padStart(2, '0')}-${names[i]}.png` });
    // real backdrop behind the text: hide all panel content, sample the rendered panel pixels
    const rect = await page.evaluate((i) => {
      const p = document.querySelectorAll('.stop')[i].querySelector('.panel');
      const st = document.createElement('style');
      st.id = 'hide-text';
      st.textContent = '.panel *{visibility:hidden!important}';
      document.head.append(st);
      const r = p.getBoundingClientRect();
      // sample the text area only: skip the rounded corners (radius 14–20px) and the sheet handle
      const pad = 20, top = Math.max(0, r.y) + 26;
      return { x: r.x + pad, y: top, width: Math.min(innerWidth - r.x, r.width) - 2 * pad, height: Math.min(innerHeight, r.bottom) - top - pad };
    }, i);
    if (rect.width > 10 && rect.height > 10) {
      const buf = await page.screenshot({ clip: rect, scale: 'css' });
      const { data, info } = await sharp(buf).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      let maxL = 0;
      for (let k = 0; k < data.length; k += info.channels) {
        const L = 0.2126 * lin(data[k]) + 0.7152 * lin(data[k + 1]) + 0.0722 * lin(data[k + 2]);
        if (L > maxL) maxL = L;
      }
      const r = (Lmuted + 0.05) / (maxL + 0.05);
      worst = Math.min(worst, r);
      log.push(`[${kind}] stop ${i + 1} panel: brightest backdrop L=${maxL.toFixed(4)} → muted text ${r.toFixed(2)}:1, body text ${((0.83 + 0.05) / (maxL + 0.05)).toFixed(2)}:1`);
    }
    await page.evaluate(() => document.getElementById('hide-text')?.remove());
  }
  log.push(`[${kind}] WORST real contrast for muted text on a panel: ${worst.toFixed(2)}:1`);
  const info = await page.evaluate(() => window.__room?.info());
  log.push(`[${kind}] renderer info at last stop: ${JSON.stringify(info)}`);
  // draw calls at the overview
  await toStop(page, 'room');
  log.push(`[${kind}] draw calls at stop 1: ${JSON.stringify(await page.evaluate(() => window.__room?.info()))}`);
  await ctx.close();
}

async function interactions(kind) {
  const { ctx, page } = await open(kind);
  // skills: press AI
  await toStop(page, 'skills');
  await page.click('.keycap[data-key="AI"]');
  await settle(page, 500);
  await page.screenshot({ path: `${OUT}/${kind}-skills-ai.png` });
  // work: slide 4, open How it works
  await toStop(page, 'work');
  for (let k = 0; k < 3; k++) await page.click('[data-next]');
  await page.click('.slide:not([hidden]) summary');
  await settle(page, 500);
  await page.screenshot({ path: `${OUT}/${kind}-work-slide4.png` });
  // music: shimmer via hotspot
  await toStop(page, 'music');
  await page.evaluate(() => window.__room.shimmer());
  await settle(page, 300);
  await page.screenshot({ path: `${OUT}/${kind}-music-shimmer.png` });
  // handball: bounce mid-air
  await toStop(page, 'handball');
  await page.evaluate(() => window.__room.bounce());
  await settle(page, 330);
  await page.screenshot({ path: `${OUT}/${kind}-handball-bounce.png` });
  // contact: submit filled demo form, copy email
  await toStop(page, 'contact');
  await page.fill('#s-name', 'Test Person');
  await page.fill('#s-email', 'test@example.com');
  await page.fill('#s-message', 'Hello Luca');
  await page.click('.stop--contact button[type="submit"]');
  await page.click('.stop--contact [data-copy-email]').catch(() => {});
  await settle(page, 400);
  await page.screenshot({ path: `${OUT}/${kind}-contact-submitted.png`, fullPage: kind !== 'desktop' });
  await ctx.close();
}

async function reading(kind) {
  const { ctx, page } = await open(kind);
  await page.click('[data-view-toggle]');
  await settle(page, 500);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `${OUT}/${kind}-reading.png`, fullPage: true });
  await ctx.close();
}

async function focusState() {
  const { ctx, page } = await open('desktop');
  await toStop(page, 'skills');
  await page.focus('.keycap[data-key="SQL"]');
  await page.keyboard.press('Tab'); // → WEB, shows a visible keyboard focus ring
  await page.keyboard.press('Enter');
  await settle(page, 600);
  await page.screenshot({ path: `${OUT}/desktop-focus-keycap.png` });
  // arrow key navigation from skills → work
  await page.evaluate(() => document.activeElement.blur());
  await page.keyboard.press('ArrowDown');
  await settle(page, 1800);
  const at = await page.evaluate(() => document.querySelector('.stop.is-active')?.id);
  log.push(`[desktop] ArrowDown from skills lands on: ${at}`);
  // Tab to a hotspot at the room overview
  await toStop(page, 'room');
  await page.focus('.stop--room .hotspot[data-hotspot="guitar"]');
  await settle(page, 400);
  await page.screenshot({ path: `${OUT}/desktop-focus-hotspot.png` });
  await ctx.close();
}

async function reduced(kind) {
  const { ctx, page } = await open(kind, { reducedMotion: 'reduce' });
  // halfway between stops 4 and 5 the camera must already show a stop (cut, no fly)
  await page.evaluate(() => {
    const s = document.querySelectorAll('.stop');
    const a = document.getElementById('stop-work').getBoundingClientRect().top + scrollY, b = document.getElementById('stop-interests').getBoundingClientRect().top + scrollY;
    window.scrollTo({ top: a + (b - a) * 0.6, behavior: 'instant' });
  });
  await settle(page, 400);
  await page.screenshot({ path: `${OUT}/${kind}-reduced-motion-between.png` });
  await ctx.close();
}

async function noWebgl() {
  const ctx = await browser.newContext(VIEWPORTS.mobile);
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    const orig = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : orig.call(this, t, ...a); };
  });
  await page.goto(URL_);
  await settle(page, 800);
  const mode = await page.evaluate(() => document.documentElement.className);
  log.push(`[no-webgl] html classes: ${mode}`);
  await page.screenshot({ path: `${OUT}/mobile-no-webgl.png` });
  await ctx.close();
}

async function idle() {
  const { ctx, page } = await open('desktop');
  await toStop(page, 'skills');
  await settle(page, 1500);
  const f1 = await page.evaluate(() => window.__room.info().frame);
  await settle(page, 2000);
  const f2 = await page.evaluate(() => window.__room.info().frame);
  log.push(`[idle] frames rendered during 2 s without input: ${f2 - f1}`);
  await ctx.close();
}

// Open Graph image: the room overview without UI, 1200x630, JPEG
async function og() {
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 630 } });
  const page = await ctx.newPage();
  await page.goto(URL_);
  await page.waitForFunction(() => window.__room);
  await page.addStyleTag({ content: '.site-header,.dots,.panel,.stop__spots,.hotspot,.hotspot-label{visibility:hidden!important}' });
  await settle(page, 1500);
  const buf = await page.screenshot();
  await sharp(buf).jpeg({ quality: 88, mozjpeg: true }).toFile('public/og-room.jpg');
  log.push('[og] wrote public/og-room.jpg');
  await ctx.close();
}

async function slides(kind) {
  const { ctx, page } = await open(kind);
  await toStop(page, 'work');
  const n = await page.locator('[data-slide]').count();
  for (let k = 0; k < n; k++) {
    await page.click('.slide:not([hidden]) summary');
    await settle(page, 400);
    await page.screenshot({ path: `${OUT}/${kind}-work-slide${k + 1}.png` });
    await page.click('[data-next]');
  }
  log.push(`[${kind}] ${n} work slides, counter after wrap: ${await page.textContent('.carousel__count')}`);
  await ctx.close();
}

async function bench() {
  for (const kind of ['desktop', 'iphone17pro']) {
    const { ctx, page } = await open(kind);
    if (process.env.OFF !== undefined) { await page.goto(BASE + '?off=adaptive,' + process.env.OFF); await page.waitForFunction(() => window.__room); await settle(page, 1200); }
    for (const n of ['room', 'skills', 'maths', 'music']) {
      const i = at(n);
      await toStop(page, n);
      const r = await page.evaluate(() => window.__room.bench(20));
      log.push(`[bench ${process.env.OFF ?? ''} ${kind}] stop ${i + 1}: ${r.msPerFrame} ms/frame (software GL), ${r.calls} draw calls, ${r.tris} triangles`);
    }
    await ctx.close();
  }
}

async function adaptive() {
  const ctx = await browser.newContext(VIEWPORTS.desktop);
  const page = await ctx.newPage();
  await page.goto(BASE);
  await page.waitForFunction(() => window.__room);
  await settle(page, 1000);
  const before = await page.evaluate(() => window.__room.quality());
  await page.evaluate(() => document.querySelector('[data-dot="6"]').click()); // smooth flight across 5 stops
  for (let k = 0; k < 6; k++) { await settle(page, 2000); log.push(`[adaptive] t+${2 * (k + 1)}s samples=${await page.evaluate(() => window.__room._samples())} quality=${await page.evaluate(() => window.__room.quality())} scrollY=${await page.evaluate(() => scrollY)}`); }
  log.push(`[adaptive] software GL: quality ${before} → ${await page.evaluate(() => window.__room.quality())}`);
  await page.screenshot({ path: `${OUT}/desktop-adaptive-light.png` });
  await ctx.close();
}

async function hover() {
  const { ctx, page } = await open('desktop');
  const at = (name) => page.evaluate((n) => window.__room.project(n), name);
  const rings = await page.evaluate(() => [...document.querySelectorAll('.hotspot span')].filter((s) => getComputedStyle(s).display !== 'none').length);
  log.push(`[hover] visible hotspot rings: ${rings}`);
  // stop 1: hover the guitar body (below the invisible button), check label, then click
  await toStop(page, 'room');
  let p = await at('guitar');
  await page.mouse.move(p.x, p.y + 34);
  await settle(page, 300);
  log.push(`[hover] stop 1 guitar → label "${await page.evaluate(() => document.querySelector('.hotspot-label.is-shown')?.textContent)}"`);
  await page.screenshot({ path: `${OUT}/desktop-hover-guitar.png` });
  await page.mouse.click(p.x, p.y + 34);
  await settle(page, 2500);
  log.push(`[hover] click on guitar → active stop: ${await page.evaluate(() => document.querySelector('.stop.is-active')?.id)}`);
  // stop 1: hover the sign letters (left part), click → about
  await toStop(page, 'room');
  p = await page.evaluate(() => { const v = window.__room.project('sign'); return v; });
  await page.mouse.move(p.x - 160, p.y - 20);
  await settle(page, 300);
  log.push(`[hover] stop 1 sign → label "${await page.evaluate(() => document.querySelector('.hotspot-label.is-shown')?.textContent)}"`);
  // skills: hover a 3D key, click it
  await toStop(page, 'skills');
  const key = await page.evaluate(() => {
    const k = document.querySelector('.keycap[data-key="SQL"]'); return null;
  });
  // find the SQL key on screen by scanning for a pick result
  const found = await page.evaluate(() => {
    for (let y = 300; y < 700; y += 6) for (let x = 600; x < 1300; x += 6) if (window.__room.pick(x, y, { keys: true }) === 'key:SQL') return { x, y };
    return null;
  });
  if (found) {
    await page.mouse.move(found.x, found.y);
    await settle(page, 200);
    log.push(`[hover] 3D key SQL → label "${await page.evaluate(() => document.querySelector('.hotspot-label.is-shown')?.textContent)}"`);
    await page.mouse.click(found.x, found.y);
    await settle(page, 300);
    log.push(`[hover] click 3D key → OLED "${await page.evaluate(() => document.querySelector('.oled__title').textContent)}"`);
  } else log.push('[hover] SQL key not found on screen');
  // handball: hover ball → bounce; screenshot mid-air
  await toStop(page, 'handball');
  p = await at('ball');
  await page.mouse.move(p.x + 26, p.y + 4);
  await settle(page, 330);
  await page.screenshot({ path: `${OUT}/desktop-hover-ball.png` });
  log.push(`[hover] ball label "${await page.evaluate(() => document.querySelector('.hotspot-label.is-shown')?.textContent)}"`);
  // keyboard focus on an invisible hotspot shows a ring
  await toStop(page, 'room');
  await page.mouse.move(5, 500);
  await page.focus('.stop--room .hotspot[data-hotspot="laptop"]');
  await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab');
  await settle(page, 300);
  await page.screenshot({ path: `${OUT}/desktop-focus-hotspot.png` });
  await ctx.close();
  // phone: tap on the laptop at stop 1
  const m = await open('iphone17pro');
  await toStop(m.page, 'room');
  const q = await m.page.evaluate(() => window.__room.project('laptop'));
  await m.page.touchscreen.tap(q.x + 26, q.y + 6);
  await settle(m.page, 2500);
  log.push(`[hover] iPhone tap on laptop → active stop: ${await m.page.evaluate(() => document.querySelector('.stop.is-active')?.id)}`);
  await toStop(m.page, 'room');
  await m.page.screenshot({ path: `${OUT}/iphone17pro-01-room-nopoints.png` });
  await m.ctx.close();
}

async function form() {
  for (const mode of (process.env.FORM_MODES || 'demo').split(',')) {
    const { ctx, page } = await open('iphone17pro');
    let hit = 0;
    await page.route('https://formspree.io/**', (route) => {
      hit++;
      route.fulfill(mode === 'ok'
        ? { status: 200, contentType: 'application/json', body: '{"ok":true}' }
        : { status: 422, contentType: 'application/json', body: '{"errors":[{"field":"email","code":"TYPE_EMAIL","message":"should be an email"}]}' });
    });
    await toStop(page, 'contact');
    await page.click('.stop--contact button[type="submit"]');
    log.push(`[form ${mode}] empty submit → "${(await page.textContent('.stop--contact [data-form-note]')).trim()}"`);
    await page.fill('#s-name', 'Test Person');
    await page.fill('#s-email', 'test@example.com');
    await page.fill('#s-message', 'Hello Luca');
    await page.click('.stop--contact button[type="submit"]');
    await settle(page, 600);
    const note = (await page.textContent('.stop--contact [data-form-note]')).trim();
    const nameLeft = await page.inputValue('#s-name');
    log.push(`[form ${mode}] requests to Formspree: ${hit}, note: "${note}", name field after: "${nameLeft}"`);
    await page.screenshot({ path: `${OUT}/iphone17pro-form-${mode}.png`, fullPage: false });
    await ctx.close();
  }
}

async function captchaTest() {
  for (const kind of ['desktop', 'iphone17pro']) {
    const ctx = await browser.newContext(VIEWPORTS[kind]);
    const page = await ctx.newPage();
    const google = [];
    page.on('request', (r) => { if (/google\.com\/recaptcha|gstatic\.com\/recaptcha/.test(r.url())) google.push(r.url()); });
    let body = null;
    await page.route('https://formspree.io/**', async (route) => { body = route.request().postData() || ''; await route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }); });
    await page.goto(URL_);
    await page.waitForFunction(() => window.__room);
    await settle(page, 1500);
    log.push(`[captcha ${kind}] Google requests on first load: ${google.length}`);
    await toStop(page, 'contact');
    await page.waitForSelector('.stop--contact [data-captcha] iframe', { timeout: 20000 }).catch(() => {});
    await settle(page, 1500);
    log.push(`[captcha ${kind}] after reaching contact: Google requests ${google.length}, widget iframe: ${await page.locator('.stop--contact [data-captcha] iframe').count()}`);
    await page.fill('#s-name', 'Test Person'); await page.fill('#s-email', 'test@example.com'); await page.fill('#s-message', 'Hello');
    await page.click('.stop--contact button[type="submit"]');
    await settle(page, 300);
    log.push(`[captcha ${kind}] submit without tick → "${(await page.textContent('.stop--contact [data-form-note]')).trim()}", Formspree called: ${body !== null}`);
    await page.screenshot({ path: `${OUT}/${kind}-captcha-unticked.png` });
    const frame = page.frameLocator('.stop--contact [data-captcha] iframe');
    await frame.locator('#recaptcha-anchor').click();
    await page.waitForFunction(() => window.grecaptcha.getResponse(0) || window.grecaptcha.getResponse(1), null, { timeout: 15000 }).catch(() => {});
    await settle(page, 800);
    await page.screenshot({ path: `${OUT}/${kind}-captcha-ticked.png` });
    await page.click('.stop--contact button[type="submit"]');
    await settle(page, 800);
    const tok = /g-recaptcha-response"\r\n\r\n([^\r]+)/.exec(body || '');
    log.push(`[captcha ${kind}] after tick → note "${(await page.textContent('.stop--contact [data-form-note]')).trim()}", token sent: ${tok ? tok[1].length + ' chars' : 'NO'}`);
    log.push(`[captcha ${kind}] box reset after send: ${await page.evaluate(() => [0, 1].every((i) => { try { return !window.grecaptcha.getResponse(i); } catch { return true; } }))}`);
    await ctx.close();
  }
}

async function headers() {
  for (const w of [768, 820, 1024, 1180, 1280]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 800 } });
    const page = await ctx.newPage();
    await page.goto(URL_); await page.waitForFunction(() => window.__room); await settle(page, 800);
    const r = await page.evaluate(() => {
      const h = document.querySelector('.site-header');
      const items = [...h.querySelectorAll('.brand, .nav-list a, .view-toggle')].map((e) => e.getBoundingClientRect());
      const overlap = items.some((a, i) => items.some((b, j) => j > i && a.right > b.left + 1 && a.left < b.right - 1));
      return { overflow: h.scrollWidth > h.clientWidth + 1 || items.some((b) => b.right > innerWidth), overlap, rows: new Set(items.map((b) => Math.round(b.top))).size };
    });
    log.push(`[header ${w}px] overflow: ${r.overflow}, overlapping items: ${r.overlap}, rows: ${r.rows}`);
    await page.screenshot({ path: `${OUT}/header-${w}.png`, clip: { x: 0, y: 0, width: w, height: 64 } });
    await ctx.close();
  }
}

const jobs = {
  headers,
  captcha: captchaTest,
  form,
  hover,
  adaptive,
  bench,
  slides: async () => { await slides('desktop'); await slides('iphone17pro'); },
  idle,
  og,
  stops: async () => { for (const k of ['desktop', 'mobile', 'iphone17pro']) await shootStops(k); },
  interactions: async () => { await interactions('desktop'); await interactions('iphone17pro'); },
  reading: async () => { await reading('desktop'); await reading('mobile'); },
  focus: focusState,
  reduced: async () => { await reduced('desktop'); await reduced('mobile'); },
  nowebgl: noWebgl,
};
for (const [name, fn] of Object.entries(jobs)) {
  if (ONLY && !ONLY.split(',').includes(name)) continue;
  try { await fn(); } catch (e) { log.push(`[${name}] FAILED: ${e.message.split('\n')[0]}`); }
}
await browser.close();
server.close();
console.log(log.join('\n') || 'no errors');
