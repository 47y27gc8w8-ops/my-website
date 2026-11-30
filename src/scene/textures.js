// All textures are drawn in code: no image files, nothing downloaded.
import { CanvasTexture, SRGBColorSpace, RepeatWrapping } from 'three';

export const C = {
  wall: '#0b0a14',
  surface: '#14121f',
  edge: '#1e1b2e',
  text: '#ecebf5',
  muted: '#9a97b0',
  pink: '#ff2bd6',
  cyan: '#00e5ff',
};

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function tex(c, { repeat = false } = {}) {
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

// deterministic pseudo random so every visit draws the same room
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/* Laptop screen: an editor with code-shaped lines and a cyan wave. */
export function screenTexture() {
  const [c, g] = canvas(1024, 640);
  g.fillStyle = '#070b18';
  g.fillRect(0, 0, 1024, 640);
  g.fillStyle = '#0d1326';
  g.fillRect(0, 0, 1024, 34);
  g.fillRect(0, 34, 150, 606);
  ['#ff5f7a', '#ffc65c', '#4be28a'].forEach((col, i) => {
    g.fillStyle = col;
    g.beginPath();
    g.arc(20 + i * 22, 17, 6, 0, Math.PI * 2);
    g.fill();
  });
  g.fillStyle = '#1a2340';
  for (let i = 0; i < 12; i++) g.fillRect(18, 60 + i * 26, 60 + ((i * 37) % 60), 9);
  const r = rng(7);
  const palette = [C.cyan, '#7f8cff', C.pink, '#c9c7dd', '#6b6990'];
  let y = 64;
  for (let line = 0; line < 22; line++, y += 24) {
    let x = 176 + ((line * 3) % 4) * 22 * (line % 5 === 0 ? 0 : 1);
    g.fillStyle = '#3a3f5c';
    g.font = '14px monospace';
    g.fillText(String(line + 1).padStart(2, ' '), 160 - 0, y + 9);
    const tokens = 2 + Math.floor(r() * 5);
    for (let t = 0; t < tokens; t++) {
      const w = 20 + r() * 90;
      g.fillStyle = palette[Math.floor(r() * palette.length)];
      g.globalAlpha = 0.85;
      g.fillRect(x + 30, y, w, 9);
      x += w + 12;
    }
    g.globalAlpha = 1;
  }
  // wave field, like the mood reference
  for (let k = 0; k < 7; k++) {
    g.strokeStyle = k % 3 === 0 ? 'rgba(255,43,214,0.55)' : 'rgba(0,229,255,0.65)';
    g.lineWidth = 1.5;
    g.beginPath();
    for (let x = 560; x <= 1010; x += 6) {
      const yy = 470 + Math.sin(x / 55 + k * 0.6) * (26 + k * 4) + Math.cos(x / 23 + k) * 6 - k * 6;
      x === 560 ? g.moveTo(x, yy) : g.lineTo(x, yy);
    }
    g.stroke();
  }
  return tex(c);
}

/* Mountain print: low-poly peaks in cool tones. */
export function mountainTexture() {
  const [c, g] = canvas(700, 480);
  const sky = g.createLinearGradient(0, 0, 0, 480);
  sky.addColorStop(0, '#0a1424');
  sky.addColorStop(1, '#1c2a44');
  g.fillStyle = sky;
  g.fillRect(0, 0, 700, 480);
  const poly = (pts, fill) => {
    g.fillStyle = fill;
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.fill();
  };
  poly([[0, 480], [0, 330], [140, 240], [260, 300], [380, 200], [520, 290], [700, 230], [700, 480]], '#1b2438');
  poly([[120, 480], [330, 110], [400, 170], [450, 120], [640, 480]], '#33415e');
  poly([[330, 110], [400, 170], [380, 250], [300, 230]], '#5a6b8e');
  poly([[330, 110], [372, 150], [348, 170], [316, 140]], '#dfe6f5');
  poly([[450, 120], [400, 170], [430, 190], [470, 155]], '#c7d2ea');
  poly([[450, 120], [640, 480], [520, 480], [470, 250]], '#26324d');
  poly([[0, 480], [0, 400], [220, 360], [420, 410], [700, 370], [700, 480]], '#0e1424');
  g.strokeStyle = 'rgba(0,229,255,0.5)';
  g.lineWidth = 6;
  g.strokeRect(3, 3, 694, 474);
  return tex(c);
}

/* Notebook spread. The right page shows the current project title. */
export function notebookTexture() {
  const [c, g] = canvas(1024, 720);
  const t = tex(c);
  t.userData.draw = (project) => {
    g.fillStyle = '#d8d5e6';
    g.fillRect(0, 0, 1024, 720);
    g.fillStyle = '#c4c0d6';
    g.fillRect(506, 0, 12, 720);
    g.strokeStyle = 'rgba(80,90,140,0.25)';
    g.lineWidth = 1;
    for (let x = 24; x < 1024; x += 24) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 720); g.stroke(); }
    for (let y = 24; y < 720; y += 24) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
    // left page: a sketched flow (stops of the room)
    g.strokeStyle = '#1d2140';
    g.lineWidth = 3;
    const box = (x, y, w, h) => { g.strokeRect(x, y, w, h); };
    const arrow = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); const a = Math.atan2(y2 - y1, x2 - x1); g.beginPath(); g.moveTo(x2, y2); g.lineTo(x2 - 12 * Math.cos(a - 0.4), y2 - 12 * Math.sin(a - 0.4)); g.lineTo(x2 - 12 * Math.cos(a + 0.4), y2 - 12 * Math.sin(a + 0.4)); g.closePath(); g.fillStyle = '#1d2140'; g.fill(); };
    box(70, 90, 150, 70); box(290, 90, 150, 70); box(70, 280, 150, 70); box(290, 280, 150, 70); box(180, 470, 150, 70);
    arrow(220, 125, 290, 125); arrow(365, 160, 365, 280); arrow(290, 315, 220, 315); arrow(145, 350, 230, 470);
    g.font = '600 26px Inter, sans-serif';
    g.fillStyle = '#1d2140';
    [['input', 100, 133], ['parse', 322, 133], ['test', 112, 323], ['build', 322, 323], ['ship', 222, 513]].forEach(([s, x, y]) => g.fillText(s, x, y));
    g.strokeStyle = '#008aa0';
    g.lineWidth = 4;
    g.beginPath(); g.ellipse(255, 505, 110, 58, 0, 0, Math.PI * 2); g.stroke();
    // right page: project heading + scribbled lines
    g.fillStyle = '#5b5876';
    g.font = '600 28px Inter, sans-serif';
    g.fillText(project ? project.category : '', 570, 110);
    g.fillStyle = '#14121f';
    g.font = '700 50px "Space Grotesk", sans-serif';
    wrap(g, project ? project.title : '', 570, 172, 410, 56);
    g.strokeStyle = '#ff2bd6';
    g.lineWidth = 5;
    g.beginPath(); g.moveTo(570, 250); g.lineTo(760, 250); g.stroke();
    g.strokeStyle = 'rgba(29,33,64,0.65)';
    g.lineWidth = 3;
    const r = rng(project ? project.title.length * 13 : 3);
    for (let y = 310; y < 650; y += 46) {
      g.beginPath();
      g.moveTo(570, y);
      let x = 570;
      const end = 600 + r() * 360;
      while (x < end) { x += 14; g.lineTo(x, y + Math.sin(x / 9) * 3 * r()); }
      g.stroke();
    }
    t.needsUpdate = true;
  };
  t.userData.draw(null);
  return t;
}

function wrap(g, text, x, y, max, lh) {
  const words = text.split(' ');
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (g.measureText(test).width > max && line) { g.fillText(line, x, y); line = w; y += lh; } else line = test;
  }
  g.fillText(line, x, y);
}

/* Jersey: dark fabric with PIVOT in pink (white in the emissive map). */
export function jerseyTextures(outline) {
  // outline: jersey polygon in meters (x -0.33..0.33, y -0.32..0.32) → canvas pixels
  const px = ([x, y]) => [((x + 0.33) / 0.66) * 512, (1 - (y + 0.32) / 0.64) * 600];
  const draw = (emissive) => {
    const [c, g] = canvas(512, 600);
    g.fillStyle = emissive ? '#000' : '#3a3458';
    g.fillRect(0, 0, 512, 600);
    if (outline) {
      // glowing trim along the hem, sleeves and collar (clipped to the inside)
      g.save();
      g.beginPath();
      outline.map(px).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.closePath();
      g.clip();
      g.strokeStyle = emissive ? '#ffffff' : C.pink;
      g.lineWidth = 18;
      g.stroke();
      g.restore();
    }
    g.fillStyle = emissive ? '#fff' : C.pink;
    g.textAlign = 'center';
    g.font = '700 92px "Space Grotesk", sans-serif';
    g.fillText('PIVOT', 256, 250);
    g.fillRect(150, 286, 212, 8);
    return tex(c);
  };
  return { map: draw(false), emissiveMap: draw(true) };
}

/* Handball: pale ball with pink and dark panels. */
export function ballTexture() {
  const [c, g] = canvas(512, 256);
  g.fillStyle = '#d9d6e6';
  g.fillRect(0, 0, 512, 256);
  const panel = (cx, cy, rx, ry, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.fill(); };
  panel(64, 128, 54, 70, C.pink);
  panel(192, 60, 46, 40, '#1e1b2e');
  panel(192, 196, 46, 40, '#1e1b2e');
  panel(320, 128, 54, 70, C.pink);
  panel(448, 60, 46, 40, '#1e1b2e');
  panel(448, 196, 46, 40, '#1e1b2e');
  g.strokeStyle = '#3a3650';
  g.lineWidth = 3;
  for (let x = 0; x < 512; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
  return tex(c);
}

/* Phone screen: a small contact screen. */
export function phoneTexture() {
  const [c, g] = canvas(256, 540);
  g.fillStyle = '#05060c';
  g.fillRect(0, 0, 256, 540);
  g.fillStyle = '#0f1022';
  g.fillRect(14, 60, 228, 300);
  g.strokeStyle = C.cyan;
  g.lineWidth = 4;
  g.strokeRect(78, 110, 100, 70);
  g.beginPath(); g.moveTo(78, 110); g.lineTo(128, 150); g.lineTo(178, 110); g.stroke();
  g.fillStyle = C.text;
  g.textAlign = 'center';
  g.font = '700 30px "Space Grotesk", sans-serif';
  g.fillText('Let’s', 128, 240);
  g.fillText('connect.', 128, 276);
  g.fillStyle = '#2a2840';
  [390, 426, 462].forEach((y) => g.fillRect(30, y, 196, 24));
  g.fillStyle = C.pink;
  g.fillRect(30, 498, 110, 18);
  return tex(c);
}

/* Amp grille cloth. */
export function grilleTexture() {
  const [c, g] = canvas(128, 128);
  g.fillStyle = '#0d0c16';
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = '#1b1928';
  g.lineWidth = 2;
  for (let i = -128; i < 256; i += 8) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.stroke();
    g.beginPath(); g.moveTo(i + 128, 0); g.lineTo(i, 128); g.stroke();
  }
  const t = tex(c, { repeat: true });
  t.repeat.set(4, 3);
  return t;
}

/* Keycap top label. */
export function keyLabelTexture(label, wide) {
  const [c, g] = canvas(wide ? 512 : 192, 96);
  g.fillStyle = '#0e1a24';
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#ffffff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `700 ${label.length > 3 ? 40 : 48}px "Space Grotesk", sans-serif`;
  g.fillText(wide ? 'space' : label, c.width / 2, 50);
  return tex(c);
}

/* Soft round shadow for contact shadows (no shadow maps). */
export function blobTexture() {
  const [c, g] = canvas(128, 128);
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(0,0,0,0.75)');
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const t = new CanvasTexture(c);
  return t;
}

/* Subtle floor boards. */
export function floorTexture() {
  const [c, g] = canvas(512, 512);
  g.fillStyle = '#16131f';
  g.fillRect(0, 0, 512, 512);
  const r = rng(11);
  for (let y = 0; y < 512; y += 64) {
    for (let x = (y / 64) % 2 ? -120 : 0; x < 512; x += 240) {
      const v = 18 + Math.floor(r() * 8);
      g.fillStyle = `rgb(${v + 2},${v},${v + 10})`;
      g.fillRect(x + 2, y + 2, 236, 60);
    }
  }
  const t = tex(c, { repeat: true });
  t.repeat.set(3, 3);
  return t;
}

/* Guitar finish: magenta-to-black sunburst. */
export function sunburstTexture() {
  const [c, g] = canvas(512, 512);
  const grd = g.createRadialGradient(256, 300, 20, 256, 280, 300);
  grd.addColorStop(0, '#d94aa6');
  grd.addColorStop(0.45, '#8a1f68');
  grd.addColorStop(0.8, '#2a0a24');
  grd.addColorStop(1, '#0b0410');
  g.fillStyle = grd;
  g.fillRect(0, 0, 512, 512);
  // faint wood grain under the lacquer
  g.globalAlpha = 0.06;
  g.strokeStyle = '#000';
  for (let y = 0; y < 512; y += 7) { g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(170, y + 6, 340, y - 6, 512, y + 3); g.stroke(); }
  return tex(c);
}

/* Floor gloss: each board has its own roughness, the seams are matte. */
export function floorRoughnessTexture() {
  const [c, g] = canvas(512, 512);
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 512, 512);
  const r = rng(11);
  for (let y = 0; y < 512; y += 64) {
    for (let x = (y / 64) % 2 ? -120 : 0; x < 512; x += 240) {
      const v = 95 + Math.floor(r() * 70);
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(x + 2, y + 2, 236, 60);
    }
  }
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(3, 3);
  return t;
}

/* Soft round glow for halos behind neon (used with additive blending). */
export function glowTexture() {
  const [c, g] = canvas(256, 256);
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  return new CanvasTexture(c);
}

/* Light cone: bright at the bulb, fading towards the desk. */
export function coneTexture() {
  const [c, g] = canvas(8, 256);
  const grd = g.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0, 'rgba(255,255,255,0.9)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 8, 256);
  return new CanvasTexture(c);
}

/* Glass whiteboard with maths in neon marker. Returns the board colour map and a glow map
   (marker strokes only), so the writing lights up while the glass stays dark. */
export function whiteboardTextures() {
  const W = 1024, H = 720;
  const draw = (glow) => {
    const [c, g] = canvas(W, H);
    g.fillStyle = glow ? '#000' : '#0f0e1a';
    g.fillRect(0, 0, W, H);
    if (!glow) { // faint smudges of wiped-off marker
      g.globalAlpha = 0.05; g.fillStyle = '#9a97b0';
      for (const [x, y, w, h] of [[80, 470, 260, 40], [600, 90, 300, 30], [420, 600, 220, 30]]) g.fillRect(x, y, w, h);
      g.globalAlpha = 1;
    }
    const ink = { cyan: glow ? '#00e5ff' : '#3fdcef', pink: glow ? '#ff2bd6' : '#ef5bd5', white: glow ? '#b9b6d0' : '#d6d4e6' };
    const font = (px, w = 500) => `${w} ${px}px "Space Grotesk", sans-serif`;
    const text = (t, x, y, px, col, w) => { g.font = font(px, w); g.fillStyle = col; g.fillText(t, x, y); return g.measureText(t).width; };

    // quadratic formula
    g.textBaseline = 'alphabetic';
    let x = 60;
    x += text('x = ', x, 128, 46, ink.cyan);
    const num = '−b ± √(b² − 4ac)';
    g.font = font(42); const nw = g.measureText(num).width;
    text(num, x, 104, 42, ink.cyan);
    g.strokeStyle = ink.cyan; g.lineWidth = 4; g.beginPath(); g.moveTo(x - 4, 118); g.lineTo(x + nw + 4, 118); g.stroke();
    text('2a', x + nw / 2 - 22, 162, 42, ink.cyan);

    // Pythagoras with a small right triangle
    text('a² + b² = c²', 60, 260, 44, ink.white);
    g.strokeStyle = ink.white; g.lineWidth = 4;
    g.beginPath(); g.moveTo(360, 280); g.lineTo(360, 200); g.lineTo(470, 280); g.closePath(); g.stroke();
    g.strokeRect(360, 262, 18, 18);

    // Gauss sum
    text('Σ', 60, 380, 64, ink.cyan, 700);
    text('n', 76, 318, 22, ink.cyan); text('k=1', 62, 404, 22, ink.cyan);
    text('k = n(n + 1) / 2', 120, 372, 40, ink.cyan);

    // Euler's identity, circled in pink
    text('e', 70, 500, 52, ink.pink, 700); text('iπ', 100, 470, 30, ink.pink, 700); text('+ 1 = 0', 146, 500, 52, ink.pink, 700);
    g.strokeStyle = ink.pink; g.lineWidth = 4; g.beginPath(); g.ellipse(200, 486, 175, 52, -0.04, 0, Math.PI * 2); g.stroke();

    // graph: parabola with its tangent and derivative
    const ox = 640, oy = 520, sx = 70, sy = 36;
    g.strokeStyle = ink.white; g.lineWidth = 3;
    g.beginPath(); g.moveTo(ox - 230, oy); g.lineTo(ox + 260, oy); g.moveTo(ox, oy + 60); g.lineTo(ox, 210); g.stroke();
    g.beginPath(); g.moveTo(ox + 260, oy); g.lineTo(ox + 246, oy - 8); g.moveTo(ox + 260, oy); g.lineTo(ox + 246, oy + 8);
    g.moveTo(ox, 210); g.lineTo(ox - 8, 224); g.moveTo(ox, 210); g.lineTo(ox + 8, 224); g.stroke();
    g.strokeStyle = ink.cyan; g.lineWidth = 5; g.beginPath();
    for (let t = -2.9; t <= 2.9; t += 0.05) { const px = ox + t * sx, py = oy - t * t * sy; t === -2.9 ? g.moveTo(px, py) : g.lineTo(px, py); }
    g.stroke();
    // tangent at x = 1.5: y = 3x − 2.25
    g.strokeStyle = ink.pink; g.lineWidth = 4; g.beginPath();
    g.moveTo(ox + 0.6 * sx, oy - (3 * 0.6 - 2.25) * sy); g.lineTo(ox + 2.6 * sx, oy - (3 * 2.6 - 2.25) * sy); g.stroke();
    g.fillStyle = ink.pink; g.beginPath(); g.arc(ox + 1.5 * sx, oy - 2.25 * sy, 8, 0, Math.PI * 2); g.fill();
    text('f(x) = x²', 858, 410, 34, ink.cyan);
    text('f′(x) = 2x', 858, 456, 34, ink.pink);

    // a small heart, because: I love maths
    g.fillStyle = ink.pink;
    g.beginPath(); g.moveTo(930, 660); g.bezierCurveTo(880, 625, 890, 585, 915, 590); g.bezierCurveTo(925, 592, 930, 602, 930, 610);
    g.bezierCurveTo(930, 602, 935, 592, 945, 590); g.bezierCurveTo(970, 585, 980, 625, 930, 660); g.fill();
    return tex(c);
  };
  return { map: draw(false), emissiveMap: draw(true) };
}
